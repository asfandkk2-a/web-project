const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');

export const store = () => (localStorage.token ? localStorage : sessionStorage);

const today = (n = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString('en-CA');
};

const localDemo = () => ({
  sessions: [
    { _id: 'c1', title: 'Advanced Math', tutor: 'Ayesha Khan', student: 'Maryam Ali', date: today(), start: '09:00', end: '10:00' },
    { _id: 'c2', title: 'Intro to Physics', tutor: 'Hamza Ahmed', student: 'Ali Raza', date: today(1), start: '10:30', end: '11:30' }
  ],
  payments: [{ _id: 'p1', student: 'Maryam Ali', amount: 180, status: 'Paid' }],
  messages: []
});

const readLocal = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback;
  } catch {
    return fallback;
  }
};

const writeLocal = (key, value) => localStorage.setItem(key, JSON.stringify(value));

async function request(path, method = 'GET', body) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
  } catch {
    throw new Error('Cannot reach the Tutorly backend. Make sure the backend is running and VITE_API_URL is correct.');
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || `API request failed (${response.status})`);
  }
  return payload;
}

function studentFromApi(student) {
  return {
    ...student,
    _id: student._id,
    course: student.subject || student.grade || '',
    tutor: student.tutor?.name || '',
    progress: Number(student.progress || 0)
  };
}

async function studentToApi(body) {
  const tutorName = typeof body.tutor === 'string' ? body.tutor.trim() : '';
  let tutor = null;
  if (tutorName) {
    const tutors = await request('tutors');
    const found = tutors.find(item => item.name.toLowerCase() === tutorName.toLowerCase());
    if (!found) throw new Error(`Tutor "${tutorName}" was not found. Enter the exact name of an existing tutor.`);
    tutor = found._id;
  }

  return {
    name: body.name,
    email: body.email || '',
    subject: body.course || body.subject || '',
    grade: body.grade || '',
    phone: body.phone || '',
    status: body.status || 'active',
    tutor
  };
}

export async function api(path, method = 'GET', body) {
  if (path.startsWith('auth/')) {
    const users = readLocal('users', {});
    const email = body.email.trim().toLowerCase();

    if (path === 'auth/signup') {
      if (users[email]) throw new Error('This email already has an account. Sign in instead.');
      users[email] = {
        name: body.name.trim() || 'Admin',
        academy: body.academy.trim() || 'My Academy',
        email,
        password: body.password
      };
      writeLocal('users', users);
    } else if (users[email]?.password !== body.password) {
      throw new Error('Email or password is incorrect. New here? Sign up first.');
    }

    const { password, ...user } = users[email];
    return { token: email, user };
  }

  const [resource, id] = path.split('/');

  // Tutors and students are stored in MongoDB through the Express API.
  if (resource === 'tutors') {
    if (method === 'GET') return request('tutors');
    if (method === 'POST') return request('tutors', 'POST', body);
    if (method === 'PUT') return request(`tutors/${id}`, 'PUT', body);
    if (method === 'DELETE') return request(`tutors/${id}`, 'DELETE');
  }

  if (resource === 'students') {
    if (method === 'GET') {
      const students = await request('students');
      return students.map(studentFromApi);
    }
    if (method === 'POST') return request('students', 'POST', await studentToApi(body));
    if (method === 'PUT') return request(`students/${id}`, 'PUT', await studentToApi(body));
    if (method === 'DELETE') return request(`students/${id}`, 'DELETE');
  }

  // Class schedules are stored in MongoDB. Payments and messages remain browser-local.
  if (resource === 'sessions') {
    if (method === 'GET') return request('sessions');
    if (method === 'POST') return request('sessions', 'POST', body);
    if (method === 'DELETE') return request(`sessions/${id}`, 'DELETE');
  }

  const data = readLocal('tutorly:local-data', localDemo());
  if (!data[resource]) throw new Error(`Unknown data section: ${resource}`);

  if (method === 'GET') return data[resource];
  if (method === 'POST') {
    const row = { ...body, _id: String(Date.now()) };
    if ('amount' in row) row.amount = Number(row.amount);
    data[resource].push(row);
  }
  if (method === 'PUT') {
    data[resource] = data[resource].map(row => row._id === id ? { ...row, ...body } : row);
  }
  if (method === 'DELETE') {
    data[resource] = data[resource].filter(row => row._id !== id);
  }
  writeLocal('tutorly:local-data', data);
  return data[resource];
}

export const initials = name => (name || '').split(' ').map(word => word[0]).join('').slice(0, 2).toUpperCase();
