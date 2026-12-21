import { useState } from 'react';

export function Title({ text, sub, button, fields, onSave }) {
  const [open, setOpen] = useState(false);
  return <>
    <div className="title"><div><h1>{text}</h1><p>{sub}</p></div>
      {button && <button className="primary" onClick={() => setOpen(!open)}>+ {button}</button>}</div>
    {open && <form className="card add" onSubmit={async e => {
      e.preventDefault(); await onSave(Object.fromEntries(new FormData(e.target))); setOpen(false); }}>
      {fields.map(([name, label, type = 'text']) => <label key={name}>{label}<input name={name} type={type} required /></label>)}
      <button className="primary">Save</button>
    </form>}
  </>;
}
export const match = (row, q) => Object.values(row).join(' ').toLowerCase().includes(q.toLowerCase());
