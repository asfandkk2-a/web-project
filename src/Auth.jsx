import { useState } from 'react';
import { api, saveAuth } from './api';

export default function Auth({ onLogin, initialError = '' }) {
  const [signup, setSignup] = useState(false);
  const [role, setRole] = useState('tutor');
  const [keep, setKeep] = useState(true);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const body = Object.fromEntries(new FormData(e.target));
      if (signup) body.role = role;
      const d = await api('auth/' + (signup ? 'signup' : 'login'), 'POST', body);
      saveAuth(d.token, keep);
      onLogin(d.user);
    } catch (x) { setError(x.message); }
    finally { setBusy(false); }
  }
  const field = (label, name, type = 'text', placeholder = '') =>
    <label>{label}<input name={name} type={type} placeholder={placeholder} required minLength={signup && name === 'password' ? 8 : undefined} maxLength={name === 'password' ? 128 : undefined} autoComplete={name === 'password' ? (signup ? 'new-password' : 'current-password') : name === 'email' ? 'email' : 'off'} /></label>;
  return <div className="auth">
    <aside>
      <div className="logo"><i className="brand-mark"><span/><span/><span/></i>Tutorly</div>
      <p className="tag">SMARTER TUTOR MANAGEMENT</p>
      <h1>Teach more.<br /><span>Manage less.</span></h1>
      <p>Everything your tutoring team needs to organize classes, support students, and grow—beautifully simplified.</p>
      <blockquote>Tutorly gave us the clarity to double our student base without adding more admin work.<b>Hina Javed, Director</b></blockquote>
    </aside>
    <form onSubmit={submit}>
      <p className="eyebrow">{signup ? 'JOIN TUTORLY' : 'WELCOME BACK'}</p>
      <h2>{signup ? 'Create your account' : 'Sign in to your workspace'}</h2>
      <p>{signup ? 'Set up your Tutorly account.' : 'Enter your details to continue.'}</p>
      {signup && <fieldset className="role-picker"><legend>Your role</legend>{[['admin', 'Administrator'], ['tutor', 'Tutor']].map(([value, label]) =>
        <label className={role === value ? 'chosen' : ''} key={value}><input type="radio" name="account-role" value={value} checked={role === value} onChange={() => { setRole(value); setError(''); }}/>{label}</label>)}</fieldset>}
      {signup && role === 'admin' && <>{field('Full name', 'name', 'text', 'e.g. Muhammad Asad')}{field('Academy name', 'academy')}</>}
      {field('Work email', 'email', 'email', 'you@academy.edu.pk')}
      {field('Password', 'password', show ? 'text' : 'password', 'Enter your password')}
      {signup && field(role === 'admin' ? 'Administrator setup code' : 'Tutor invitation code', 'code', 'password')}
      {signup && role === 'tutor' && <small>Use the email and invitation code provided by your academy administrator.</small>}
      <div className="row">
        <label className="check"><input type="checkbox" checked={keep} onChange={e => setKeep(e.target.checked)} />Keep me signed in</label>
        <button type="button" className="link" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'} password</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in to Tutorly'}</button>
      <button type="button" className="link" onClick={() => { setSignup(!signup); setError(''); }}>
        {signup ? 'Already have an account? Sign in' : 'New to Tutorly? Create an account'}</button>
    </form>
  </div>;
}
