import { useState } from 'react';
import { api } from './api';

export default function Auth({ onLogin }) {
  const [signup, setSignup] = useState(false);
  const [keep, setKeep] = useState(true);
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault(); setError('');
    try {
      const d = await api('auth/' + (signup ? 'signup' : 'login'), 'POST', Object.fromEntries(new FormData(e.target)));
      const s = keep ? localStorage : sessionStorage;
      s.setItem('token', d.token); s.setItem('user', JSON.stringify(d.user));
      onLogin(d.user);
    } catch (x) { setError(x.message); }
  }
  const field = (label, name, type = 'text') =>
    <label>{label}<input name={name} type={type} required minLength={signup && name === 'password' ? 8 : undefined} /></label>;
  return <div className="auth">
    <aside>
      <div className="logo"><i>ıl|</i>Tutorly</div>
      <p className="tag">SMARTER TUTOR MANAGEMENT</p>
      <h1>Teach more.<br /><span>Manage less.</span></h1>
      <p>Everything your tutoring team needs to organize classes, support students, and grow.</p>
      <blockquote>Tutorly gave us the clarity to double our student base without adding more admin work.<b>Hina Javed, Director</b></blockquote>
    </aside>
    <form onSubmit={submit}>
      <p className="eyebrow">{signup ? 'GET STARTED' : 'WELCOME BACK'}</p>
      <h2>{signup ? 'Create your workspace' : 'Sign in to your workspace'}</h2>
      {signup && <>{field('Full name', 'name')}{field('Academy name', 'academy')}</>}
      {field('Work email', 'email', 'email')}
      {field('Password', 'password', show ? 'text' : 'password')}
      <div className="row">
        <label className="check"><input type="checkbox" checked={keep} onChange={e => setKeep(e.target.checked)} />Keep me signed in</label>
        <button type="button" className="link" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'} password</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary">{signup ? 'Create account' : 'Sign in to Tutorly'}</button>
      <button type="button" className="link" onClick={() => { setSignup(!signup); setError(''); }}>
        {signup ? 'Already have an account? Sign in' : 'New here? Sign up'}</button>
    </form>
  </div>;
}
