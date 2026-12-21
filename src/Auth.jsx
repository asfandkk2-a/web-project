import { useState } from 'react';
import { api, saveAuth } from './api';
import { Icon } from './TutorDashboard.jsx';

function Brand() {
  return <div className="logo"><i className="brand-mark" aria-hidden="true"><span/><span/><span/></i>Tutorly</div>;
}

export default function Auth({ role, signup = false, onLogin, initialError = '' }) {
  const [keep, setKeep] = useState(true);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  const [help, setHelp] = useState(false);
  const isAdmin = role === 'admin';
  const label = isAdmin ? 'Admin' : 'Tutor';
  const alternateRole = isAdmin ? 'tutor' : 'admin';
  const alternateLabel = isAdmin ? 'Tutor' : 'Admin';
  const switchLink = e => { if (busy) e.preventDefault(); };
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

  return <div className="auth">
    <aside className="auth-hero">
      <div className="auth-hero-inner">
        <Brand />
        <p className="tag">SMARTER TUTOR MANAGEMENT</p>
        <h1>Teach more.<br/><span>Manage less.</span></h1>
        <p className="auth-hero-summary">Everything your tutoring team needs to organize classes, support students, and grow—beautifully simplified.</p>
        <blockquote className="auth-quote">
          <span className="quote-mark" aria-hidden="true">“</span>
          <p>Tutorly gave us the clarity to double our student base without adding more admin work.</p>
          <div className="quote-person"><i>HJ</i><div><b>Hina Javed</b><small>Director, Crescent Academy</small></div></div>
        </blockquote>
      </div>
    </aside>
    <div className="auth-content">
      <form className="auth-form" onSubmit={submit}>
        <div className="auth-mobile-brand"><Brand /></div>
        <div className="auth-heading">
          <div className="auth-role-line"><p className="eyebrow">{signup ? 'JOIN TUTORLY' : 'WELCOME BACK'}</p><span className="auth-role-label">{label} portal</span></div>
          <h2>{signup ? 'Create your tutor account' : 'Sign in to your workspace'}</h2>
          <p>{signup ? 'Enter your details to access your personal teaching dashboard.' : isAdmin ? 'Enter your details to continue managing your team.' : 'Enter your details to continue to your teaching workspace.'}</p>
        </div>
        <div className="auth-fields">
          {signup && <label className="auth-field">Full name<span className="auth-input"><Icon name="My profile"/><input name="name" placeholder="Enter your full name" required maxLength={120} autoComplete="name" /></span></label>}
          <label className="auth-field">Work email<span className="auth-input"><Icon name="Email"/><input name="email" type="email" placeholder="you@academy.edu.pk" required autoComplete="email" /></span></label>
          <div className="auth-field">
            <div className="auth-field-label"><label htmlFor="auth-password">Password</label>{!signup && <button className="link" type="button" onClick={()=>setHelp(!help)} aria-expanded={help}>Forgot password?</button>}</div>
            {help && <p className="auth-help" role="status">{isAdmin ? 'Contact the academy owner for help accessing your administrator account.' : 'Contact your administrator for help with your tutor account.'} Password recovery by email is not configured.</p>}
            <div className="auth-input"><Icon name="Lock"/><input id="auth-password" name="password" type={show ? 'text' : 'password'} placeholder={signup ? "At least 8 characters" : "Enter your password"} minLength={signup ? 8 : undefined} maxLength={128} required autoComplete={signup ? "new-password" : "current-password"} /><button aria-label={show ? 'Hide password' : 'Show password'} className="password-toggle" type="button" onClick={() => setShow(!show)}><Icon name={show ? 'Eye off' : 'Eye'}/></button></div>
          </div>
          {signup && <label className="auth-field">Confirm password<span className="auth-input"><Icon name="Lock"/><input name="confirmation" type={show ? 'text' : 'password'} placeholder="Confirm your password" required minLength={8} maxLength={128} autoComplete="new-password" /></span></label>}
        </div>
        <label className="check auth-remember"><input type="checkbox" checked={keep} onChange={e => setKeep(e.target.checked)} />Keep me signed in</label>
        {error && <p className="error auth-error" role="alert">{error}</p>}
        <button className="primary auth-submit" disabled={busy}>{signup ? (busy ? 'Creating account…' : 'Sign up') : (busy ? 'Signing in…' : 'Sign in to Tutorly')}<Icon name="Chevron right"/></button>
        <div className="auth-divider"><span>OR CONTINUE WITH</span></div>
        <a className="auth-alternate" href={`#/${alternateRole}/login`} aria-disabled={busy} onClick={switchLink}><Icon name={isAdmin ? 'My profile' : 'Admin'}/> {alternateLabel} portal</a>
        <div className="auth-footer">
          {signup ? <>Already have an account? <a href="#/tutor/login" className="link" onClick={switchLink}>Sign in</a></> : <>New tutor? <a href="#/tutor/signup" className="link" onClick={switchLink}>Sign up</a></>}
        </div>
      </form>
    </div>
  </div>;
}
