import { useState, useEffect, useCallback } from 'react';
import Auth, { PortalPicker } from './Auth.jsx';
import Schedule from './Schedule.jsx';
import { Overview, Tutors, Students, Records } from './pages.jsx';
import { Payments, Admin } from './Money.jsx';
import { TutorOverview, TutorStudents, TutorPayments, TutorProfile, Icon } from './TutorDashboard.jsx';
import { api, store, clearAuth, initials } from './api';

const readRoute = () => window.location.hash.slice(1) || '/';
const guestRoutes = new Set(['/', '/admin/login', '/tutor/login', '/tutor/signup']);
function allowedRoute(path, user) {
  if (user) return user.role === 'admin' ? '/admin/dashboard' : '/tutor/dashboard';
  if (path === '/admin/dashboard') return '/admin/login';
  if (path === '/tutor/dashboard') return '/tutor/login';
  return guestRoutes.has(path) ? path : '/';
}

export default function App() {
  const [path, setPath] = useState(readRoute);
  useEffect(() => {
    const changed = () => setPath(readRoute());
    window.addEventListener('hashchange', changed);
    return () => window.removeEventListener('hashchange', changed);
  }, []);
  const replaceRoute = useCallback(next => {
    if (readRoute() !== next) window.history.replaceState(null, '', '#' + next);
    setPath(next);
  }, []);

  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(() => Boolean(store().getItem('token')));
  const [authError, setAuthError] = useState('');
  useEffect(() => {
    if (!store().getItem('token')) return;
    api('auth/me').then(setUser).catch(err => {
      clearAuth(); setAuthError(err.message);
    }).finally(() => setChecking(false));
  }, []);
  const route = allowedRoute(path, user);
  useEffect(() => {
    if (!checking && route !== path) replaceRoute(route);
  }, [route, path, checking, replaceRoute]);
  const signOut = useCallback(async () => {
    try { await api('auth/logout', 'POST'); }
    catch (err) { if (![401, 403].includes(err.status)) setAuthError('Signed out on this device; the remote session could not be revoked.'); }
    finally { clearAuth(); replaceRoute('/'); setUser(null); }
  }, [replaceRoute]);
  if (checking) return <div className="loading-screen">Opening Tutorly…</div>;
  if (!user) {
    if (route === '/') return <PortalPicker initialError={authError} />;
    return <Auth key={route} role={route.startsWith('/admin/') ? 'admin' : 'tutor'}
      signup={route === '/tutor/signup'} initialError={authError}
      onLogin={nextUser => { setAuthError(''); setUser(nextUser); }} />;
  }
  return <Shell key={user.id} user={user} onSignOut={signOut} />;
}

const tutorPages = ['Overview', 'My students', 'Schedule', 'Payments', 'My profile'];
const adminPages = ['Overview', 'Tutors', 'Students', 'Schedule', 'Payments', 'Messages', 'Admin'];
const empty = { tutors: [], students: [], sessions: [], payments: [], payouts: [], messages: [], accounts: [] };

function Shell({ user, onSignOut }) {
  const isTutor = user.role === 'tutor';
  const [page, setPage] = useState('Overview');
  const [data, setData] = useState(empty);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [menu, setMenu] = useState(false);
  const go = item => {
    if (!(isTutor ? tutorPages : adminPages).includes(item)) return;
    setPage(item); setSearch(''); setMenu(false);
  };
  const load = useCallback(async () => {
    const keys = isTutor ? ['tutors', 'students', 'sessions', 'payouts'] : ['tutors', 'students', 'sessions', 'payments', 'payouts', 'messages', 'accounts'];
    try {
      const results = await Promise.all(keys.map(async key => [key, await api(key === 'accounts' ? 'auth/accounts' : key)]));
      setData({ ...empty, ...Object.fromEntries(results) });
      setError('');
    } catch (requestError) {
      setData(empty);
      setError(requestError.message);
      if (requestError.status === 401) { clearAuth(); onSignOut(); }
    } finally { setLoading(false); }
  }, [isTutor, onSignOut]);

  // Load once per signed-in account. Never load administrator datasets for a tutor.
  useEffect(() => { load(); }, [load]); // account changes remount this shell

  const mutate = async (path, method, body) => {
    if (isTutor) throw new Error('Your tutor dashboard is read-only.');
    try {
      const result = await api(path, method, body);
      await load();
      return result;
    } catch (err) { setError(err.message); throw err; }
  };
  const props = { data, user, search, go, readOnly: isTutor,
    ...(isTutor ? {} : {
      add: (key, body) => mutate(key, 'POST', body),
      update: (key, id, body) => mutate(`${key}/${id}`, 'PUT', body),
      remove: async (key, id) => {
        if (!confirm(key === 'sessions' ? 'Delete this class?' : 'Delete this record?')) return;
        try { await mutate(`${key}/${id}`, 'DELETE'); } catch { /* error shown above the page */ }
      },
      createTutorLogin: (id, password) => mutate(`auth/accounts/tutor/${id}`, 'POST', { password })
    })
  };
  const Page = (isTutor
    ? { Overview: TutorOverview, 'My students': TutorStudents, Schedule, Payments: TutorPayments, 'My profile': TutorProfile }
    : { Overview, Tutors, Students, Schedule, Payments, Admin })[page];

  return <div className={`app app-${isTutor ? 'tutor' : 'admin'}`}>
    <nav className={menu ? 'expanded' : ''}>
      <div className="logo"><i className="brand-mark"><span/><span/><span/></i>Tutorly</div>
      <div className="workspace"><i>{initials(user.academy)}</i><div><small>{isTutor ? 'TUTOR PORTAL' : 'ADMIN PORTAL'}</small><b>{user.academy}</b></div></div>
      <small className="nav-heading">{isTutor ? 'TEACHING' : 'MANAGEMENT'}</small>
      {(isTutor ? tutorPages : adminPages).map(item =>
        <button key={item} className={item === page ? 'on' : ''} aria-current={item === page ? 'page' : undefined} onClick={() => go(item)}><Icon name={item}/>{item}</button>)}
      <div className="nav-bottom"><small className="nav-heading">WORKSPACE</small><button onClick={onSignOut}><Icon name="Sign out"/>Sign out</button></div>
    </nav>
    <main>
      <header>
        <button className="mobile-menu" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Toggle navigation">☰</button>
        <div className="header-search"><Icon name="Search"/><input aria-label="Search this page" placeholder="Search this page…" value={search} onChange={e => setSearch(e.target.value)}/></div>
        <div className="me"><i>{initials(user.name)}</i><div><b>{user.name}</b><small>{isTutor ? 'Tutor' : 'Administrator'}</small></div></div>
      </header>
      <section>
        {error && <div className="error notice" role="alert">{error} <button className="link" onClick={load}>Retry</button></div>}
        {loading ? <div className="card">Loading your workspace…</div> : data !== empty ?
          (Page ? <Page {...props} /> : !isTutor && <Records key={page} kind={page} {...props} />) : null}
      </section>
    </main>
  </div>;
}
