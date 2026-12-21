const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const Account = require('../models/Account');
const AuthSession = require('../models/AuthSession');
const Tutor = require('../models/Tutor');
const Student = require('../models/Student');
const Session = require('../models/Session');
const Payment = require('../models/Payment');
const TutorInvite = require('../models/TutorInvite');
const { digest, randomToken, hashPassword, verifyPassword } = require('../services/security');

const alice = { _id:'aaaaaaaaaaaaaaaaaaaaaaaa', name:'Ayesha Khan', email:'ayesha@example.com', status:'active' };
const bob = { _id:'bbbbbbbbbbbbbbbbbbbbbbbb', name:'Hamza Ahmed', email:'hamza@example.com', status:'active' };
const tutors = [alice,bob];
const students = [
  {_id:'1', name:'Maryam', tutor:alice._id },
  {_id:'2', name:'Ali', tutor:bob._id }
];
const classes = [
  {_id:'1', title:'Mathematics', tutorId:alice._id },
  {_id:'2', title:'Physics', tutorId:bob._id },
  {_id:'3', title:'Unlinked legacy class', tutor:alice.name, tutorId:null }
];
const payments = [
  {_id:'1',kind:'payout',tutorId:alice._id,amount:100},
  {_id:'2',kind:'payout',tutorId:bob._id,amount:200},
  {_id:'3',kind:'fee',student:'Maryam',amount:500}
];
const token = randomToken(), otherToken = randomToken(), adminToken = randomToken();
const users = {
  alice: {_id:'alice', role:'tutor', tutorId:alice._id, academy:'Test', name:alice.name, email:alice.email},
  bob: {_id:'bob', role:'tutor', tutorId:bob._id, academy:'Test', name:bob.name, email:bob.email},
  admin: {_id:'admin', role:'admin', academy:'Test', name:'Admin', email:'admin@example.com'}
};
const tokenUsers = { [digest(token)]:'alice', [digest(otherToken)]:'bob', [digest(adminToken)]:'admin' };
const matching = (rows, filter={}) => rows.filter(row => Object.entries(filter).every(([k,v]) => String(row[k])===String(v)));
function query(result) {
  return { populate(){return this;},sort(){return this;},select(){return this;},then(resolve,reject){return Promise.resolve(result).then(resolve,reject);} };
}
let server, root;
before(async () => {
  AuthSession.findOne = async filter => tokenUsers[filter.tokenHash] ? { account:tokenUsers[filter.tokenHash] } : null;
  Account.findById = async id => users[id];
  Account.exists = async () => false;
  TutorInvite.findOne = async () => null;
  Tutor.findOne = async filter => matching(tutors,filter)[0] || null;
  Tutor.findById = async id => matching(tutors,{_id:id})[0] || null;
  Tutor.find = filter => query(matching(tutors,filter));
  Student.find = filter => query(matching(students,filter));
  Student.findOne = filter => query(matching(students,filter)[0] || null);
  Session.find = filter => query(matching(classes,filter));
  Payment.find = filter => query(matching(payments,filter));
  server = app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  root = `http://127.0.0.1:${server.address().port}/api`;
});
after(async () => { await new Promise(resolve=>server.close(resolve)); });
async function call(path, options={}) {
  const {auth,method='GET',body}=options;
  const r = await fetch(root+path,{method,headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},...(body?{body:JSON.stringify(body)}:{})});
  return {status:r.status,body:await r.json()};
}
test('unauthenticated and forged identities cannot access private records',async()=>{
  for(const path of ['/tutors','/students','/sessions','/payments','/payouts','/messages','/auth/accounts']){
    assert.equal((await call(path)).status,401,path);
    assert.equal((await call(path,{auth:randomToken()})).status,401,path);
  }
});
test('each tutor sees only their own profile, students, linked classes and payouts',async()=>{
  for(const [auth,expected] of [[token,'1'],[otherToken,'2']]){
    for(const path of ['/students','/sessions','/payouts']){
      const r=await call(path+'?tutorId='+bob._id,{auth});
      assert.equal(r.status,200,path);
      assert.deepEqual(r.body.map(x=>x._id),[expected],path);
    }
    const t=await call('/tutors',{auth});
    assert.equal(t.body.length,1);
    assert.equal(t.body[0]._id,expected==='1'?alice._id:bob._id);
  }
});
test('direct ID access and restricted admin records do not leak',async()=>{
  assert.equal((await call('/students/2',{auth:token})).status,404);
  assert.equal((await call('/tutors/'+bob._id,{auth:token})).status,404);
  for(const path of ['/payments','/messages','/auth/accounts']) assert.equal((await call(path,{auth:token})).status,403);
});
test('tutors cannot write or delete records or issue invitations',async()=>{
  for(const path of ['/students','/tutors','/sessions','/payments','/payouts','/messages','/auth/invites/'+alice._id]){
    assert.equal((await call(path,{auth:token,method:'POST',body:{name:'Changed'}})).status,403,path);
  }
  for(const path of ['/students/1','/tutors/'+alice._id,'/sessions/1','/payments/1','/payouts/1']){
    assert.equal((await call(path,{auth:token,method:'PUT',body:{status:'Paid'}})).status,403,path);
    assert.equal((await call(path,{auth:token,method:'DELETE'})).status,403,path);
  }
  assert.equal((await call('/messages/1',{auth:token,method:'DELETE'})).status,403);
});
test('administrators retain broad read access',async()=>{
  assert.equal((await call('/students',{auth:adminToken})).body.length,2);
  assert.equal((await call('/tutors',{auth:adminToken})).body.length,2);
  assert.equal((await call('/sessions',{auth:adminToken})).body.length,3);
  assert.equal((await call('/payouts',{auth:adminToken})).body.length,2);
  assert.equal((await call('/payments',{auth:adminToken})).body.length,1);
});
test('signup requires a trusted setup code or matching tutor invitation',async()=>{
  delete process.env.ADMIN_SETUP_CODE;
  const body={email:'new@example.com',password:'valid-password',name:'New',academy:'Test',code:'untrusted'};
  assert.equal((await call('/auth/signup',{method:'POST',body:{...body,role:'admin'}})).status,403);
  assert.equal((await call('/auth/signup',{method:'POST',body:{...body,role:'tutor'}})).status,403);
});
test('passwords are hashed with random salt and verified',async()=>{
  const a=await hashPassword('password-for-test'), b=await hashPassword('password-for-test');
  assert.notEqual(a,b);
  assert.equal(await verifyPassword('password-for-test',a),true);
  assert.equal(await verifyPassword('incorrect-password',a),false);
});
