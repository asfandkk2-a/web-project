import { useState } from 'react';
import { api, saveAuth } from './api';

export default function Auth({ onLogin, initialError = '' }) {
  const [signup, setSignup] = useState(false);
  const [keep, setKeep] = useState(true);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const body = Object.fromEntries(new FormData(e.target));
      if (signup && body.password !== body.confirmation) throw new Error('Passwords do not match.');
      delete body.confirmation;
      const d = await api(signup ? 'auth/signup' : 'auth/login', 'POST', body);
      saveAuth(d.token, keep);
      onLogin(d.user);
    } catch (x) { setError(x.message); }
    finally { setBusy(false); }
  }
  return <div className="auth">
    <aside>
      <div className="logo"><i className="brand-mark"><span/><span/><span/></i>Tutorly</div>
      <p className="tag">SMARTER TUTOR MANAGEMENT</p>
      <h1>Teach more.<br /><span>Manage less.</span></h1>
      <p>Everything your tutoring team needs to organize classes, support students, and grow—beautifully simplified.</p>
      <blockquote>Tutorly gave us the clarity to double our student base without adding more admin work.<b>Hina Javed, Director</b></blockquote>
    </aside>
    <form key={signup ? 'signup' : 'login'} onSubmit={submit}>
      <p className="eyebrow">{signup ? 'JOIN TUTORLY' : 'WELCOME BACK'}</p>
      <h2>{signup ? 'Create your tutor account' : 'Sign in to your workspace'}</h2>
      <p>{signup ? 'Sign up as a tutor and access your personal dashboard.' : 'Administrators and tutors use the same sign-in page.'}</p>
      {signup && <label>Full name<input name="name" placeholder="Enter your full name" required maxLength={120} autoComplete="name" /></label>}
      <label>Work email<input name="email" type="email" placeholder="you@academy.edu.pk" required autoComplete="email" /></label>
      <label>Password<input name="password" type={show ? 'text' : 'password'} placeholder={signup ? "At least 8 characters" : "Enter your password"} minLength={signup ? 8 : undefined} maxLength={128} required autoComplete={signup ? "new-password" : "current-password"} /></label>
      {signup && <label>Confirm password<input name="confirmation" type={show ? 'text' : 'password'} placeholder="Confirm your password" required minLength={8} maxLength={128} autoComplete="new-password" /></label>}
      <div className="row">
        <label className="check"><input type="checkbox" checked={keep} onChange={e => setKeep(e.target.checked)} />Keep me signed in</label>
        <button type="button" className="link" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'} password</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{signup ? (busy ? 'Creating account…' : 'Sign up') : (busy ? 'Signing in…' : 'Sign in to Tutorly')}</button>
      <small>{signup ? 'Already have an account? ' : 'New tutor? '}<button className="link" type="button" disabled={busy} onClick={() => { setSignup(!signup); setError(''); setShow(false); }}>{signup ? 'Sign in' : 'Sign up'}</button></small>
    </form>
  </div>;
}
