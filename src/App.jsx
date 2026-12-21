import { useState, useEffect } from 'react';
import Auth from './Auth.jsx';
import Schedule from './Schedule.jsx';
import { Overview, Tutors, Students, Records } from './pages.jsx';
import { Payments, Admin } from './Money.jsx';
import { api, store, initials } from './api';

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(store().getItem('user') || 'null'));
  return user ? <Shell user={user} /> : <Auth onLogin={setUser} />;
}

function Shell({ user }) {
  const [page, setPage] = useState('Overview');
  const [data, setData] = useState({ tutors: [], students: [], sessions: [], payments: [], messages: [] });
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const load = () => Promise.all(Object.keys(data).map(async k => [k, await api(k)]))
    .then(r => setData(Object.fromEntries(r))).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);
  const run = p => p.then(load).then(() => setError('')).catch(e => { setError(e.message); throw e; });
  const props = { data, user, search, go: setPage,
    add: (k, body) => run(api(k, 'POST', body)),
    update: (k, id, body) => run(api(`${k}/${id}`, 'PUT', body)),
    remove: (k, id) => confirm('Delete this record?') && run(api(`${k}/${id}`, 'DELETE')) };
  const Page = { Overview, Tutors, Students, Schedule, Payments, Admin }[page];
  return <div className="app">
    <nav>
      <div className="logo"><i>ıl|</i>Tutorly</div>
      <div className="workspace"><i>{initials(user.academy)}</i><div><small>WORKSPACE</small><b>{user.academy}</b></div></div>
      {['Overview', 'Tutors', 'Students', 'Schedule', 'Payments', 'Messages', 'Admin'].map(p =>
        <button key={p} className={p === page ? 'on' : ''} onClick={() => { setPage(p); setSearch(''); }}>{p}</button>)}
      <button onClick={() => { localStorage.clear(); sessionStorage.clear(); location.reload(); }}>Sign out</button>
    </nav>
    <main>
      <header>
        <input placeholder="Search this page…" value={search} onChange={e => setSearch(e.target.value)} />
        <div className="me"><i>{initials(user.name)}</i><div><b>{user.name}</b><small>Admin</small></div></div>
      </header>
      <section>
        {error && <p className="error">{error}</p>}
        {Page ? <Page {...props} /> : <Records key={page} kind={page} {...props} />}
      </section>
    </main>
  </div>;
}
