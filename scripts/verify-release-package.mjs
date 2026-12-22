import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const m=JSON.parse(readFileSync('dist/cham-release.json','utf8'));
assert.equal(m.schema,'cham-release-v1');
assert.match(m.commit,/^[a-f0-9]{40}$/);
assert.equal(m.commit,process.env.GITHUB_SHA);
assert.equal(m.indexSha256,hash(readFileSync('dist/index.html')));
assert.ok(m.assets.length>0);
for(const a of m.assets){
 assert.match(a.file,/^assets\/[\w.-]+\.(?:js|css)$/);
 assert.equal(a.sha256,hash(readFileSync('dist/'+a.file)));
}
assert.deepEqual(readFileSync('dist/cham-release.json'),readFileSync('.production-build/dist/cham-release.json'));
for(const f of ['content-server.mjs','release-readiness.mjs','school-admin-report.mjs','class-learning-tasks.mjs','auth-server.mjs']){
 assert.equal(hash(readFileSync(f)),hash(readFileSync('.production-build/'+f)),f);
}
for(const f of ['.env','content-data','.git','src'])assert.equal(existsSync('.production-build/'+f),false);
console.log('DOT7 PACKAGE VERIFIED',JSON.stringify({commit:m.commit,assets:m.assets.length,backendModulesVerified:5}));
