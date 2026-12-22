// A distinct read-only contract; never uses auth bootstrap or health write probes.
// No user data, project IDs, credentials, or raw upstream error messages are returned.
const safeCodes=new Set(['RESOURCE_EXHAUSTED','PERMISSION_DENIED','UNAUTHENTICATED','NOT_FOUND','UNAVAILABLE','DEADLINE_EXCEEDED','METADATA_TOKEN_ERROR']);
export const READINESS_CONTRACT='cham-dot7-read-only-v1';
export function createReleaseReadiness({store,now=Date.now}={}){
 let cached=null,cachedAt=0,pending=null;
 async function inspect(){
  if(!store)return {contract:READINESS_CONTRACT,storage:'unconfigured',writeTest:'not-run'};
  try{
   // Only a sentinel GET. Missing sentinel is a successful read, not a reason to create it.
   await store.get('cham_users','health-check');
   return {contract:READINESS_CONTRACT,storage:'connected',writeTest:'not-run'};
  }catch(e){
   return {contract:READINESS_CONTRACT,storage:'unavailable',storageCode:safeCodes.has(e?.storageCode)?e.storageCode:'UNKNOWN',writeTest:'not-run'};
  }
 }
 return async function handle(req,res,pathname,json){
  if(pathname!=='/api/release/readiness')return false;
  if(req.method!=='GET'){json(res,405,{error:'Chỉ hỗ trợ kiểm tra đọc.'});return true;}
  const ttl=cached?.storage==='connected'?30*60*1000:60*1000;
  if(!cached||now()-cachedAt>=ttl){
   if(!pending)pending=inspect().then(result=>{cached=result;cachedAt=now();return result;}).finally(()=>{pending=null;});
   await pending;
  }
  json(res,cached.storage==='connected'?200:503,cached);return true;
 };
}
