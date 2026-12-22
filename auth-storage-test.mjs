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


// All I/O in these tests is simulated; no credentials or live Firestore.
const mockToken=()=>Response.json({access_token:'test-token',expires_in:3600});
const mockDoc=value=>({fields:{payload:{stringValue:JSON.stringify(value)}}});
const deferred=()=>{let resolve,reject;const promise=new Promise((r,j)=>{resolve=r;reject=j;});return {promise,resolve,reject};};

test('ten parallel identical reads use one Firestore request; subsequent reads are fresh and objects independent',async()=>{
  let calls=0;
  const hold=deferred(), started=deferred();
  const store=firestoreStore('test-project','test-db',async url=>{
    if(url.startsWith('http://metadata.'))return mockToken();
    const seq=++calls;
    if(seq===1){started.resolve();await hold.promise;}
    return Response.json(mockDoc({seq,nested:{flag:true}}));
  });
  const cohort=Array.from({length:10},()=>store.get('cham_users','one'));
  await started.promise;hold.resolve();
  const result=await Promise.all(cohort);
  assert.equal(calls,1);
  assert.ok(result.every(x=>x.seq===1));
  result[0].nested.flag=false;
  assert.equal(result[1].nested.flag,true);
  assert.equal((await store.get('cham_users','one')).seq,2);
  assert.equal(calls,2);
});

test('different documents, collection pages and databases do not share reads',async()=>{
  const calls=[];
  const fake=async url=>{
    if(url.startsWith('http://metadata.'))return mockToken();
    calls.push(url);
    const u=new URL(url);
    if(u.searchParams.has('pageSize')){
      const size=Number(u.searchParams.get('pageSize'));
      const next=!u.searchParams.has('pageToken')&&size===100;
      return Response.json({documents:Array.from({length:next?100:1},(_,i)=>mockDoc({size,i,page:u.searchParams.get('pageToken')})),...(next?{nextPageToken:'next+page'}:{})});
    }
    return Response.json(mockDoc({path:u.pathname}));
  };
  const a=firestoreStore('test-project','db-a',fake),b=firestoreStore('test-project','db-b',fake);
  const [one,two,other,small,large1,large2]=await Promise.all([
    a.get('cham_users','one'),a.get('cham_users','two'),b.get('cham_users','one'),
    a.listBounded('cham_classes',1),a.listBounded('cham_classes',101),a.listBounded('cham_classes',101)
  ]);
  assert.notEqual(one.path,two.path);assert.notEqual(one.path,other.path);
  assert.equal(small.records.length,1);assert.equal(large1.records.length,101);
  assert.deepEqual(large1,large2);
  assert.equal(large1.records[100].page,'next+page');
  assert.equal(calls.length,6);
  assert.equal(calls.filter(u=>u.includes('pageSize=100')).length,1);
  assert.equal(calls.filter(u=>u.includes('pageToken=next%2Bpage')).length,1);
});

test('mutation barriers prevent sharing reads from before or during a write',async()=>{
  let value=1,reads=0,writes=0;
  const firstStarted=deferred(),firstHold=deferred(),writeStarted=deferred(),writeHold=deferred(),afterStarted=deferred(),afterHold=deferred();
  const store=firestoreStore('test-project','test-db',async(url,options)=>{
    if(url.startsWith('http://metadata.'))return mockToken();
    if(options.method==='PATCH'){
      writes++;writeStarted.resolve();await writeHold.promise;value=2;
      return Response.json(mockDoc({value}));
    }
    const seq=++reads, snapshot=value;
    if(seq===1){firstStarted.resolve();await firstHold.promise;}
    if(seq===4){afterStarted.resolve();await afterHold.promise;}
    return Response.json(mockDoc({value:snapshot,seq}));
  });
  const before=store.get('cham_users','one');await firstStarted.promise;
  const write=store.put('cham_users','one',{value:2});await writeStarted.promise;
  const twoDuring=await Promise.all([store.get('cham_users','one'),store.get('cham_users','one')]);
  assert.deepEqual(twoDuring.map(r=>r.seq),[2,3]);
  writeHold.resolve();await write;
  const after=store.get('cham_users','one');await afterStarted.promise;
  firstHold.resolve();assert.equal((await before).value,1);
  const joined=store.get('cham_users','one');
  afterHold.resolve();
  assert.deepEqual(await Promise.all([after,joined]),[{value:2,seq:4},{value:2,seq:4}]);
  assert.equal(reads,4);assert.equal(writes,1);
});

test('shared failure is not cached and a subsequent request can recover',async()=>{
  let calls=0;const started=deferred(),hold=deferred();
  const store=firestoreStore('test-project','test-db',async url=>{
    if(url.startsWith('http://metadata.'))return mockToken();
    if(++calls===1){started.resolve();await hold.promise;return Response.json({error:{status:'PERMISSION_DENIED',message:'Unavailable'}},{status:403});}
    return Response.json(mockDoc({role:'teacher'}));
  });
  const pending=Promise.allSettled([store.get('cham_users','one'),store.get('cham_users','one')]);
  await started.promise;hold.resolve();
  for(const result of await pending){assert.equal(result.status,'rejected');assert.equal(result.reason.storageCode,'PERMISSION_DENIED');}
  assert.equal(calls,1);
  assert.deepEqual(await store.get('cham_users','one'),{role:'teacher'});
  assert.equal(calls,2);
});

test('concurrent quota exhaustion is shared, blocks new reads and writes and recovers after cooldown',async t=>{
  let now=1000000;t.mock.method(Date,'now',()=>now);
  let calls=0;const started=deferred(),hold=deferred();
  const store=firestoreStore('test-project','test-db',async url=>{
    if(url.startsWith('http://metadata.'))return mockToken();
    if(++calls===1){started.resolve();await hold.promise;return Response.json({error:{status:'RESOURCE_EXHAUSTED',message:'Quota exceeded'}},{status:429});}
    return Response.json(mockDoc({role:'teacher'}));
  });
  const pending=Promise.allSettled(Array.from({length:10},()=>store.get('cham_users','one')));
  await started.promise;hold.resolve();
  for(const result of await pending){assert.equal(result.status,'rejected');assert.equal(result.reason.retryAfterSeconds,60);}
  await assert.rejects(store.get('cham_users','one'),{status:503,storageCode:'RESOURCE_EXHAUSTED'});
  await assert.rejects(store.put('cham_users','one',{}),{status:503,storageCode:'RESOURCE_EXHAUSTED'});
  assert.equal(calls,1);
  now+=60001;
  assert.deepEqual(await store.get('cham_users','one'),{role:'teacher'});
  assert.equal(calls,2);
});
