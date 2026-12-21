import { useState } from 'react';

export function Title({ text, sub, button, fields, onSave, error }) {
  const [open, setOpen] = useState(false);
  return <>
    <div className="title"><div><h1>{text}</h1><p>{sub}</p></div>
      {button && <button className="primary" onClick={() => setOpen(!open)}>+ {button}</button>}</div>
    {open && <form className="card add" onSubmit={async e => {
      e.preventDefault(); const saved = await onSave(Object.fromEntries(new FormData(e.target))); if (saved !== false) setOpen(false); }}>
      {fields.map(([name, label, type = 'text', options]) => <label key={name}>{label}{type === 'select' ? <select name={name} required defaultValue=""><option value="" disabled>Select {label.toLowerCase()}</option>{options.map(option => <option key={option} value={option}>{option}</option>)}</select> : <input name={name} type={type} required />}</label>)}{error && <p role="alert">{error}</p>}
      <button className="primary">Save</button>
    </form>}
  </>;
}
export const match = (row, q) => Object.values(row).join(' ').toLowerCase().includes(q.toLowerCase());
