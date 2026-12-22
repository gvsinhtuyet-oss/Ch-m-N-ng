// Read-only acceptance, no cookies, redirects, login or mutation.
// The older /api/health route is deliberately excluded because legacy deployments
// may perform a write/delete probe. Only the new unique contract can prove storage.
import {mkdir,writeFile} from 'node:fs/promises';
const origins=['https://chamdanang-gddp.pages.dev','https://chamdanang-gddp.ai.studio'];
const cases=[
 {path:'/',kind:'html'},
 {path:'/cham-release.json',kind:'release-marker'},
 {path:'/api/auth/google/config',kind:'google-config'},
 {path:'/api/auth/session',kind:'anonymous'},
 {path:'/api/teacher/classes',kind:'protected'},
 {path:'/api/teacher/student-access',kind:'protected'},
 {path:'/api/teacher/learning-tasks',kind:'protected'},
 {path:'/api/admin/school-report',kind:'protected'},
 {path:'/api/admin/school-class-report',kind:'protected'},
 {path:'/api/release/readiness',kind:'readiness'},
];
// A single extra catalog GET (known read-only) can distinguish fallback from
// published content, but can never establish quota/write readiness.
const codes=new Set(['RESOURCE_EXHAUSTED','PERMISSION_DENIED','UNAUTHENTICATED','NOT_FOUND','UNAVAILABLE','DEADLINE_EXCEEDED','METADATA_TOKEN_ERROR','UNKNOWN']);
async function probe(origin,{path,kind}){
 const info={origin,path,kind,status:null,ok:false};
 try{
  const r=await fetch(new URL(path,origin),{method:'GET',headers:{Accept:kind==='html'?'text/html':'application/json'},redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(14000)});
  info.status=r.status;
  const type=r.headers.get('content-type')||'';
  info.json=type.includes('application/json');
  info.cloudflareEdge=!!r.headers.get('cf-ray');
  if(kind==='html'){
    const html=type.includes('text/html')?await r.text():'';
    info.ok=r.status===200&&html.includes('id="root"')&&html.includes('CHẠM ĐÀ NẴNG');
    info.entryAssets=[...html.matchAll(/<script\b[^>]*src=["']([^"']+\.js)["']/gi)].map(m=>m[1]).filter(m=>/^\/assets\/[\w.-]+\.js$/.test(m)).slice(0,4);
  }else if(info.json){
    const data=await r.json().catch(()=>null);
    if(kind==='protected')info.ok=[401,403].includes(r.status);
    else if(kind==='anonymous')info.ok=r.status===200&&data?.user===null;
    else if(kind==='google-config'){info.ok=r.status===200&&typeof data?.clientId==='string';info.configured=info.ok&&Boolean(data.clientId);}
    else if(kind==='release-marker'){info.ok=r.status===200&&data?.schema==='cham-release-v1'&&/^[a-f0-9]{40}$/.test(data?.commit||'');info.commit=info.ok?data.commit:null;}
    else if(kind==='readiness'){
      info.contract=data?.contract==='cham-dot7-read-only-v1';
      info.storage=info.contract&&['connected','unavailable','unconfigured'].includes(data.storage)?data.storage:'unverified';
      if(info.contract&&codes.has(data?.storageCode))info.storageCode=data.storageCode;
      info.ok=r.status===200&&info.contract&&data.writeTest==='not-run'&&info.storage==='connected';
    }else if(kind==='catalog'){
      info.ok=r.status===200&&Array.isArray(data?.records);
      info.published=data?.published===true;
      info.fallback=data?.temporaryFallback===true||data?.source==='bundled-fallback';
      info.source=['bundled-reference','bundled-fallback'].includes(data?.source)?data.source:info.published?'published':'unknown';
    }
  }
 }catch(e){info.error=e?.name==='TimeoutError'?'timeout':'network-or-invalid-response';}
 console.log('DOT7 PUBLIC',JSON.stringify(info));return info;
}
// Run each route once per host, no retry storms. No actual IDs or user objects.
const backendOnly=process.argv.includes('--backend-only');
const selectedCases=backendOnly?cases.filter(c=>!['html','release-marker'].includes(c.kind)):cases;
const results=[];
for(const origin of origins){
 for(let i=0;i<selectedCases.length;i+=3)results.push(...await Promise.all(selectedCases.slice(i,i+3).map(c=>probe(origin,c))));
}
if(!backendOnly)results.push(await probe(origins[0],{path:'/api/gddp/catalog',kind:'catalog'}));
const blockers=results.filter(r=>r.kind!=='catalog'&&!r.ok).map(r=>({origin:r.origin,path:r.path,status:r.status,kind:r.kind}));
const report={checkedAt:new Date().toISOString(),mode:'anonymous-read-only',results,blockers,releaseReady:false,reason:'Independent backup, quota and approved staged rehearsal remain required; this probe does not test writes.'};
await mkdir('dot7-preflight',{recursive:true});await writeFile('dot7-preflight/public.json',JSON.stringify(report,null,2)+'\n');
if(blockers.length)process.exitCode=1;
