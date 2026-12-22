import test from 'node:test';
import assert from 'node:assert/strict';
import {createReleaseReadiness,READINESS_CONTRACT} from './release-readiness.mjs';
const route='/api/release/readiness';
const probe=(handle,method='GET',pathname=route)=>new Promise((resolve,reject)=>{
 handle({method},null,pathname,(_res,status,data)=>resolve({status,data})).then(handled=>{if(!handled)resolve(null);},reject);
});
test('readiness coalesces concurrent requests, caches success for 30 min, no writes',async()=>{
 let count=0,t=1000;
 const handle=createReleaseReadiness({now:()=>t,store:{async get(c,id){assert.equal(c,'cham_users');assert.equal(id,'health-check');count++;await new Promise(r=>setTimeout(r,4));return {private:'never-return'};},async put(){assert.fail('write');},async remove(){assert.fail('delete');}}});
 const responses=await Promise.all(Array.from({length:10},()=>probe(handle)));
 assert.equal(count,1);
 for(const r of responses)assert.deepEqual(r,{status:200,data:{contract:READINESS_CONTRACT,storage:'connected',writeTest:'not-run'}});
 t+=29*60*1000;await probe(handle);assert.equal(count,1);
 t+=60*1000;await probe(handle);assert.equal(count,2);
});
test('quota response strips private error text and retries only after cache expires',async()=>{
 let t=1000,count=0;
 const h=createReleaseReadiness({now:()=>t,store:{async get(){count++;throw Object.assign(Error('private project secret'),{storageCode:'RESOURCE_EXHAUSTED'});}}});
 assert.deepEqual(await probe(h),{status:503,data:{contract:READINESS_CONTRACT,storage:'unavailable',storageCode:'RESOURCE_EXHAUSTED',writeTest:'not-run'}});
 t+=59000;await probe(h);assert.equal(count,1);t+=1000;await probe(h);assert.equal(count,2);
});
test('unconfigured is fail closed, unsafe code redacted, other methods/routes do not touch store',async()=>{
 assert.deepEqual(await probe(createReleaseReadiness()),{status:503,data:{contract:READINESS_CONTRACT,storage:'unconfigured',writeTest:'not-run'}});
 let count=0;const h=createReleaseReadiness({store:{async get(){count++;throw Object.assign(Error('sensitive'),{storageCode:'private'});}}});
 assert.equal((await probe(h,'POST')).status,405);assert.equal(await probe(h,'GET','/api/other'),null);assert.equal(count,0);
 assert.equal((await probe(h)).data.storageCode,'UNKNOWN');assert.equal(count,1);
});
