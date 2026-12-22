import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAuth, firestoreStore, firestoreStoreWithFallback } from './auth-server.mjs';

function storeWith(status, message) {
  return firestoreStore('test-project', 'test-db', async url =>
    url.startsWith('http://metadata.')
      ? Response.json({ access_token: 'test-token', expires_in: 3600 })
      : Response.json({ error: { message } }, { status }));
}

test('a missing document is empty, but a missing database is unavailable', async () => {
  assert.equal(await storeWith(404, 'Document not found').get('cham_users', 'owner'), null);
  await assert.rejects(storeWith(404, 'The database test-db does not exist').get('cham_users', 'owner'), { status: 503 });
});

test('Firestore 404 document path is not mistaken for a missing database', async () => {
  const missing = 'Document "projects/boreal-doodad-j6shk/databases/ai-studio-71b45c71-26f3-4479-9372-306c6b35245a/documents/cham_users/health-check" not found.';
  assert.equal(await storeWith(404, missing).get('cham_users', 'health-check'), null);
  const store = firestoreStoreWithFallback('test-project', ['test-db', '(default)'], async url =>
    url.startsWith('http://metadata.')
      ? Response.json({ access_token: 'test-token', expires_in: 3600 })
      : Response.json({ error: { message: missing, status: 'NOT_FOUND' } }, { status: 404 }));
  assert.equal(await store.get('cham_users', 'health-check'), null);
  assert.equal(store.activeDatabase(), 'test-db');
});

test('failed account creation and collection reads cannot silently succeed', async () => {
  const store = storeWith(404, 'Not found');
  await assert.rejects(store.put('cham_users', 'owner', { role: 'admin' }, true), { status: 503 });
  await assert.rejects(store.list('cham_users'), { status: 503 });
});

test('permission failures remain unavailable and conflicts remain conflicts', async () => {
  await assert.rejects(storeWith(403, 'Permission denied').get('cham_users', 'owner'), { status: 503 });
  await assert.rejects(storeWith(409, 'Already exists').put('cham_users', 'owner', {}, true), { status: 409 });
});


test('fallback tries the next database when configured database is missing', async () => {
  const seen=[];
  const store=firestoreStoreWithFallback('test-project',['missing-db','(default)'],async url => {
    if (url.startsWith('http://metadata.')) return Response.json({access_token:'test-token',expires_in:3600});
    seen.push(url);
    if (url.includes('/databases/missing-db/')) {
      return Response.json({error:{message:'The database missing-db does not exist',status:'NOT_FOUND'}},{status:404});
    }
    return Response.json({fields:{payload:{stringValue:JSON.stringify({role:'admin'})}}});
  });
  assert.deepEqual(await store.get('cham_users','owner'),{role:'admin'});
  assert.equal(store.activeDatabase(),'(default)');
  assert.ok(seen.some(url=>url.includes('/databases/missing-db/')));
  assert.ok(seen.some(url=>url.includes('/databases/(default)/')));
});


test('quota exhaustion is not retried and pauses subsequent requests without accepting writes', async t => {
  let now=Date.now();t.mock.method(Date,'now',()=>now);
  let calls=0;
  const store=firestoreStore('test-project','test-db',async url=> {
    if(url.startsWith('http://metadata.'))return Response.json({access_token:'test-token',expires_in:3600});
    calls++;
    if(calls>1)return Response.json({fields:{payload:{stringValue:JSON.stringify({role:'admin'})}}});
    return Response.json({error:{status:'RESOURCE_EXHAUSTED',message:'Quota exceeded'}},{status:429});
  });
  await assert.rejects(store.get('cham_users','owner'),{status:503,storageCode:'RESOURCE_EXHAUSTED',retryAfterSeconds:60});
  await assert.rejects(store.put('cham_sessions','session',{}),{status:503,storageCode:'RESOURCE_EXHAUSTED'});
  assert.equal(calls,1);
  now+=60001;
  assert.deepEqual(await store.get('cham_users','owner'),{role:'admin'});
  assert.equal(calls,2);
});

test('a sustained quota failure increases cooldown, caps it, and recovers after a successful request', async t => {
  let now=1000000; t.mock.method(Date,'now',()=>now);
  let calls=0, available=false;
  const store=firestoreStoreWithFallback('test-project',['test-db','different-db'],async url=>{
    if(url.startsWith('http://metadata.'))return Response.json({access_token:'test-token',expires_in:3600});
    assert.match(url,/databases\/test-db\//,'Quota must never switch databases');
    calls++;
    return available ? Response.json({fields:{payload:{stringValue:'{"role":"admin"}'}}}) :
      Response.json({error:{status:'RESOURCE_EXHAUSTED',message:'Quota exceeded'}},{status:429});
  });
  for(const [index,seconds] of [60,120,240,300,300].entries()) {
    await assert.rejects(store.get('cham_users','owner'),{status:503,storageCode:'RESOURCE_EXHAUSTED',retryAfterSeconds:seconds});
    await assert.rejects(store.list('cham_classes'),{status:503,storageCode:'RESOURCE_EXHAUSTED',retryAfterSeconds:seconds});
    await assert.rejects(store.put('cham_student_sync','student',{}),{status:503,storageCode:'RESOURCE_EXHAUSTED'});
    assert.equal(calls,index+1);
    now+=seconds*1000;
  }
  available=true;
  assert.deepEqual(await store.get('cham_users','owner'),{role:'admin'});
  available=false;
  await assert.rejects(store.get('cham_users','owner'),{status:503,retryAfterSeconds:60});
  assert.equal(calls,7);
});

test('parallel exhaustion responses share one cooldown and an earlier success cannot cancel it', async t => {
  let now=1000000;t.mock.method(Date,'now',()=>now);
  const pending=[];
  const store=firestoreStore('test-project','test-db',async url=>{
    if(url.startsWith('http://metadata.'))return Response.json({access_token:'test-token',expires_in:3600});
    return new Promise(resolve=>pending.push(resolve));
  });
  const first=store.get('cham_users','one');
  const second=store.get('cham_users','two');
  const third=store.get('cham_users','three');
  while(pending.length<3)await new Promise(resolve=>setImmediate(resolve));
  const exhausted=()=>Response.json({error:{status:'RESOURCE_EXHAUSTED',message:'Quota exceeded'}},{status:429});
  pending[0](exhausted());
  await assert.rejects(first,{status:503,retryAfterSeconds:60});
  now+=1000;
  pending[1](exhausted());
  await assert.rejects(second,{status:503,retryAfterSeconds:59});
  pending[2](Response.json({fields:{payload:{stringValue:'{}'}}}));
  await third;
  await assert.rejects(store.get('cham_users','four'),{status:503,retryAfterSeconds:59});
  assert.equal(pending.length,3);
});

test('anonymous protected requests never touch storage even on cold start or during exhaustion', async ()=>{
  let io=0;
  const unavailable=async()=>{io++;throw Object.assign(Error('Quota exceeded'),{status:503,storageCode:'RESOURCE_EXHAUSTED'});};
  const auth=createAuth({store:{get:unavailable,put:unavailable,list:unavailable,remove:unavailable},adminEmail:'owner@example.com',adminPassword:'test-owner-password',secureCookie:false});
  const invoke=(pathname,method='GET',cookie='',data={})=>auth.handle(
    {method,url:pathname,headers:{host:'localhost',origin:'http://localhost','content-type':'application/json',cookie}},
    {setHeader(){}},pathname,async()=>data,(_res,status,body)=>{assert.ok([200,404].includes(status));return body;});
  for(const [path,method] of [
    ['/api/teacher/proposals','GET'],['/api/teacher/proposals','POST'],['/api/teacher/proposals','PUT'],
    ['/api/teacher/implementations','GET'],['/api/teacher/implementations','POST'],
    ['/api/teacher/classes','GET'],['/api/teacher/classes','PUT'],['/api/teacher/progress','GET'],['/api/teacher/progress','POST'],
    ['/api/teacher/workspace','GET'],['/api/teacher/workspace','PUT'],['/api/admin/users','GET'],['/api/admin/users','PUT'],
    ['/api/auth/password','POST'],['/api/auth/google','POST'],['/api/auth/login','POST'],
  ]) {
    await assert.rejects(invoke(path,method),{status:401});
    await assert.rejects(invoke(path,method,'cham_session=invalid'),{status:401});
  }
  await invoke('/api/auth/session');
  await invoke('/api/auth/logout','POST');
  await invoke('/api/auth/nonexistent');
  assert.equal(io,0,'No bootstrap, account lookup or collection scan without a valid cookie');
  await assert.rejects(invoke('/api/teacher/proposals','GET','cham_session='+'a'.repeat(64)),{status:503,storageCode:'RESOURCE_EXHAUSTED'});
  assert.equal(io,1,'A real-format session must still verify storage; do not hide Firestore outages');
});

