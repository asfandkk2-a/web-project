import { useState } from 'react';
import { Title, match } from './ui.jsx';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const sessionDay = session => {
  if (session.day) return session.day;
  if (session.date) {
    // Keep older date-based sessions visible after switching to weekday scheduling.
    return new Date(`${session.date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' });
  }
  return '';
};

const overlaps = (startA, endA, startB, endB) => startA < endB && endA > startB;

export default function Schedule({ data, search, add, remove }) {
  const [error, setError] = useState('');
  const all = data.sessions
    .filter(session => match(session, search))
    .sort((a, b) => (a.start || '').localeCompare(b.start || ''));

  const saveSession = async session => {
    setError('');
    if (session.start >= session.end) {
      setError('End time must be later than start time.');
      return false;
    }

    const conflict = data.sessions.find(existing =>
      (existing.tutor || '').trim().toLowerCase() === session.tutor.trim().toLowerCase() &&
      sessionDay(existing) === session.day &&
      overlaps(session.start, session.end, existing.start, existing.end)
    );

    if (conflict) {
      setError(`${session.tutor} already has a class on ${session.day} from ${conflict.start} to ${conflict.end}. Choose another time.`);
      return false;
    }

    try {
      await add('sessions', session);
      setError('');
      return true;
    } catch (requestError) {
      setError(requestError.message || 'Could not schedule this class.');
      return false;
    }
  };

  const card = session => (
    <div className="event" key={session._id}>
      <b>{session.title}</b>
      <small>{session.start}–{session.end}</small>
      <small>{session.tutor}</small>
      <button className="link" onClick={() => remove('sessions', session._id)}>Delete</button>
    </div>
  );

  return <>
    <Title
      text="Schedule"
      sub="Plan classes by weekday and prevent overlapping classes for the same teacher."
      button="Schedule class"
      fields={[
        ['title', 'Class title'],
        ['tutor', 'Teacher name'],
        ['day', 'Day of week', 'select', DAYS],
        ['start', 'Start time', 'time'],
        ['end', 'End time', 'time']
      ]}
      onSave={saveSession}
      error={error}
    />
    <div className="card scroll">
      <div className="week" style={{ gridTemplateColumns: 'repeat(7, minmax(120px, 1fr))' }}>
        {DAYS.map(day => (
          <div key={day}>
            <h3>{day}</h3>
            {all.filter(session => sessionDay(session) === day).map(card)}
          </div>
        ))}
      </div>
    </div>
  </>;
}
