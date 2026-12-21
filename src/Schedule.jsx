import { useState } from 'react';
import { Title, match } from './ui.jsx';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const getDay = session => {
  if (session.day) return session.day;
  if (session.date) {
    return new Date(`${session.date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' });
  }
  return '';
};

const hasOverlap = (start, end, otherStart, otherEnd) =>
  start < otherEnd && end > otherStart;

export default function Schedule({ data, search = '', add, remove }) {
  const [error, setError] = useState('');
  const classes = (data.sessions || [])
    .filter(item => match(item, search))
    .sort((a, b) => (a.start || '').localeCompare(b.start || ''));

  const saveClass = async form => {
    setError('');

    if (form.start >= form.end) {
      setError('Please choose an end time later than the start time.');
      return false;
    }

    const conflict = classes.find(item =>
      (item.tutor || '').trim().toLowerCase() === form.tutor.trim().toLowerCase() &&
      getDay(item) === form.day &&
      hasOverlap(form.start, form.end, item.start, item.end)
    );

    if (conflict) {
      setError(`${form.tutor} already has a class on ${form.day} (${conflict.start}–${conflict.end}). Choose another time.`);
      return false;
    }

    try {
      await add('sessions', form);
      setError('');
      return true;
    } catch (err) {
      setError(err.message || 'Could not save this class.');
      return false;
    }
  };

  return <>
    <Title
      text="Weekly Class Schedule"
      sub="Add classes and see the weekly timetable. A teacher cannot have overlapping classes on the same day."
      button="Add class"
      fields={[
        ['title', 'Class name'],
        ['tutor', 'Teacher name'],
        ['day', 'Day', 'select', DAYS],
        ['start', 'Start time', 'time'],
        ['end', 'End time', 'time']
      ]}
      onSave={saveClass}
      error={error}
    />

    <div className="card scroll">
      <div className="week" style={{ gridTemplateColumns: 'repeat(7, minmax(120px, 1fr))' }}>
        {DAYS.map(day => {
          const dayClasses = classes.filter(item => getDay(item) === day);
          return <div key={day}>
            <h3>{day}</h3>
            {dayClasses.length === 0 && <small>No classes</small>}
            {dayClasses.map(item => <div className="event" key={item._id}>
              <b>{item.title}</b>
              <small>{item.start}–{item.end}</small>
              <small>Teacher: {item.tutor}</small>
              <button className="link" onClick={() => remove('sessions', item._id)}>Delete</button>
            </div>)}
          </div>;
        })}
      </div>
    </div>
  </>;
}
