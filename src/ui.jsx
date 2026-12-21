import { useState } from 'react';

export function Title({ text, sub, eyebrow, button, fields, onSave, error }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  return <>
    <div className="title"><div>{eyebrow && <p className="eyebrow date-label">{eyebrow}</p>}<h1>{text}</h1><p>{sub}</p></div>
      {button && <button className="primary" onClick={() => setOpen(!open)}><span className="title-plus" aria-hidden="true">+</span>{button}</button>}</div>
    {open && <form className="card add" onSubmit={async e => {
      e.preventDefault(); setSaving(true); setSaveError('');
      try { const saved = await onSave(Object.fromEntries(new FormData(e.target))); if (saved !== false) setOpen(false); } catch (err) { setSaveError(err.message); } finally { setSaving(false); } }}>
      {fields.map(([name, label, type = 'text', options]) => <label key={name}>{label}{type === 'select' ? <select name={name} required defaultValue=""><option value="" disabled>Select {label.toLowerCase()}</option>{options.map(option => <option key={option.value ?? option} value={option.value ?? option}>{option.label ?? option}</option>)}</select> : <input name={name} type={type} step={type === 'number' ? '0.01' : undefined} min={type === 'number' ? 0 : undefined} required />}</label>)}{(saveError || error) && <p className="error" role="alert">{saveError || error}</p>}
      <button className="primary" disabled={saving}>{saving ? "Saving…" : "Save"}</button>
    </form>}
  </>;
}
export const match = (row, q) => Object.values(row).join(' ').toLowerCase().includes(q.toLowerCase());
