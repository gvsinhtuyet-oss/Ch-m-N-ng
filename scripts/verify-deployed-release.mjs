// Used only after an explicitly approved deployment, never during Dot 7 QA.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base='https://chamdanang-gddp.pages.dev';
const expected=JSON.parse(readFileSync('dist/cham-release.json','utf8'));
assert.equal(expected.commit,process.env.GITHUB_SHA);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const get=async path=>{
 const response=await fetch(base+path,{method:'GET',redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(20000)});
 assert.equal(response.status,200,path);return Buffer.from(await response.arrayBuffer());
};
const live=JSON.parse(await get('/cham-release.json'));
assert.deepEqual(live,expected,'Live release marker must exactly match this build');
assert.equal(digest(await get('/')),expected.indexSha256,'Live entry hash mismatch');
for(const asset of expected.assets){
 assert.match(asset.file,/^assets\/[\w.-]+\.(?:js|css)$/);
 assert.equal(digest(await get('/'+asset.file)),asset.sha256,asset.file);
}
console.log('EXACT DOT7 LIVE RELEASE VERIFIED',expected.commit);
