import { useState, useEffect, useCallback, useRef } from 'react';
import Auth from './Auth.jsx';
import Schedule from './Schedule.jsx';
import { Overview, Tutors, Students, Records } from './pages.jsx';
import { Payments, Admin } from './Money.jsx';
import { TutorOverview, TutorStudents, TutorPayments, TutorProfile, Icon } from './TutorDashboard.jsx';
import { api, store, clearAuth, initials } from './api';

const readRoute = () => window.location.hash.slice(1) || '/';
const guestRoutes = new Set(['/admin/login', '/tutor/login', '/tutor/signup']);
function allowedRoute(path, user) {
  if (user) return user.role === 'admin' ? '/admin/dashboard' : '/tutor/dashboard';
  if (path === '/admin/dashboard') return '/admin/login';
  if (path === '/tutor/dashboard') return '/tutor/login';
  return guestRoutes.has(path) ? path : '/admin/login';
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
    finally { clearAuth(); replaceRoute(user?.role === 'tutor' ? '/tutor/login' : '/admin/login'); setUser(null); }
  }, [replaceRoute, user?.role]);
  if (checking) return <div className="loading-screen">Opening Tutorly…</div>;
  if (!user) {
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
  const [popover,setPopover] = useState('');
  const searchRef = useRef(null);
  useEffect(()=>{
    function shortcuts(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase()==='k') {
        event.preventDefault(); searchRef.current?.focus();
      }
      if(event.key==='Escape') { setPopover(''); setMenu(false); }
    }
    document.addEventListener('keydown',shortcuts);
    return ()=>document.removeEventListener('keydown',shortcuts);
  },[]);
  const togglePopover = name => setPopover(old=>old===name?'':name);
  const go = item => {
    if (!(isTutor ? tutorPages : adminPages).includes(item)) return;
    setPage(item); setSearch(''); setMenu(false); setPopover('');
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

  const navItems = isTutor ? tutorPages.filter(x=>x!=='My profile') : adminPages.filter(x=>x!=='Admin');
  const accountPage = isTutor ? 'My profile' : 'Admin';
  const notificationCount = isTutor ? data.sessions.length : data.messages.length;
  return <div className={`app app-${isTutor ? 'tutor' : 'admin'}`}>
    <nav className={menu ? 'expanded' : ''} aria-label={isTutor?'Tutor navigation':'Administrator navigation'}>
      <div className="logo"><i className="brand-mark" aria-hidden="true"><span/><span/><span/></i>Tutorly</div>
      <div className="workspace-wrap">
        <button type="button" className="workspace" onClick={()=>togglePopover('workspace')} aria-expanded={popover==='workspace'} aria-label="Workspace details"><i>{initials(user.academy)}</i><div><small>WORKSPACE</small><b>{user.academy}</b></div><Icon name="Chevron down"/></button>
        {popover==='workspace' && <div className="workspace-popover"><small>Signed in as {isTutor?'Tutor':'Administrator'}</small><button className="link" onClick={()=>go(accountPage)}>{isTutor?'My profile':'Workspace administration'}</button></div>}
      </div>
      <small className="nav-heading">{isTutor ? 'TEACHING' : 'MANAGEMENT'}</small>
      {navItems.map(item =>
        <button key={item} className={item === page ? 'on' : ''} aria-current={item === page ? 'page' : undefined} onClick={() => go(item)}><Icon name={item}/>{item}{item==='Messages' && data.messages.length>0 && <span className="nav-count" aria-label={data.messages.length+' message records'}>{data.messages.length}</span>}</button>)}
      <div className="nav-bottom"><small className="nav-heading">WORKSPACE</small>
        <button className={page===accountPage?'on':''} onClick={()=>go(accountPage)} aria-current={page===accountPage?'page':undefined}><Icon name={accountPage}/>{accountPage}</button>
        <button onClick={onSignOut}><Icon name="Sign out"/>Sign out</button>
      </div>
    </nav>
    <main>
      <header className="app-header">
        <button className="mobile-menu" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Toggle navigation">☰</button>
        <div className="header-search"><Icon name="Search"/><input ref={searchRef} aria-label="Search this page" placeholder="Search anything..." value={search} onChange={e => setSearch(e.target.value)}/><kbd aria-hidden="true">⌘K</kbd></div>
        <div className="header-actions">
          <div className="header-popover-wrap">
            <button className="notification-button" type="button" aria-label={isTutor?'Schedule updates':'Workspace updates'} aria-expanded={popover==='notifications'} onClick={()=>togglePopover('notifications')}><Icon name="Bell"/>{notificationCount>0&&<span className="notification-dot"/>}</button>
            {popover==='notifications'&&<div className="header-popover"><b>{isTutor?'Your schedule':'Workspace updates'}</b><p>{notificationCount} {isTutor?'scheduled classes':'message records'}</p><button className="link" onClick={()=>go(isTutor?'Schedule':'Messages')}>{isTutor?'View schedule':'View messages'}</button></div>}
          </div>
          <div className="header-vertical-divider"/>
          <div className="header-popover-wrap account-wrap">
            <button type="button" className="me" aria-label="Account menu" aria-expanded={popover==='account'} onClick={()=>togglePopover('account')}><i>{initials(user.name)}</i><div><b>{user.name}</b><small>{isTutor ? 'Tutor' : 'Admin'}</small></div><Icon name="Chevron down"/></button>
            {popover==='account'&&<div className="header-popover"><b>{user.name}</b><small>{user.email}</small><button className="link" onClick={()=>go(accountPage)}>{accountPage}</button><button className="link" onClick={onSignOut}>Sign out</button></div>}
          </div>
        </div>
      </header>
      <section>
        {error && <div className="error notice" role="alert">{error} <button className="link" onClick={load}>Retry</button></div>}
        {loading ? <div className="card">Loading your workspace…</div> : data !== empty ?
          (Page ? <Page {...props} /> : !isTutor && <Records key={page} kind={page} {...props} />) : null}
      </section>
    </main>
  </div>;
}
