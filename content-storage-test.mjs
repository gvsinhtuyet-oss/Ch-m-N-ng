import test from 'node:test';
import assert from 'node:assert/strict';
import {contentStorage,createSharedContentReader} from './content-storage.mjs';
function memory() {
  const data=new Map();
  return {data,async put(c,id,value){data.set(c+'/'+id,structuredClone(value));},async get(c,id){return structuredClone(data.get(c+'/'+id)||null);},async list(c){return [...data].filter(([key])=>key.startsWith(c+'/')).map(([,v])=>structuredClone(v));}};
}
test('uploaded assets persist across fresh storage instances and Unicode round trips',async()=>{
  const store=memory(); const content={title:'Đà Nẵng 🌻',image:'data:image/png;base64,'+'A'.repeat(6*1024*1024)};
  await contentStorage(store).saveStation('g1-station-4',content);
  await contentStorage(store).saveTheme({desktop:'ảnh',mobile:'',lightness:.12,blur:0});
  const restored=await contentStorage(store).load();
  assert.deepEqual(restored.stations['g1-station-4'],content);
  assert.equal(restored.theme.desktop,'ảnh');
  assert.ok([...store.data.values()].every(v=>Buffer.byteLength(JSON.stringify(v))<1024*1024));
});
test('interrupted upload keeps previous published version',async()=>{
  const store=memory(); await contentStorage(store).saveStation('demo',{title:'old'});
  const original=store.put; let n=0;
  store.put=async(...args)=>{if (++n===2) throw new Error('network'); return original(...args);};
  await assert.rejects(contentStorage(store).saveStation('demo',{image:'A'.repeat(1024*1024)}));
  assert.deepEqual((await contentStorage(store).load()).stations.demo,{title:'old'});
});
test('corrupt or missing chunks return an error instead of empty content',async()=>{
  const store=memory(); await contentStorage(store).saveStation('demo',{title:'old'});
  const manifest=await store.get('cham_content','station-demo');
  store.data.delete('cham_content_chunks/'+manifest.chunks[0]);
  await assert.rejects(contentStorage(store).load(),e=>e.status===503);
});

const waitFor=()=>{let resolve,reject;const promise=new Promise((r,j)=>{resolve=r;reject=j;});return {promise,resolve,reject};};

test('public content refresh joins a classroom burst and keeps the existing five-minute window',async()=>{
  let now=1000,calls=0;const started=waitFor(),hold=waitFor();
  const reader=createSharedContentReader(async()=>{
    const version=++calls;if(version===1){started.resolve();await hold.promise;}return {stations:{demo:{version}},theme:{}};
  },{now:()=>now});
  const burst=Promise.all(Array.from({length:40},()=>reader.read()));await started.promise;hold.resolve();
  assert.ok((await burst).every(item=>item.stations.demo.version===1));assert.equal(calls,1);
  now+=299999;assert.equal((await reader.read()).stations.demo.version,1);assert.equal(calls,1);
  now++;const expired=await Promise.all([reader.read(),reader.read()]);
  assert.ok(expired.every(item=>item.stations.demo.version===2));assert.equal(calls,2);
});

test('publication invalidates a pending public content refresh; an older read cannot repopulate cache',async()=>{
  let calls=0;const oldStarted=waitFor(),oldHold=waitFor(),freshStarted=waitFor(),freshHold=waitFor();
  const reader=createSharedContentReader(async()=>{
    const version=++calls;
    if(version===1){oldStarted.resolve();await oldHold.promise;}
    if(version===2){freshStarted.resolve();await freshHold.promise;}
    return {stations:{demo:{version}},theme:{}};
  });
  const old=reader.read();await oldStarted.promise;reader.invalidate();
  const fresh=reader.read();await freshStarted.promise;oldHold.resolve();
  assert.equal((await old).stations.demo.version,1);
  const joined=reader.read();freshHold.resolve();
  assert.ok((await Promise.all([fresh,joined])).every(item=>item.stations.demo.version===2));
  assert.equal((await reader.read()).stations.demo.version,2);assert.equal(calls,2);
  reader.invalidate();assert.equal((await reader.read()).stations.demo.version,3);
});

test('failed public content refresh propagates failure and retries rather than returning empty content',async()=>{
  let calls=0;const reader=createSharedContentReader(async()=>{
    if(++calls===1)throw Object.assign(Error('storage unavailable'),{status:503});
    return {stations:{demo:{title:'published'}},theme:{}};
  });
  const results=await Promise.allSettled([reader.read(),reader.read()]);
  assert.ok(results.every(r=>r.status==='rejected'&&r.reason.status===503));assert.equal(calls,1);
  assert.equal((await reader.read()).stations.demo.title,'published');assert.equal(calls,2);
});
