const API_BASE_URL = (import.meta.env.DEV ? '/api' : (import.meta.env.VITE_API_URL || '/api')).replace(/\/$/, '');

export const store = () => (localStorage.getItem('token') ? localStorage : sessionStorage);
export const clearAuth = () => {
  for (const target of [localStorage, sessionStorage]) {
    target.removeItem('token');
    target.removeItem('user');
  }
};
export const saveAuth = (token, keep) => {
  clearAuth();
  (keep ? localStorage : sessionStorage).setItem('token', token);
};

async function request(path, method = 'GET', body) {
  const token = store().getItem('token');
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
  } catch {
    throw new Error('Cannot reach the Tutorly backend. Run npm run dev from the project root and check the MongoDB connection.');
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(payload?.message || (response.status >= 500 ? 'The backend is unavailable. Check the Tutorly server and MongoDB.' : `API request failed (${response.status})`));
    error.status = response.status;
    throw error;
  }
  if (payload === null) throw new Error('The Tutorly backend did not return JSON. Check the server configuration.');
  return payload;
}

function studentFromApi(student) {
  return {
    ...student,
    course: student.subject || student.grade || '',
    tutorId: student.tutor?._id || student.tutor || null,
    tutor: student.tutor?.name || '',
    progress: student.progress == null ? null : Number(student.progress)
  };
}

async function studentToApi(body) {
  const tutorName = typeof body.tutor === 'string' ? body.tutor.trim() : '';
  let tutor = null;
  if (body.tutorId) tutor = body.tutorId;
  else if (tutorName) {
    const tutors = await request('tutors');
    const matches = tutors.filter(item => item.name.toLowerCase() === tutorName.toLowerCase());
    if (matches.length !== 1) throw new Error('Select a uniquely named existing tutor.');
    tutor = matches[0]._id;
  }
  return {
    name: body.name, email: body.email || '', subject: body.course || body.subject || '',
    grade: body.grade || '', phone: body.phone || '', status: body.status || 'active', tutor
  };
}

export async function api(path, method = 'GET', body) {
  const [resource] = path.split('/');
  if (resource === 'students' && method === 'GET') {
    const result = await request(path);
    return Array.isArray(result) ? result.map(studentFromApi) : studentFromApi(result);
  }
  if (resource === 'students' && ['POST', 'PUT'].includes(method)) return request(path, method, await studentToApi(body));
  return request(path, method, body);
}

export const initials = name => (name || '').split(' ').map(word => word[0]).join('').slice(0, 2).toUpperCase();
