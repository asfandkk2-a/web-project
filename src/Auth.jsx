import { useState } from 'react';
import { api, saveAuth } from './api';
import { Icon } from './TutorDashboard.jsx';

const portalCopy = {
  admin: {
    title: 'Admin portal',
    description: 'Manage your academy, tutors, students, schedules and payments.',
    icon: 'Admin',
    features: [['Tutors', 'Manage tutors and students'], ['Schedule', 'Organize the academy timetable'], ['Payments', 'Manage fees and tutor payouts']],
  },
  tutor: {
    title: 'Tutor portal',
    description: 'View your own students, teaching schedule and payments.',
    icon: 'My profile',
    features: [['My students', 'Your enrolled students'], ['Schedule', 'Your classes and their timings'], ['Payments', 'Your personal payments']],
  }
};

function Brand() {
  return <div className="logo"><i className="brand-mark" aria-hidden="true"><span/><span/><span/></i>Tutorly</div>;
}

export function PortalPicker({ initialError = '' }) {
  return <div className="portal-home">
    <Brand />
    <main className="portal-choice">
      <div className="portal-intro">
        <h1>Welcome to Tutorly</h1>
        <p>Choose your portal to access your workspace.</p>
      </div>
      {initialError && <p className="error notice" role="alert">{initialError}</p>}
      <div className="portal-grid">
        {Object.entries(portalCopy).map(([role, portal]) => <article className={`portal-card portal-card-${role}`} key={role}>
          <div className="portal-card-icon"><Icon name={portal.icon} /></div>
          <h2>{portal.title}</h2>
          <p>{portal.description}</p>
          <ul>{portal.features.map(([icon, label]) => <li key={label}><Icon name={icon}/>{label}</li>)}</ul>
          <a className="primary portal-action" href={`#/${role}/login`}>Continue as {role === 'admin' ? 'Admin' : 'Tutor'} <span aria-hidden="true">→</span></a>
          {role === 'tutor' && <a className="portal-signup" href="#/tutor/signup">Create a tutor account</a>}
        </article>)}
      </div>
    </main>
  </div>;
}

export default function Auth({ role, signup = false, onLogin, initialError = '' }) {
  const [keep, setKeep] = useState(true);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  const portal = portalCopy[role];
  const isAdmin = role === 'admin';
  const label = isAdmin ? 'Admin' : 'Tutor';
  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const body = Object.fromEntries(new FormData(e.target));
      if (signup && body.password !== body.confirmation) throw new Error('Passwords do not match.');
      delete body.confirmation;
      const d = await api(signup ? 'auth/signup' : `auth/${role}/login`, 'POST', body);
      if (d.user.role !== role) throw new Error(`This is not a ${label.toLowerCase()} account.`);
      saveAuth(d.token, keep);
      onLogin(d.user);
    } catch (x) { setError(x.message); }
    finally { setBusy(false); }
  }
  return <div className={`auth auth-${role}`}>
    <aside>
      <Brand />
      <div className="portal-side-copy">
        <p className="tag">{portal.title.toUpperCase()}</p>
        <h1>{isAdmin ? <>Manage with<br/><span>confidence.</span></> : <>Teach with<br/><span>confidence.</span></>}</h1>
        <p>{portal.description}</p>
      </div>
      <ul className="portal-features">{portal.features.map(([icon, text]) => <li key={text}><Icon name={icon}/>{text}</li>)}</ul>
    </aside>
    <form onSubmit={submit}>
      <a className="auth-back" href="#/" aria-disabled={busy} onClick={e => { if (busy) e.preventDefault(); }}>← Choose another portal</a>
      <div className="portal-form-heading">
        <div className="portal-card-icon"><Icon name={portal.icon}/></div>
        <div><p className="eyebrow">{portal.title.toUpperCase()}</p>
          <h2>{signup ? 'Create your tutor account' : `${label} sign in`}</h2></div>
      </div>
      <p>{signup ? 'Register to access your personal teaching dashboard.' : isAdmin ? 'Sign in with your administrator credentials.' : 'Sign in to view your teaching workspace.'}</p>
      {signup && <label>Full name<input name="name" placeholder="Enter your full name" required maxLength={120} autoComplete="name" /></label>}
      <label>Work email<input name="email" type="email" placeholder="you@academy.edu.pk" required autoComplete="email" /></label>
      <label>Password<input name="password" type={show ? 'text' : 'password'} placeholder={signup ? "At least 8 characters" : "Enter your password"} minLength={signup ? 8 : undefined} maxLength={128} required autoComplete={signup ? "new-password" : "current-password"} /></label>
      {signup && <label>Confirm password<input name="confirmation" type={show ? 'text' : 'password'} placeholder="Confirm your password" required minLength={8} maxLength={128} autoComplete="new-password" /></label>}
      <div className="row">
        <label className="check"><input type="checkbox" checked={keep} onChange={e => setKeep(e.target.checked)} />Keep me signed in</label>
        <button type="button" className="link" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'} password</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{signup ? (busy ? 'Creating account…' : 'Sign up') : (busy ? 'Signing in…' : `Sign in as ${label}`)}</button>
      {!isAdmin && <small>{signup ? 'Already have an account? ' : 'New tutor? '}<a className="link" href={signup ? '#/tutor/login' : '#/tutor/signup'} aria-disabled={busy} onClick={e => { if (busy) e.preventDefault(); }}>{signup ? 'Sign in' : 'Sign up'}</a></small>}
      {isAdmin && <small>Administrator accounts are created by the academy owner.</small>}
    </form>
  </div>;
}
