import { useState } from 'react';
import { Title, match } from './ui.jsx';
import { Status, money } from './TutorDashboard.jsx';
const sum = (list,status) => list.filter(p=>!status||p.status===status).reduce((a,p)=>a+Number(p.amount),0);
const Stats = ({ items }) => <div className="grid">{items.map(([l,v])=><div className="card" key={l}><small>{l}</small><strong>{v}</strong></div>)}</div>;

export function Payments({ data, search, add, remove, update }) {
  const [mode,setMode]=useState('fees');
  const [error,setError]=useState('');
  const payout=mode==='payouts', key=payout?'payouts':'payments', list=data[key];
  async function markPaid(p) {
    try { setError(''); await update(key,p._id,{status:'Paid'}); }
    catch(err){setError(err.message);}
  }
  return <>
    <div className="toolbar tabs"><button className={!payout?'on':''} onClick={()=>setMode('fees')}>Student fees</button><button className={payout?'on':''} onClick={()=>setMode('payouts')}>Tutor payouts</button></div>
    <Title key={mode} text={payout?'Tutor payouts':'Payments'} sub={payout?'Record what each tutor will receive. Tutors can only view their own payouts.':'Record student fees and mark them as paid.'}
      button={payout?'Add tutor payout':'Add payment'}
      fields={payout?[['tutorId','Tutor','select',data.tutors.map(t=>({value:t._id,label:t.name}))],['description','Description'],['amount','Amount ($)','number'],['dueDate','Payment date','date']]:[['student','Student'],['amount','Amount ($)','number']]} onSave={b=>add(key,b)}/>
    {error&&<p className="error" role="alert">{error}</p>}
    <Stats items={[[payout?'Total payouts':'Total billed',money(sum(list))],[payout?'Paid to tutors':'Received',money(sum(list,'Paid'))],['Pending',money(sum(list,'Pending'))]]}/>
    <div className="card scroll"><table><thead><tr><th>{payout?'Tutor':'Student'}</th>{payout&&<><th>Description</th><th>Payment date</th></>}<th>Amount</th><th>Status</th><th/></tr></thead><tbody>
      {list.filter(p=>match({...p,tutor:p.tutorId?.name},search)).map(p=><tr key={p._id}><td>{payout?p.tutorId?.name||'Deleted tutor':p.student}</td>{payout&&<><td>{p.description}</td><td>{p.dueDate}</td></>}<td>{money(p.amount)}</td><td><Status status={p.status}/></td><td>{p.status!=='Paid'&&<button className="link" onClick={()=>markPaid(p)}>Mark as paid</button>} <button className="link" onClick={()=>remove(key,p._id)}>Delete</button></td></tr>)}
      {!list.length&&<tr><td colSpan={payout?6:4} className="empty-state">No payment records yet.</td></tr>}
    </tbody></table></div>
  </>;
}
export function Admin({data,search,go}) {
  const accounts=data.accounts;
  const total=sum(data.payments), paid=sum(data.payments,'Paid');
  return <><Title text="Admin dashboard" sub="Accounts, records and fee collection in one place."/>
    <Stats items={ [['Accounts',accounts.length],['Tutors',data.tutors.length],['Students',data.students.length],['Sessions',data.sessions.length]] }/>
    <div className="card"><h3>Fee collection</h3><p>{money(paid)} received of {money(total)}</p><progress style={{width:'100%'}} max={total||1} value={paid}/><button className="link" onClick={()=>go('Payments')}>Manage payments</button></div>
    <div className="card scroll"><h3>Registered accounts</h3><table><thead><tr><th>Name</th><th>Email</th><th>Academy</th><th>Role</th></tr></thead><tbody>{accounts.filter(a=>match(a,search)).map(a=><tr key={a.id}><td>{a.name}</td><td>{a.email}</td><td>{a.academy}</td><td>{a.role}</td></tr>)}</tbody></table></div>
  </>;
}
