// Frontend-only version: data lives in this browser. Replace api() when the backend is added.
export const store = () => (localStorage.token ? localStorage : sessionStorage);
const read = (k, d) => JSON.parse(localStorage.getItem(k) || 'null') ?? d;
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const today = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('en-CA'); };
const demo = () => ({
  tutors: [['Ayesha Khan', 'Mathematics', 24, 4.9, 32], ['Hamza Ahmed', 'Physics', 18, 4.8, 26], ['Sana Malik', 'English Literature', 21, 4.9, 29]]
    .map(([name, subject, students, rating, sessions], i) => ({ _id: 't' + i, name, subject, students, rating, sessions })),
  students: [{ _id: 's1', name: 'Maryam Ali', email: 'maryam@email.com', course: 'Advanced Mathematics', tutor: 'Ayesha Khan', progress: 82 },
    { _id: 's2', name: 'Ali Raza', email: 'ali@email.com', course: 'Intro to Physics', tutor: 'Hamza Ahmed', progress: 68 }],
  sessions: [{ _id: 'c1', title: 'Advanced Math', tutor: 'Ayesha Khan', student: 'Maryam Ali', date: today(), start: '09:00', end: '10:00' },
    { _id: 'c2', title: 'Intro to Physics', tutor: 'Hamza Ahmed', student: 'Ali Raza', date: today(1), start: '10:30', end: '11:30' }],
  payments: [{ _id: 'p1', student: 'Maryam Ali', amount: 180, status: 'Paid' }],
  messages: []
});

export async function api(path, method = 'GET', body) {
  const users = read('users', {});
  if (path.startsWith('auth/')) {
    const email = body.email.trim().toLowerCase();
    if (path === 'auth/signup') {
      if (users[email]) throw new Error('This email already has an account. Sign in instead.');
      users[email] = { name: body.name.trim() || 'Admin', academy: body.academy.trim() || 'My Academy', email, password: body.password };
      write('users', users);
      write('data:' + email, demo());
    } else if (users[email]?.password !== body.password) throw new Error('Email or password is incorrect. New here? Sign up first.');
    const { password, ...user } = users[email];
    return { token: email, user };
  }
  const key = 'data:' + store().getItem('token');
  const data = read(key, demo());
  const [name, id] = path.split('/');
  if (method === 'POST') {
    const row = { ...body, _id: String(Date.now()) };
    for (const f of ['amount', 'progress']) if (f in row) row[f] = Number(row[f]);
    data[name].push(row);
  }
  if (method === 'PUT') data[name] = data[name].map(r => r._id === id ? { ...r, ...body } : r);
  if (method === 'DELETE') data[name] = data[name].filter(r => r._id !== id);
  if (method !== 'GET') write(key, data);
  return data[name];
}
export const initials = n => n.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
