import { Title, match } from './ui.jsx';

const sum = (list, status) => list.filter(p => !status || p.status === status).reduce((a, p) => a + p.amount, 0);
const money = n => '$' + n.toLocaleString();
const Stats = ({ items }) => <div className="grid">{items.map(([l, v]) => <div className="card" key={l}><small>{l}</small><strong>{v}</strong></div>)}</div>;

export function Payments({ data, search, add, remove, update }) {
  const list = data.payments;
  return <>
    <Title text="Payments" sub="Record student fees and mark them as paid." button="Add payment"
      fields={[['student', 'Student'], ['amount', 'Amount ($)', 'number']]} onSave={b => add('payments', { ...b, status: 'Pending' })} />
    <Stats items={[['Total billed', money(sum(list))], ['Received', money(sum(list, 'Paid'))], ['Pending', money(sum(list, 'Pending'))]]} />
    <div className="card scroll"><table><thead><tr><th>Student</th><th>Amount</th><th>Status</th><th /></tr></thead>
      <tbody>{list.filter(p => match(p, search)).map(p => <tr key={p._id}><td>{p.student}</td><td>{money(p.amount)}</td><td>{p.status}</td>
        <td>{p.status !== 'Paid' && <button className="link" onClick={() => update('payments', p._id, { status: 'Paid' })}>Mark as paid</button>}
          <button className="link" onClick={() => remove('payments', p._id)}>Delete</button></td></tr>)}</tbody></table></div>
  </>;
}

export function Admin({ data, search, go }) {
  const accounts = Object.values(JSON.parse(localStorage.getItem('users') || '{}'));
  const total = sum(data.payments), paid = sum(data.payments, 'Paid');
  return <>
    <Title text="Admin dashboard" sub="Accounts, records and fee collection in one place." />
    <Stats items={[['Accounts', accounts.length], ['Tutors', data.tutors.length], ['Students', data.students.length], ['Sessions', data.sessions.length]]} />
    <div className="card"><h3>Fee collection</h3><p>{money(paid)} received of {money(total)}</p>
      <progress style={{ width: '100%' }} max={total || 1} value={paid} />
      <button className="link" onClick={() => go('Payments')}>Manage payments</button></div>
    <div className="card scroll"><h3>Registered accounts</h3><table><thead><tr><th>Name</th><th>Email</th><th>Academy</th></tr></thead>
      <tbody>{accounts.filter(a => match({ n: a.name, e: a.email, a: a.academy }, search)).map(a => <tr key={a.email}><td>{a.name}</td><td>{a.email}</td><td>{a.academy}</td></tr>)}</tbody></table></div>
  </>;
}
