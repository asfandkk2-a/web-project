import { useState } from 'react';
import { api, saveAuth } from './api';

export default function Auth({ onLogin, initialError = '' }) {
  const [keep, setKeep] = useState(true);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const body = Object.fromEntries(new FormData(e.target));
      const d = await api('auth/login', 'POST', body);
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
    <form onSubmit={submit}>
      <p className="eyebrow">WELCOME BACK</p>
      <h2>Sign in to your workspace</h2>
      <p>Administrators and tutors use the same sign-in page.</p>
      <label>Work email<input name="email" type="email" placeholder="you@academy.edu.pk" required autoComplete="email" /></label>
      <label>Password<input name="password" type={show ? 'text' : 'password'} placeholder="Enter your password" maxLength={128} required autoComplete="current-password" /></label>
      <div className="row">
        <label className="check"><input type="checkbox" checked={keep} onChange={e => setKeep(e.target.checked)} />Keep me signed in</label>
        <button type="button" className="link" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'} password</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in to Tutorly'}</button>
      <small>New tutor? Ask your academy administrator to create your login.</small>
    </form>
  </div>;
}
