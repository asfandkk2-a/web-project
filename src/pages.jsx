import { useState } from 'react';
import { Title, match } from './ui.jsx';
import { initials } from './api';
import { Icon, StatCards, Status, money, dailySeries, weeklySeries } from './TutorDashboard.jsx';

const Stats = ({ items }) => <div className="grid">{items.map(([l, v]) => <div className="card" key={l}><small>{l}</small><strong>{v}</strong></div>)}</div>;

const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const clockMinutes = value => Number(value?.slice(0,2))*60 + Number(value?.slice(3,5));
const recordTime = row => row.updatedAt || row.createdAt;
function activityTime(date, now) {
  const minutes = Math.max(0,Math.floor((now.getTime() - new Date(date).getTime()) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} hr ago`;
  return new Date(date).toLocaleDateString('en-US',{month:'short',day:'numeric'});
}
function RecentActivity({ data, search, now }) {
  const [expanded,setExpanded] = useState(false);
  const events = [
    ...data.tutors.map(t=>({id:'t'+t._id,name:t.name,text:'Tutor record added',date:t.createdAt,color:'purple'})),
    ...data.students.map(s=>({id:'s'+s._id,name:s.name,text:'Student enrolled',date:s.createdAt,color:'blue'})),
    ...data.sessions.map(s=>({id:'c'+s._id,name:s.title,text:`Class scheduled · ${s.tutor || s.day}`,date:s.createdAt,color:'peach'})),
    ...data.payments.map(p=>({id:'p'+p._id,name:p.student || 'Student fee',text:`${p.status === 'Paid' ? 'Fee marked paid' : 'Fee recorded'} · ${money(p.amount)}`,date:recordTime(p),color:'mint'})),
    ...data.payouts.map(p=>({id:'o'+p._id,name:p.tutorId?.name || 'Tutor payout',text:`Payout ${p.status === 'Paid' ? 'paid' : 'recorded'} · ${money(p.amount)}`,date:recordTime(p),color:'mint'})),
    ...data.messages.map(m=>({id:'m'+m._id,name:m.to,text:'Message recorded',date:m.createdAt,color:'purple'})),
  ].filter(e=>e.date && Number.isFinite(new Date(e.date).getTime()) && match(e,search)).sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,expanded?15:5);
  return <div className="card panel activity-panel">
    <div className="panel-title"><div><h3>Recent activity</h3><small>Latest workspace updates</small></div><button type="button" className="more-button" onClick={()=>setExpanded(!expanded)} aria-expanded={expanded} aria-label={expanded?"Show fewer activity records":"Show more activity records"} title={expanded?"Show fewer activity records":"Show more activity records"}><Icon name="More"/></button></div>
    {events.length ? events.map(e=><div className="activity-line" key={e.id}><i className={'activity-avatar '+e.color}>{initials(e.name)}</i><div><p><b>{e.name}</b> · {e.text}</p><small>{activityTime(e.date,now)}</small></div></div>) : <p className="empty-state">No recent workspace activity.</p>}
  </div>;
}

export function Overview({ data, user, go, search, add }) {
  const now = new Date(), h = now.getHours();
  const today = now.toLocaleDateString('en-US', { weekday: 'long' });
  const list = data.sessions.filter(s => s.day === today && match(s, search)).sort((a,b)=>a.start.localeCompare(b.start));
  const inMonth = timestamp => {
    const date = new Date(timestamp);
    return date.getFullYear()===now.getFullYear() && date.getMonth()===now.getMonth();
  };
  const activeTutors = data.tutors.filter(t=>t.status !== 'inactive');
  const monthlyPaid = data.payments.filter(p=>p.status==='Paid' && inMonth(recordTime(p)));
  const revenue = monthlyPaid.reduce((a,p)=>a+Number(p.amount||0),0);
  const scheduledToday = data.sessions.filter(s=>s.day===today);
  const teacherCount = new Set(scheduledToday.map(s=>s.tutorId || s.tutor).filter(Boolean)).size;
  const newTutors = activeTutors.filter(t=>inMonth(t.createdAt)).length;
  const newStudents = data.students.filter(t=>inMonth(t.createdAt)).length;
  const minute = now.getHours()*60+now.getMinutes();
  return <>
    <Title eyebrow={now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}).toUpperCase()} text={`Good ${h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'}, ${user.name.split(' ')[0]}.`} sub={`Here’s what’s happening at ${user.academy} today.`}
      button="New session" fields={[['title','Class name'],['tutorId','Teacher','select',data.tutors.map(t=>({value:t._id,label:t.name}))],['day','Day','select',days],['start','Start time','time'],['end','End time','time']]} onSave={async form=>{ if(form.start>=form.end) throw Error('End time must be later than start time.'); await add('sessions',form); }}/>
    <StatCards values={[
      ['Active tutors',activeTutors.length,'Tutors','purple',`+${newTutors} this month`,dailySeries(activeTutors),'New active tutor records by day'],
      ['Total students',data.students.length,'Students','blue',`+${newStudents} this month`,dailySeries(data.students),'New student records by day'],
      ['Sessions this week',data.sessions.length,'Schedule','peach',`${scheduledToday.length} scheduled today`,weeklySeries(data.sessions),'Sessions Monday through Sunday'],
      ['Revenue this month',new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2}).format(revenue),'Payments','mint',`${monthlyPaid.length} paid records`,dailySeries(monthlyPaid,p=>p.amount,recordTime),'Paid fee records by last update day']
    ]}/>
    <div className="dashboard-panels">
      <div className="card panel"><div className="panel-title"><div><h3>Today’s schedule</h3><small>{scheduledToday.length} {scheduledToday.length === 1?'session':'sessions'} · {teacherCount} {teacherCount===1?'tutor':'tutors'}</small></div><button className="link panel-link" onClick={()=>go('Schedule')}>View full schedule <Icon name="Chevron right"/></button></div>
        {list.length ? list.map(s=><div className="session-line" key={s._id}><div className="session-time"><b>{s.start}</b><small>{s.end}</small></div><div className="session-name"><b>{s.title}</b><small>{s.tutor || 'Unassigned tutor'}</small></div><Status status={clockMinutes(s.end)<=minute?'Ended':clockMinutes(s.start)<=minute?'In progress':'Upcoming'}/><button className="more-button" aria-label={`Open schedule for ${s.title}`} title="Open schedule" onClick={()=>go('Schedule')}><Icon name="More"/></button></div>) : <p className="empty-state">No sessions match this view.</p>}
      </div>
      <RecentActivity data={data} now={now} search={search}/>
    </div>
  </>;
}

export function Tutors({ data, search, add, remove, createTutorLogin }) {
  const [selected, setSelected] = useState(null);
  const [loginError, setLoginError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  async function saveLogin(event) {
    event.preventDefault();
    const { password, confirmation } = Object.fromEntries(new FormData(event.target));
    if (password !== confirmation) { setLoginError('Passwords do not match.'); return; }
    setBusy(true); setLoginError('');
    try {
      await createTutorLogin(selected._id, password);
      setNotice(`Login created for ${selected.email}. They can sign in with the password you set.`);
      setSelected(null);
    } catch (error) { setLoginError(error.message); }
    finally { setBusy(false); }
  }
  function selectTutor(tutor) {
    setSelected(tutor); setNotice(''); setLoginError('');
  }
  return <>
    <Title text="Tutors" sub="Manage your teaching team and monitor their performance." button="Add tutor"
      fields={[['name', 'Name'], ['email', 'Email', 'email'], ['subject', 'Subject'], ['phone', 'Phone'], ['hourlyRate', 'Hourly rate', 'number']]}
      onSave={b => add('tutors', { ...b, hourlyRate: Number(b.hourlyRate || 0) })} />
    {notice && <div className="notice" role="status">{notice}</div>}
    {selected && <form key={selected._id} className="card add" onSubmit={saveLogin}>
      <div><h3>Create tutor login</h3><p>{selected.name} · {selected.email}</p></div>
      <label>Password<input name="password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" /></label>
      <label>Confirm password<input name="confirmation" type="password" required minLength={8} maxLength={128} autoComplete="new-password" /></label>
      <small>Share the login details privately with this tutor.</small>
      {loginError && <p className="error" role="alert">{loginError}</p>}
      <div className="toolbar"><button className="primary" disabled={busy}>{busy ? 'Creating…' : 'Create login'}</button>
        <button className="link" type="button" disabled={busy} onClick={() => setSelected(null)}>Cancel</button></div>
    </form>}
    <div className="grid">{data.tutors.filter(t => match(t, search)).map(t => <div className="card" key={t._id}>
      <i className="avatar">{initials(t.name)}</i><h3>{t.name}</h3><p>{t.subject}</p>
      <div className="row"><small>Hourly rate<b>{t.hourlyRate ? `Rs. ${t.hourlyRate}` : 'Not set'}</b></small><small>Status<b>{t.status || 'active'}</b></small></div>
      <div className="toolbar"><button className="link" disabled={busy || t.status === 'inactive' || data.accounts.some(a => a.tutorId === t._id)} onClick={() => selectTutor(t)}>{data.accounts.some(a => a.tutorId === t._id) ? 'Login created' : 'Create login'}</button><button className="link" onClick={() => remove('tutors', t._id)}>Delete</button></div>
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
