import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
const sha=b=>createHash('sha256').update(b).digest('hex');
let commit=process.env.GITHUB_SHA||'';
if(!/^[a-f0-9]{40}$/.test(commit)){try{commit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();}catch{commit='';}}
if(!/^[a-f0-9]{40}$/.test(commit))commit=null;
const html=readFileSync('dist/index.html');
const assets=readdirSync('dist/assets').filter(f=>f.endsWith('.js')||f.endsWith('.css')).sort();
const entry=assets.map(f=>({file:'assets/'+f,sha256:sha(readFileSync(join('dist/assets',f)))}));
const manifest={schema:'cham-release-v1',commit,createdAt:new Date().toISOString(),indexSha256:sha(html),assets:entry,backendContract:'cham-dot7-read-only-v1'};
writeFileSync('dist/cham-release.json',JSON.stringify(manifest,null,2)+'\n');
console.log('RELEASE IDENTITY',JSON.stringify({commit,assetCount:entry.length,indexSha256:manifest.indexSha256}));
