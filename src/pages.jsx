import { useState } from 'react';
import { Title, match } from './ui.jsx';
import { initials } from './api';

const Stats = ({ items }) => <div className="grid">{items.map(([l, v]) => <div className="card" key={l}><small>{l}</small><strong>{v}</strong></div>)}</div>;

export function Overview({ data, user, go, search }) {
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const list = data.sessions.filter(s => s.day === today && match(s, search));
  const h = new Date().getHours();
  const revenue = data.payments.filter(p => p.status === 'Paid').reduce((a, p) => a + p.amount, 0);
  return <>
    <Title text={`Good ${h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'}, ${user.name.split(' ')[0]}.`} sub={`Here’s what’s happening at ${user.academy} today.`} />
    <Stats items={[[ 'Active tutors', data.tutors.length ], [ 'Total students', data.students.length ], [ 'Total sessions', data.sessions.length ], [ 'Revenue received', '$' + revenue.toLocaleString() ]]} />
    <div className="card"><div className="title"><h3>Today’s schedule</h3><button className="link" onClick={() => go('Schedule')}>View full schedule</button></div>
      {list.length ? list.map(s => <p className="line" key={s._id}><b>{s.start}–{s.end}</b> {s.title}<small>{s.tutor}</small></p>) : <p>No sessions today. Add one from Schedule.</p>}
    </div>
  </>;
}

export function Tutors({ data, search, add, remove, invite }) {
  const [invitation, setInvitation] = useState(null);
  const [inviteError, setInviteError] = useState('');
  const [busy, setBusy] = useState(false);
  async function getInvite(tutor) {
    setBusy(true); setInvitation(null); setInviteError('');
    try { setInvitation(await invite(tutor._id)); }
    catch (error) { setInviteError(error.message); }
    finally { setBusy(false); }
  }
  return <>
    <Title text="Tutors" sub="Manage your teaching team and monitor their performance." button="Add tutor"
      fields={[['name', 'Name'], ['email', 'Email', 'email'], ['subject', 'Subject'], ['phone', 'Phone'], ['hourlyRate', 'Hourly rate', 'number']]}
      onSave={b => add('tutors', { ...b, hourlyRate: Number(b.hourlyRate || 0) })} />
    {invitation && <div className="card invite-box"><h3>Tutor invitation</h3><p>Share this one-time code privately with {invitation.email}. It expires in 7 days.</p><input aria-label="Invitation code" value={invitation.code} readOnly onFocus={e=>e.target.select()}/><button className="link" onClick={()=>setInvitation(null)}>Dismiss</button></div>}
    {inviteError && <p className="error" role="alert">{inviteError}</p>}
    <div className="grid">{data.tutors.filter(t => match(t, search)).map(t => <div className="card" key={t._id}>
      <i className="avatar">{initials(t.name)}</i><h3>{t.name}</h3><p>{t.subject}</p>
      <div className="row"><small>Hourly rate<b>{t.hourlyRate ? `Rs. ${t.hourlyRate}` : 'Not set'}</b></small><small>Status<b>{t.status || 'active'}</b></small></div>
      <div className="toolbar"><button className="link" disabled={busy || data.accounts.some(a => a.tutorId === t._id)} onClick={()=>getInvite(t)}>{data.accounts.some(a => a.tutorId === t._id) ? 'Account registered' : 'Invite tutor'}</button><button className="link" onClick={() => remove('tutors', t._id)}>Delete</button></div>
    </div>)}</div>
  </>;
}

export function Students({ data, search, add, remove }) {
  const list = data.students;
  const scored = list.filter(s => s.progress != null);
  const avg = scored.length ? Math.round(scored.reduce((a, s) => a + Number(s.progress), 0) / scored.length) + '%' : '—';
  return <>
    <Title text="Students" sub="Track student enrollments, learning goals, and progress." button="Add student"
      fields={[['name', 'Name'], ['email', 'Email', 'email'], ['course', 'Subject / course'], ['tutorId', 'Assigned tutor', 'select', data.tutors.map(t => ({value:t._id,label:t.name}))], ['phone', 'Phone']]}
      onSave={b => add('students', b)} />
    <Stats items={[['Total students', list.length], ['Avg. progress', avg], ['Active subjects', new Set(list.map(s => s.course)).size]]} />
    <div className="card scroll"><table><thead><tr><th>Student</th><th>Course</th><th>Assigned tutor</th><th>Status</th><th /></tr></thead>
      <tbody>{list.filter(s => match(s, search)).map(s => <tr key={s._id}><td>{s.name}<small>{s.email}</small></td><td>{s.course}</td><td>{s.tutor || 'Not assigned'}</td>
        <td>{s.status || 'active'}</td><td><button className="link" onClick={() => remove('students', s._id)}>Delete</button></td></tr>)}</tbody></table></div>
  </>;
}

export function Records({ kind, data, search, add, remove }) {
  const key = kind.toLowerCase(), pay = key === 'payments';
  return <>
    <Title text={kind} sub={pay ? 'Record fees from students.' : 'Keep notes of messages to tutors and parents.'} button={pay ? 'Add payment' : 'Add message'}
      fields={pay ? [['student', 'Student'], ['amount', 'Amount ($)', 'number'], ['status', 'Status (Paid or Pending)']] : [['to', 'To'], ['text', 'Message']]} onSave={b => add(key, b)} />
    <div className="card">{data[key].filter(r => match(r, search)).map(r => <p className="line" key={r._id}>
      <b>{pay ? r.student : r.to}</b> {pay ? `$${r.amount}, ${r.status}` : r.text}<button className="link" onClick={() => remove(key, r._id)}>Delete</button></p>)}</div>
  </>;
}
