import { useState } from 'react';
import { Title, match } from './ui.jsx';
import { TutorTimetable } from './TutorDashboard.jsx';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function Schedule(props) {
  return props.readOnly ? <TutorTimetable {...props}/> : <AdminSchedule {...props}/>;
}
function AdminSchedule({ data, search = '', add, update, remove }) {
  const [error, setError] = useState('');
  const classes = data.sessions.filter(item => match(item, search)).sort((a,b) => a.start.localeCompare(b.start));
  const saveClass = async form => {
    setError('');
    if (form.start >= form.end) { setError('Please choose an end time later than the start time.'); return false; }
    try { await add('sessions', form); return true; }
    catch (err) { setError(err.message); return false; }
  };
  async function linkClass(event, item) {
    setError('');
    const tutorId = event.currentTarget.value;
    if (!tutorId) return;
    try { await update('sessions', item._id, { tutorId }); }
    catch (err) { setError(err.message); }
  }
  return <>
    <Title text="Weekly Class Schedule" sub="Manage classes and their weekly timings." button="Add class"
      fields={[['title','Class name'],['tutorId','Teacher','select',data.tutors.map(t=>({value:t._id,label:t.name}))],['day','Day','select',DAYS],['start','Start time','time'],['end','End time','time']]} onSave={saveClass} error={error}/>
    {error && <p className="error" role="alert">{error}</p>}
    {classes.some(s=>!s.tutorId) && <div className="notice">Older classes need to be linked to a tutor before they appear on that tutor’s dashboard.</div>}
    <div className="card scroll"><div className="week" style={{gridTemplateColumns:'repeat(7,minmax(140px,1fr))'}}>
      {DAYS.map(day => <div key={day}><h3>{day}</h3>{!classes.some(s=>s.day===day)&&<small>No classes</small>}
      {classes.filter(item=>item.day===day).map(item=><div className="event" key={item._id}><b>{item.title}</b><small>{item.start}–{item.end}</small><small>Teacher: {item.tutor}</small>
      {!item.tutorId&&<label className="legacy-link">Link tutor<select aria-label={`Link tutor to ${item.title}`} value="" onChange={e=>linkClass(e,item)}><option value="">Select tutor</option>{data.tutors.map(t=><option key={t._id} value={t._id}>{t.name}</option>)}</select></label>}
      <button className="link" onClick={()=>remove('sessions',item._id)}>Delete</button></div>)}</div>)}
    </div></div>
  </>;
}
