import { useState } from 'react';
import { Title, match } from './ui.jsx';

const iso = d => d.toLocaleDateString('en-CA');
export default function Schedule({ data, search, add, remove }) {
  const [view, setView] = useState('Week');
  const [date, setDate] = useState(new Date());
  const monday = new Date(date); monday.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  const week = [...Array(7)].map((_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return d; });
  const days = view === 'Day' ? [date] : week;
  const move = n => { const d = new Date(date);
    if (view === 'Month') d.setMonth(d.getMonth() + n, 1); else d.setDate(d.getDate() + n * (view === 'Day' ? 1 : 7));
    setDate(d); };
  const all = data.sessions.filter(s => match(s, search)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const card = s => <div className="event" key={s._id}><b>{s.title}</b><small>{view === 'Month' && s.date + ' · '}{s.start}–{s.end}</small><small>{s.tutor}, {s.student}</small>
    <button className="link" onClick={() => remove('sessions', s._id)}>Delete</button></div>;
  return <>
    <Title text="Schedule" sub="Plan and manage all tutoring sessions." button="Schedule session"
      fields={[['title', 'Title'], ['tutor', 'Tutor'], ['student', 'Student'], ['date', 'Date', 'date'], ['start', 'Start', 'time'], ['end', 'End', 'time']]} onSave={b => add('sessions', b)} />
    <div className="toolbar">
      <button onClick={() => move(-1)} aria-label="Previous">‹</button><button onClick={() => move(1)} aria-label="Next">›</button>
      <b>{view === 'Month' ? date.toLocaleDateString('en', { month: 'long', year: 'numeric' }) : days.length === 1 ? date.toDateString() : `${week[0].toDateString()} – ${week[6].toDateString()}`}</b>
      <button onClick={() => setDate(new Date())}>Today</button>
      {['Day', 'Week', 'Month'].map(v => <button key={v} className={v === view ? 'on' : ''} onClick={() => setView(v)}>{v}</button>)}
    </div>
    {view === 'Month' ? <div className="card">{all.filter(s => s.date.startsWith(iso(date).slice(0, 7))).map(card)}</div>
      : <div className="card scroll"><div className="week" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(120px, 1fr))` }}>
        {days.map(d => <div key={iso(d)}><h3>{d.toLocaleDateString('en', { weekday: 'short', day: 'numeric' })}</h3>{all.filter(s => s.date === iso(d)).map(card)}</div>)}
      </div></div>}
  </>;
}
