import { useState, useEffect } from 'react';
import Auth from './Auth.jsx';
import Schedule from './Schedule.jsx';
import { Overview, Tutors, Students, Records } from './pages.jsx';
import { Payments, Admin } from './Money.jsx';
import { api, store, initials } from './api';

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(store().getItem('user') || 'null'));
  const [showLogin, setShowLogin] = useState(false);

  if (!user && showLogin) {
    return <Auth onLogin={nextUser => { setUser(nextUser); setShowLogin(false); }} />;
  }

  return <Shell user={user} onSignIn={() => setShowLogin(true)} onSignOut={() => setUser(null)} />;
}

function Shell({ user, onSignIn, onSignOut }) {
  const [page, setPage] = useState(user ? 'Overview' : 'Schedule');
  const [data, setData] = useState({ tutors: [], students: [], sessions: [], payments: [], messages: [] });
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const keys = user ? Object.keys(data) : ['sessions'];
    try {
      const results = await Promise.all(keys.map(async key => [key, await api(key)]));
      setData(previous => ({ ...previous, ...Object.fromEntries(results) }));
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  useEffect(() => { load(); }, [user]);

  const run = async promise => {
    try {
      const result = await promise;
      await load();
      return result;
    } catch (requestError) {
      setError(requestError.message);
      throw requestError;
    }
  };

  const props = {
    data, user, search, go: setPage,
    add: (key, body) => run(api(key, 'POST', body)),
    update: (key, id, body) => run(api(`${key}/${id}`, 'PUT', body)),
    remove: (key, id) => confirm(key === 'sessions' ? 'Delete this class?' : 'Delete this record?') && run(api(`${key}/${id}`, 'DELETE'))
  };

  const Page = { Overview, Tutors, Students, Schedule, Payments, Admin }[page];

  return <div className="app">
    <nav>
      <div className="logo"><i>ıl|</i>Tutorly</div>
      {user ? <>
        <div className="workspace"><i>{initials(user.academy)}</i><div><small>WORKSPACE</small><b>{user.academy}</b></div></div>
        {['Overview', 'Tutors', 'Students', 'Schedule', 'Payments', 'Messages', 'Admin'].map(item =>
          <button key={item} className={item === page ? 'on' : ''} onClick={() => { setPage(item); setSearch(''); }}>{item}</button>)}
        <button onClick={() => { localStorage.removeItem('user'); sessionStorage.removeItem('user'); onSignOut(); setPage('Schedule'); }}>Sign out</button>
      </> : <>
        <button className="on">Schedule</button>
        <button onClick={onSignIn}>Sign in</button>
      </>}
    </nav>
    <main>
      <header>
        {user && <input placeholder="Search this page…" value={search} onChange={e => setSearch(e.target.value)} />}
        {user && <div className="me"><i>{initials(user.name)}</i><div><b>{user.name}</b><small>Admin</small></div></div>}
      </header>
      <section>
        {error && <p className="error">{error}</p>}
        {Page ? <Page {...props} /> : user ? <Records key={page} kind={page} {...props} /> : <Schedule {...props} />}
      </section>
    </main>
  </div>;
}
