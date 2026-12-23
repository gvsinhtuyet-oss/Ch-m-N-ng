// Existing restricted token stays in the GitHub runner; GET metadata only.
// Never print raw project configuration, token, or raw API errors.
import {mkdir,writeFile} from 'node:fs/promises';
const expectedBranch='deploy/cloudflare-preserve-api-20261028';
const expectedCommit='4e082f560cab2389d4b453c6548d10889f16efbc';
const token=process.env.CLOUDFLARE_API_TOKEN||'';
const result={checkedAt:new Date().toISOString(),mode:'metadata-only',project:'chamdanang-gddp',expectedProductionBranch:expectedBranch,expectedGitHead:expectedCommit,verified:false};
if(!token)result.reason='existing-token-not-configured';
else{
 try{
  const response=await fetch('https://api.cloudflare.com/client/v4/accounts/aaa9a25aacbd44596b54af8f82cbd1cc/pages/projects/chamdanang-gddp',{method:'GET',headers:{Authorization:'Bearer '+token,Accept:'application/json'},redirect:'manual',signal:AbortSignal.timeout(15000)});
  result.status=response.status;
  if(!response.ok)result.reason='cloudflare-metadata-not-authorized-or-unavailable';
  else{
   const data=await response.json();
   const p=data?.result,d=p?.canonical_deployment;
   const branch=v=>typeof v==='string'&&/^[\w./-]{1,150}$/.test(v)?v:null;
   const commit=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v)?v:null;
   const safeId=v=>typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v)?v:null;
   result.productionBranch=branch(p?.production_branch);
   result.deployedCommit=commit(d?.deployment_trigger?.metadata?.commit_hash);
   result.deploymentId=safeId(d?.id);
   result.deploymentEnvironment=d?.environment==='production'?'production':null;
   result.deploymentSuccess=d?.latest_stage?.status==='success';
   result.verified=data?.success===true&&p?.name==='chamdanang-gddp'&&result.productionBranch===expectedBranch&&result.deploymentEnvironment==='production'&&result.deploymentSuccess&&result.deployedCommit===expectedCommit;
   if(!result.verified)result.reason='production-branch-or-live-commit-not-proven';
  }
 }catch{result.reason='metadata-request-failed';}
}
console.log('DOT7 CLOUDFLARE',JSON.stringify(result));
await mkdir('dot7-preflight',{recursive:true});await writeFile('dot7-preflight/cloudflare.json',JSON.stringify(result,null,2)+'\n');
if(!result.verified)process.exitCode=1;
