import { Title, match } from './ui.jsx';
import { initials } from './api';

const iconPaths = {
  Overview: <><rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/></>,
  Tutors: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.2a4 4 0 0 1 0 7.6"/></>,
  Students: <><path d="m2 10 10-5 10 5-10 5-10-5Zm4 2v5c3 3 9 3 12 0v-5m4-2v6"/></>,
  Schedule: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18m-13 4h.01M12 15h.01M16 15h.01M8 18h.01M12 18h.01"/></>,
  Payments: <><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18m-6 5h6m-6 0v3h6"/></>,
  Messages: <path d="M21 11a7 7 0 0 1-7 7H8l-5 3V8a4 4 0 0 1 4-4h7a7 7 0 0 1 7 7ZM8 9h8m-8 4h5"/>,
  Admin: <><path d="M12 3 3 7v5c0 4 3 7 9 9 6-2 9-5 9-9V7l-9-4Z"/><path d="m9 12 2 2 4-4"/></>,
  'My profile': <><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/></>,
  'Sign out': <><path d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5m5-14 5 5-5 5m-7-5h12"/></>,
  Search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  Clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  Course: <><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8m-8 4h8m-8 4h5"/></>
};
export function Icon({ name }) {
  return <svg aria-hidden="true" className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{iconPaths[name === 'My students' ? 'Students' : name] || iconPaths.Course}</svg>;
}
export const money = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value || 0));
const total = (list, status) => list.filter(p => !status || p.status === status).reduce((a, p) => a + Number(p.amount || 0), 0);
const week = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const asTime = minutes => `${String(Math.floor(minutes / 60)).padStart(2,'0')}:${String(minutes % 60).padStart(2,'0')}`;
const timeMinutes = time => Number(time?.slice(0,2)) * 60 + Number(time?.slice(3,5));
export const Status = ({ status }) => <span className={`status-pill ${['active','paid','upcoming'].includes(String(status).toLowerCase()) ? 'green' : 'neutral'}`}><span className="status-dot"/>{status ? String(status)[0].toUpperCase() + String(status).slice(1) : 'Unknown'}</span>;
function StatCards({ values }) {
  return <div className="tutor-stats">{values.map(([label, value, icon, color, hint]) => <div className="card stat" key={label}>
    <div className={`stat-icon ${color}`}><Icon name={icon}/></div><div><small>{label}</small><strong>{value}</strong></div>{hint && <small className="stat-hint">{hint}</small>}
  </div>)}</div>;
}
const courseCount = data => new Set(data.students.map(x => x.course).filter(Boolean)).size;

export function TutorOverview({ data, user, go, search }) {
  const now = new Date();
  const day = now.toLocaleDateString('en-US', { weekday: 'long' });
  const today = data.sessions.filter(s => s.day === day && match(s, search)).sort((a,b) => a.start.localeCompare(b.start));
  const time = now.getHours();
  const next = data.sessions.map(s => {
    const offset = (week.indexOf(s.day) - week.indexOf(day) + 7) % 7;
    const when = offset === 0 && timeMinutes(s.start) < now.getHours()*60+now.getMinutes() ? 7 : offset;
    return { ...s, offset: when };
  }).sort((a,b) => a.offset-b.offset || a.start.localeCompare(b.start))[0];
  return <>
    <div className="title"><div><p className="eyebrow date-label">{now.toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric' }).toUpperCase()}</p><h1>Good {time < 12 ? 'morning' : time < 17 ? 'afternoon' : 'evening'}, {user.name.split(' ')[0]}.</h1><p>Here’s your teaching overview at {user.academy} today.</p></div><span className="view-only"><Icon name="Admin"/>View only</span></div>
    <StatCards values={[
      ['My students', data.students.length, 'Students', 'purple', 'Assigned enrollments'],
      ['My courses', courseCount(data), 'Course', 'blue', 'Assigned student courses'],
      ['Classes this week', data.sessions.length, 'Schedule', 'peach', 'Weekly timetable'],
      ['Pending payout', money(total(data.payouts, 'Pending')), 'Payments', 'mint', 'Amount due to you']
    ]}/>
    <div className="dashboard-panels">
      <div className="card panel"><div className="panel-title"><div><h3>Today’s schedule</h3><small>{today.length} {today.length === 1 ? 'class' : 'classes'} · {day}</small></div><button className="link" onClick={() => go('Schedule')}>View full schedule ›</button></div>
        {today.length ? today.map(s => <div className="session-line" key={s._id}><div className="session-time"><b>{s.start}</b><small>{s.end}</small></div><div className="session-name"><b>{s.title}</b><small>{s.day}</small></div><Status status={timeMinutes(s.end) <= now.getHours()*60+now.getMinutes() ? 'Ended' : timeMinutes(s.start) <= now.getHours()*60+now.getMinutes() ? 'In progress' : 'Upcoming'}/></div>) : <p className="empty-state">No classes scheduled for today.</p>}
      </div>
      <div className="card panel"><div className="panel-title"><div><h3>Next class</h3><small>Your upcoming session</small></div><div className="stat-icon purple"><Icon name="Clock"/></div></div>
        {next ? <div className="next-class"><h3>{next.title}</h3><p>{next.offset === 0 ? 'Today' : next.offset === 1 ? 'Tomorrow' : next.day}</p><strong>{next.start}–{next.end}</strong></div> : <p className="empty-state">No upcoming classes.</p>}
      </div>
    </div>
    <div className="card panel scroll"><div className="panel-title"><div><h3>My students</h3><small>Students assigned to your courses</small></div><button className="link" onClick={() => go('My students')}>View all students ›</button></div><StudentTable list={data.students.filter(s => match(s, search)).slice(0,5)}/></div>
  </>;
}
function StudentTable({ list }) {
  return <table className="detail-table"><thead><tr><th>Student</th><th>Course</th><th>Grade</th><th>Phone</th><th>Status</th></tr></thead><tbody>
    {list.map(s => <tr key={s._id}><td><div className="person"><i>{initials(s.name)}</i><div><b>{s.name}</b><small>{s.email || '—'}</small></div></div></td><td>{s.course || '—'}</td><td>{s.grade || '—'}</td><td>{s.phone || '—'}</td><td><Status status={s.status}/></td></tr>)}
    {!list.length && <tr><td colSpan="5" className="empty-state">No assigned students match this view.</td></tr>}
  </tbody></table>;
}
export function TutorStudents({ data, search }) {
  const list = data.students.filter(s => match(s, search));
  const active = data.students.filter(s => s.status === 'active').length;
  return <><Title text="My students" sub="View the students enrolled in your assigned courses."/><StatCards values={[
    ['Total students', data.students.length, 'Students', 'purple'],
    ['Active students', active, 'Students', 'mint'],
    ['Assigned courses', courseCount(data), 'Course', 'peach']
  ]}/><div className="card panel scroll"><div className="panel-title"><div><h3>Enrolled students</h3><small>{list.length} records shown</small></div></div><StudentTable list={list}/></div></>;
}
export function TutorPayments({ data, search }) {
  const list = data.payouts.filter(p => match(p, search));
  return <><Title text="My payments" sub="View the payments you are due to receive from the academy."/><StatCards values={[
    ['Total payouts', money(total(data.payouts)), 'Payments', 'purple'],
    ['Received', money(total(data.payouts, 'Paid')), 'Payments', 'mint'],
    ['Pending', money(total(data.payouts, 'Pending')), 'Clock', 'peach']
  ]}/><div className="card panel scroll"><div className="panel-title"><div><h3>Payment history</h3><small>{list.length} records shown</small></div></div><table className="detail-table"><thead><tr><th>Description</th><th>Payment date</th><th>Amount</th><th>Status</th></tr></thead><tbody>
    {list.map(p => <tr key={p._id}><td><b>{p.description}</b></td><td>{p.dueDate || '—'}</td><td><b>{money(p.amount)}</b></td><td><Status status={p.status}/></td></tr>)}
    {!list.length && <tr><td colSpan="4" className="empty-state">No payout records yet.</td></tr>}
  </tbody></table></div></>;
}
export function TutorProfile({ data, user }) {
  const t = data.tutors[0];
  return <><Title text="My profile" sub="View your tutor details. Contact your administrator if information needs to be updated."/>
    {t && <div className="card profile-card"><div className="person"><i className="profile-avatar">{initials(t.name)}</i><div><h3>{t.name}</h3><p>{t.subject || 'Tutor'}</p></div><Status status={t.status}/></div><dl>{[['Work email',t.email],['Phone',t.phone],['Academy',user.academy],['Subject',t.subject],['Hourly rate',t.hourlyRate ? `Rs. ${t.hourlyRate}` : 'Not set'],['About',t.bio]].map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}</dl></div>}
  </>;
}
export function TutorTimetable({ data, search }) {
  const classes = data.sessions.filter(s => match(s,search));
  const hours = classes.length ? [
    Math.min(8*60,...classes.map(s => Math.floor(timeMinutes(s.start)/60)*60)),
    Math.max(17*60,...classes.map(s => Math.ceil(timeMinutes(s.end)/60)*60))
  ] : [8*60,17*60];
  const height = (hours[1]-hours[0])/60 * 76;
  const ticks = Array.from({length:(hours[1]-hours[0])/60}, (_,i)=>hours[0]+60*i);
  return <><Title text="My schedule" sub="Your weekly teaching timetable and class timings."/><div className="card panel scroll"><div className="panel-title"><div><h3>Weekly timetable</h3><small>{classes.length} classes · Academy local time</small></div><span className="view-only"><Icon name="Admin"/>View only</span></div><div className="time-grid">
    <div className="time-gutter"><div className="day-header">Time</div><div style={{height}}>{ticks.map(t => <div className="hour-label" key={t}>{asTime(t)}</div>)}</div></div>
    {week.map(day => <div className="time-column" key={day}><div className={'day-header '+(day===new Date().toLocaleDateString('en-US',{weekday:'long'})?'today':'')}>{day.slice(0,3)}</div><div className="time-track" style={{height}}>{classes.filter(s=>s.day===day).map(s=><div className={'time-event '+(timeMinutes(s.end)-timeMinutes(s.start)<45?'compact':'')} key={s._id} style={{top:(timeMinutes(s.start)-hours[0])/60*76,height:Math.max(24,(timeMinutes(s.end)-timeMinutes(s.start))/60*76-3)}} title={`${s.title}: ${s.start}–${s.end}`}><b>{s.title}</b><small>{s.start}–{s.end}</small></div>)}</div></div>)}
  </div></div><div className="card panel scroll"><div className="panel-title"><h3>Class timings</h3></div><table className="detail-table"><thead><tr><th>Day</th><th>Class</th><th>Start time</th><th>End time</th></tr></thead><tbody>{[...classes].sort((a,b)=>week.indexOf(a.day)-week.indexOf(b.day)||a.start.localeCompare(b.start)).map(s=><tr key={s._id}><td>{s.day}</td><td><b>{s.title}</b></td><td>{s.start}</td><td>{s.end}</td></tr>)}{!classes.length&&<tr><td colSpan="4" className="empty-state">No classes assigned yet.</td></tr>}</tbody></table></div></>;
}
