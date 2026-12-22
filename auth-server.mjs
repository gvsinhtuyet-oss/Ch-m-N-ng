import {googleClientId,verifyGoogleCredential,newGoogleChallenge} from './google-identity.mjs';
import {cleanGddpCatalog} from './gddp-catalog.mjs';
import { randomBytes, createHash, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

// Teacher-issued learner identities and code rotation share the auth boundary.
export const {rosterAccessId,rosterSlots,resolveStudentSync,createStudentAccess}=(()=>{
const hash=v=>createHash('sha256').update(v).digest('hex');
const norm=v=>String(v||'').trim().replace(/\s+/g,' ').normalize('NFC').toLocaleLowerCase('vi');
const clean=v=>String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const fail=(status,message)=>Object.assign(Error(message),{status});
const newCode=()=>{const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';return [...randomBytes(12)].map(b=>alphabet[b%32]).join('').match(/.{4}/g).join('-');};
function rosterAccessId(classId,name,occurrence){return hash(classId+':'+norm(name)+':'+occurrence);}
function rosterSlots(classroom){
 const counts=new Map();return classroom.students.map((name,index)=>{const key=norm(name),occurrence=counts.get(key)||0;counts.set(key,occurrence+1);return {id:rosterAccessId(classroom.id,name,occurrence),name,index,occurrence};});
}
// Codes only locate a stable progress document. Rotating a code never copies or
// resets progress, and old codes are rejected even if a browser kept them.
async function resolveStudentSync(store,key){
 const saved=await store.get('cham_student_sync',key);if(!saved?.profile)return null;
 if(!saved.accessId)return {key,saved};
 const access=await store.get('cham_student_access',saved.accessId);
 if(!access||access.activeKey!==key)return null;
 const canonical=access.canonicalKey===key?saved:await store.get('cham_student_sync',access.canonicalKey);
 if(!canonical?.profile||canonical.accessId!==saved.accessId)return null;
 return {key:access.canonicalKey,saved:canonical};
}
function createStudentAccess({store,auth}){
 return async function handle(req,res,pathname,body,json){
  if(pathname!=='/api/teacher/student-access')return false;
  const staff=await auth.requireTeacher(req);
  if(!['GET','POST'].includes(req.method))throw fail(405,'Phương thức không hỗ trợ.');
  if(req.method==='POST')auth.sameOrigin(req);
  const data=req.method==='GET'?Object.fromEntries(new URL(req.url,'https://app.local').searchParams):await body(req);
  if(!/^[a-f0-9]{64}$/.test(data.classId||''))throw fail(400,'Vui lòng chọn lớp.');
  const classroom=await store.get('cham_classes',data.classId);
  if(!classroom)throw fail(404,'Không tìm thấy lớp.');
  if(staff.role!=='admin'&&classroom.teacherId!==staff.id)throw fail(403,'Bạn chỉ được quản lý học sinh của lớp mình.');
  const slots=rosterSlots(classroom);
  if(req.method==='GET'){
   const students=await Promise.all(slots.map(async slot=>{const access=await store.get('cham_student_access',slot.id);return {...slot,issued:!!access?.activeKey,studentId:access?.profile?.id||null};}));
   json(res,200,{students});return true;
  }
  const slot=slots.find(s=>s.id===data.studentId);if(!slot)throw fail(404,'Học sinh không còn trong danh sách lớp. Hãy tải lại.');
  if(!['issue','rotate','adopt'].includes(data.action))throw fail(400,'Thao tác chưa hợp lệ.');
  let access=await store.get('cham_student_access',slot.id);
  if(data.action==='issue'&&access?.activeKey)throw fail(409,'Em đã có mã. Dùng mã đã cấp hoặc chọn Cấp lại mã.');
  if(data.action==='rotate'&&!access?.activeKey)throw fail(409,'Em chưa có mã để cấp lại.');
  if(data.action==='adopt'&&access?.activeKey)throw fail(409,'Em đã có hồ sơ. Không tự gộp tiến độ; vui lòng liên hệ quản trị.');
  let canonicalKey=access?.canonicalKey,profile=access?.profile,code,key;
  if(data.action==='adopt'){
   code=clean(data.syncCode);if(code.length!==12)throw fail(400,'Mã cũ cần đủ 12 ký tự.');key=hash(code);
   const old=await store.get('cham_student_sync',key);
   if(!old?.profile||old.accessId)throw fail(409,'Mã không tồn tại hoặc đã thuộc một hồ sơ được quản lý.');
   if(norm(old.profile.name)!==norm(slot.name)||old.profile.grade!==classroom.grade||norm(old.profile.className)!==norm(classroom.name))throw fail(400,'Tên, khối và lớp của mã cũ không khớp. Không ghép hồ sơ.');
   try{await store.put('cham_student_claims',key,{accessId:slot.id},true);}catch(e){if(e.status!==409)throw e;const claim=await store.get('cham_student_claims',key);if(claim?.accessId!==slot.id)throw fail(409,'Mã cũ đã được liên kết với một học sinh khác.');}
   profile={...old.profile,classId:classroom.id};canonicalKey=key;
   await store.put('cham_student_sync',key,{...old,profile,accessId:slot.id});
  }else{
   for(let n=0;n<6;n++){code=newCode();key=hash(clean(code));if(!await store.get('cham_student_sync',key))break;key=null;}
   if(!key)throw fail(503,'Chưa cấp được mã, vui lòng thử lại.');
   if(!canonicalKey){
    canonicalKey=hash('managed-student:'+slot.id);
    profile={id:'student-'+slot.id,name:slot.name,className:classroom.name,grade:classroom.grade,classId:classroom.id};
    try{await store.put('cham_student_sync',canonicalKey,{profile,progress:{},accessId:slot.id,createdAt:Date.now(),updatedAt:Date.now()},true);}catch(e){if(e.status!==409)throw e;const existing=await store.get('cham_student_sync',canonicalKey);if(existing?.accessId!==slot.id)throw fail(409,'Hồ sơ vừa thay đổi. Hãy tải lại.');profile=existing.profile;}
   }
   await store.put('cham_student_sync',key,{profile,accessId:slot.id,managedRef:canonicalKey},true);
  }
  access={id:slot.id,classId:classroom.id,teacherId:classroom.teacherId,profile,canonicalKey,activeKey:key,updatedAt:Date.now()};
  await store.put('cham_student_access',slot.id,access);
  await store.put('cham_teacher_progress_links',hash(classroom.id+':'+canonicalKey),{classId:classroom.id,syncKey:canonicalKey,name:slot.name,studentId:profile.id,linkedAt:Date.now()});
  json(res,200,{syncCode:code,profile,studentId:slot.id});return true;
 };
}

return {rosterAccessId,rosterSlots,resolveStudentSync,createStudentAccess};
})();
const scrypt = promisify(scryptCallback);
const hash = value => createHash('sha256').update(value).digest('hex');
const emailOf = value => typeof value === 'string' ? value.trim().toLowerCase() : '';
const validEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;
const fail = (status, message, extra = {}) => Object.assign(new Error(message), { status, ...extra });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const safeUser = user => ({ id:user.id, email:user.email, name:user.name, role:user.role,
  ...(user.role === 'teacher' ? { assignedClasses:[], schoolName:user.schoolName || '', authProvider:user.authProvider || 'password' } : { permissions:['manage-content','manage-users'] }) });
export async function passwordHash(password) {
  if (typeof password !== 'string' || password.length < 12 || password.length > 128)
    throw fail(400, 'Mật khẩu cần từ 12 đến 128 ký tự.');
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + (await scrypt(password, salt, 64)).toString('hex');
}
async function matches(password, encoded) {
  if (typeof password !== 'string' || typeof encoded !== 'string') return false;
  const [salt, key] = encoded.split(':');
  if (!salt || !/^[a-f0-9]{128}$/i.test(key || '')) return false;
  const actual = await scrypt(password, salt, 64);
  const expected = Buffer.from(key, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
// IAM credentials stay on the server. No service-account key is sent to the app.
export function firestoreStore(project, database = '(default)', fetchRequest = fetch) {
  const root = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(project)}/databases/${encodeURIComponent(database)}/documents`;
  let cachedToken, expires = 0;
  let blockedUntil = 0;
  let quotaDelayMs = 0;
  function checkQuotaPause() {
    const remaining = blockedUntil - Date.now();
    if (remaining > 0) throw fail(503, 'Firestore đã chạm hạn mức. Vui lòng thử lại sau; tiến độ trên máy vẫn được giữ.', {
      storageCode: 'RESOURCE_EXHAUSTED', retryAfterSeconds: Math.ceil(remaining / 1000),
    });
  }
  async function requestRaw(route, method='GET', data, query='') {
    checkQuotaPause();
    let lastError;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        checkQuotaPause();
        if (!cachedToken || expires < Date.now()) {
          const tokenResponse = await fetchRequest(
            'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',
            { headers:{ 'Metadata-Flavor':'Google' }, signal:AbortSignal.timeout(5000) }
          );
          if (!tokenResponse.ok) {
            throw fail(503, 'Chưa kết nối được danh tính máy chủ.', {
              storageStatus: tokenResponse.status,
              storageCode: 'METADATA_TOKEN_ERROR',
            });
          }
          const token = await tokenResponse.json();
          cachedToken = token.access_token;
          expires = Date.now() + Math.max(30, Number(token.expires_in || 300) - 60) * 1000;
        }

        // Another request may have hit the limit while this one acquired a token or retried.
        checkQuotaPause();
        const response = await fetchRequest(root + '/' + route + query, {
          method,
          headers:{ Authorization:'Bearer ' + cachedToken, 'Content-Type':'application/json' },
          ...(data ? {
            body:JSON.stringify({
              fields:{
                payload:{ stringValue:JSON.stringify(data) },
                ...(Number.isFinite(data.expiresAt)
                  ? {expireAt:{timestampValue:new Date(data.expiresAt).toISOString()}}
                  : {})
              }
            })
          } : {}),
          signal:AbortSignal.timeout(10000)
        });

        if (response.status === 401 && attempt < 2) {
          cachedToken = undefined;
          expires = 0;
          await sleep(150 * (attempt + 1));
          continue;
        }

        if (response.status === 404) {
          const detail = await response.json().catch(() => ({}));
          const message = detail.error?.message || 'Not found';
          // Firestore's document paths contain "/databases/"; that path is not evidence
          // that the database itself is missing. A missing document is normal
          // before the first admin account has been created.
          const missingDocument = /^Document\s+["'`]?projects\/.*\/documents\//i.test(message) ||
            /^Document\s+(?:not found|does not exist)/i.test(message);
          const missingDatabase = !missingDocument &&
            /^(?:NOT_FOUND:\s*)?(?:The\s+)?database\b[^\n]*(?:does not exist|not found)/i.test(message);
          if (!missingDatabase && ((method === 'GET' && route.includes('/')) || method === 'DELETE')) return null;
          console.error('Firestore 404', message);
          throw fail(503, missingDatabase
            ? 'Không tìm thấy cơ sở dữ liệu Firestore đã cấu hình.'
            : 'Không thể ghi dữ liệu vào Firestore. Hãy kiểm tra cơ sở dữ liệu và quyền của Cloud Run.', {
            storageStatus: 404,
            storageCode: detail.error?.status || 'NOT_FOUND',
            storageDetail: message,
          });
        }

        if (response.status === 409 || response.status === 412)
          throw fail(409, 'Tài khoản đã tồn tại hoặc vừa được thay đổi.', {
            storageStatus: response.status,
            storageCode: response.status === 409 ? 'ALREADY_EXISTS' : 'FAILED_PRECONDITION',
          });

        if (!response.ok) {
          const detail = await response.json().catch(() => ({}));
          const message = detail.error?.message || response.statusText || 'Firestore request failed';
          const code = detail.error?.status || 'HTTP_' + response.status;
          console.error('Auth storage HTTP', response.status, code, message);
          if (code === 'RESOURCE_EXHAUSTED') {
            // Increase the pause only once per window, even if parallel requests fail.
            if (Date.now() >= blockedUntil) {
              quotaDelayMs = Math.min(300000, quotaDelayMs ? quotaDelayMs * 2 : 60000);
              blockedUntil = Date.now() + quotaDelayMs;
            }
            throw fail(503, 'Firestore đã chạm hạn mức. Vui lòng thử lại sau; tiến độ trên máy vẫn được giữ.', {
              storageStatus: response.status, storageCode: code, retryAfterSeconds: Math.ceil((blockedUntil - Date.now()) / 1000),
            });
          }

          if ([429,500,502,503,504].includes(response.status) && code !== 'RESOURCE_EXHAUSTED' && attempt < 2) {
            lastError = fail(503, 'Kho tài khoản đang bận. Vui lòng thử lại.', {
              storageStatus: response.status,
              storageCode: code,
              storageDetail: message,
            });
            await sleep(250 * (attempt + 1));
            continue;
          }

          throw fail(503, 'Chưa kết nối được kho tài khoản. Hãy kiểm tra cấu hình Firestore.', {
            storageStatus: response.status,
            storageCode: code,
            storageDetail: message,
          });
        }

        // Do not clear an active pause because an earlier, already in-flight request succeeded.
        if (Date.now() >= blockedUntil) { quotaDelayMs = 0; blockedUntil = 0; }
        if (method === 'DELETE') return null;
        return response.json();
      } catch (error) {
        if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
          lastError = fail(503, 'Kết nối Firestore bị quá thời gian.', {
            storageCode: 'TIMEOUT',
            storageDetail: error.message,
          });
          if (attempt < 2) {
            await sleep(250 * (attempt + 1));
            continue;
          }
          throw lastError;
        }
        throw error;
      }
    }
    throw lastError || fail(503, 'Chưa kết nối được kho tài khoản.');
  }
  // Share identical reads only while the underlying request is in flight.
  // No TTL cache: a later request still observes fresh storage, including revocations.
  // A mutation creates a barrier so reads starting during/after it never join older reads.
  const inFlightReads = new Map();
  let pendingWrites = 0;
  async function request(route, method='GET', data, query='') {
    checkQuotaPause();
    if (method !== 'GET') {
      pendingWrites++;
      inFlightReads.clear();
      try { return await requestRaw(route, method, data, query); }
      finally { pendingWrites--; inFlightReads.clear(); }
    }
    if (pendingWrites > 0) return requestRaw(route, method, data, query);
    const key = JSON.stringify([route, query]);
    const existing = inFlightReads.get(key);
    if (existing) return existing;
    // Avoid unbounded retention of concurrent unique requests.
    if (inFlightReads.size >= 256) return requestRaw(route, method, data, query);
    const pending = requestRaw(route, method, data, query);
    inFlightReads.set(key, pending);
    try { return await pending; }
    finally {
      // An older read must not remove a newer read created after a mutation.
      if (inFlightReads.get(key) === pending) inFlightReads.delete(key);
    }
  }
  const unpack = doc => doc ? JSON.parse(doc.fields.payload.stringValue) : null;
  return {
    async get(collection,id) { return unpack(await request(collection+'/'+id)); },
    async put(collection,id,data,create=false) {
      // Firestore createDocument is more reliable than PATCH + currentDocument.exists=false
      // for the very first document in a named database.
      if (create) {
        await request(collection,'POST',data,'?documentId='+encodeURIComponent(id));
        return;
      }
      await request(collection+'/'+id,'PATCH',data);
    },
    async remove(collection,id) { await request(collection+'/'+id,'DELETE'); },
    // Reports stop at a hard read budget; a continuation token means totals are incomplete.
    async listBounded(collection,limit) {
      if(!Number.isInteger(limit)||limit<1||limit>2000)throw fail(400,'Giới hạn báo cáo không hợp lệ.');
      const records=[]; let page='', pages=0;
      do {
        const result=await request(collection,'GET',undefined,'?pageSize='+Math.min(100,limit-records.length)+(page?'&pageToken='+encodeURIComponent(page):''));
        records.push(...(result?.documents||[]).map(unpack));
        page=result?.nextPageToken||'';
        if(++pages>Math.ceil(limit/100)+2 && page)return {records:records.slice(0,limit),complete:false};
      }while(page&&records.length<limit);
      return {records:records.slice(0,limit),complete:!page&&records.length<=limit};
    },
    async list(collection) {
      const all=[]; let page='';
      do { const result=await request(collection,'GET',undefined,'?pageSize=100'+(page ? '&pageToken='+encodeURIComponent(page) : ''));
        all.push(...(result?.documents || []).map(unpack)); page=result?.nextPageToken || ''; } while(page);
      return all;
    },
  };
}

export function firestoreStoreWithFallback(project, databases, fetchRequest = fetch) {
  const candidates=[...new Set((databases || []).filter(Boolean))];
  if (!candidates.length) throw fail(503,'Chưa cấu hình cơ sở dữ liệu Firestore.');
  const stores=candidates.map(database=>({database,store:firestoreStore(project,database,fetchRequest)}));
  let activeIndex=0;
  const retryable = error =>
    error?.status === 503 &&
    ([404,403].includes(error?.storageStatus) ||
      ['NOT_FOUND','PERMISSION_DENIED','FAILED_PRECONDITION'].includes(error?.storageCode));
  async function run(method,args) {
    let firstError;
    const order=[activeIndex,...stores.map((_,i)=>i).filter(i=>i!==activeIndex)];
    for (const i of order) {
      try {
        const value=await stores[i].store[method](...args);
        activeIndex=i;
        return value;
      } catch (error) {
        if (!firstError) firstError=error;
        if (!retryable(error)) throw error;
      }
    }
    throw firstError || fail(503,'Chưa kết nối được kho tài khoản.');
  }
  return {
    get:(...args)=>run('get',args),
    put:(...args)=>run('put',args),
    remove:(...args)=>run('remove',args),
    list:(...args)=>run('list',args),
    listBounded:(...args)=>run('listBounded',args),
    activeDatabase:()=>stores[activeIndex]?.database || candidates[0],
    candidateDatabases:()=>[...candidates],
  };
}

export function createAuth({ store, adminEmail, adminPassword, secureCookie=true, verifyGoogle=verifyGoogleCredential }) {
  const owner = emailOf(adminEmail);
  let bootstrap;
  const googleRates=new Map();
  async function ready() {
    if (!store || !validEmail(owner))
      throw fail(503,'Đăng nhập nhân sự chưa được cấu hình đầy đủ trên máy chủ.');
    if (!bootstrap) bootstrap=(async()=>{
      const id=hash(owner);
      const existing=await store.get('cham_users',id);
      if (existing) return;
      if (typeof adminPassword !== 'string' || adminPassword.length < 12 || adminPassword.length > 128)
        throw fail(503,'Chưa có tài khoản quản trị đầu tiên. Hãy cấu hình AUTH_ADMIN_PASSWORD từ 12 đến 128 ký tự rồi thử lại.');
      const user={ id,email:owner,name:'Quản trị nhà trường',role:'admin',active:true,version:1,passwordHash:await passwordHash(adminPassword) };
      try { await store.put('cham_users',id,user,true); } catch(error) { if(error.status !== 409) throw error; }
    })().catch(error=>{ bootstrap=undefined; throw error; });
    await bootstrap;
  }
  const cookie = (res,value,maxAge=28800) => res.setHeader('Set-Cookie',`cham_session=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secureCookie ? '; Secure' : ''}`);
  const rawSessionToken = req =>
    /(?:^|;\s*)cham_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1] || '';
  const sessionId = req => {
    const raw = rawSessionToken(req);
    return raw ? hash(raw) : '';
  };
  async function userFor(req) {
    const id=sessionId(req); if(!id) return null;
    await ready();
    const session=await store.get('cham_sessions',id);
    if (!session || session.expiresAt <= Date.now()) return null;
    const user=await store.get('cham_users',session.userId);
    if(!user?.active || user.version !== session.version) return null;
    return user;
  }
  async function requireAdmin(req) {
    const user=await userFor(req);
    if(!user) throw fail(401,'Vui lòng đăng nhập lại.');
    if(user.role !== 'admin') throw fail(403,'Chức năng này dành cho quản trị.');
    return user;
  }
  function sameOrigin(req) {
    // Cloud Run / AI Studio may sit behind a reverse proxy. Accept only the
    // exact public host announced by Host or X-Forwarded-Host; CORS stays off.
    const origin=String(req.headers.origin || '');
    const directHost=String(req.headers.host || '').split(',')[0].trim();
    const forwardedHost=String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
    const forwardedProto=String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
    const hosts=[directHost,forwardedHost].filter(Boolean);
    const protocols=secureCookie ? ['https'] : ['https','http'];
    if (forwardedProto && !protocols.includes(forwardedProto)) protocols.push(forwardedProto);
    const allowed=new Set(hosts.flatMap(host=>protocols.map(proto=>proto+'://'+host)));
    if(!origin || !allowed.has(origin))
      throw fail(403,'Nguồn yêu cầu không hợp lệ.');
    if(!String(req.headers['content-type'] || '').startsWith('application/json'))
      throw fail(415,'Yêu cầu phải dùng JSON.');
  }
  async function handle(req,res,pathname,body,json) {
    if(!pathname.startsWith('/api/auth/') && pathname !== '/api/admin/users' && pathname !== '/api/teacher/workspace' && pathname !== '/api/teacher/classes' && pathname !== '/api/teacher/progress' && pathname !== '/api/teacher/implementations' && pathname !== '/api/teacher/proposals') return false;
    if(!['GET','POST','PUT'].includes(req.method)) { json(res,405,{error:'Method not allowed'}); return true; }
    if(req.method !== 'GET') sameOrigin(req);

    if(pathname === '/api/auth/google/config' && req.method==='GET') {
      json(res,200,{clientId:googleClientId});return true;
    }
    if(pathname === '/api/auth/google/challenge' && req.method==='POST') {
      if(!store)throw fail(503,'Chưa cấu hình kho tài khoản.');
      const key=req.socket.remoteAddress||'unknown';const now=Date.now();
      for(const [k,v] of googleRates)if(v.until<now)googleRates.delete(k);
      const rate=googleRates.get(key)||{count:0,until:now+60000};if(rate.count>=20||googleRates.size>10000)throw fail(429,'Vui lòng chờ một phút rồi thử lại.');rate.count++;googleRates.set(key,rate);
      const {nonce,id}=newGoogleChallenge();
      await store.put('cham_google_challenges',id,{expiresAt:Date.now()+300000},true);
      cookie(res,nonce,300);json(res,200,{nonce});return true;
    }
    if(pathname === '/api/auth/google' && req.method==='POST') {
      const challenge=/(?:^|;\s*)cham_session=([a-f0-9]{48})(?:;|$)/.exec(req.headers.cookie||'')?.[1];
      if(!challenge)throw fail(401,'Hãy mở lại đăng nhập Google.');
      const data=await body(req);await ready();
      const saved=await store.get('cham_google_challenges',hash(challenge));
      if(!saved||saved.expiresAt<Date.now())throw fail(401,'Phiên đăng nhập Google đã hết hạn.');
      const identity=await verifyGoogle(data.credential,challenge);
      await store.remove('cham_google_challenges',hash(challenge));
      const email=emailOf(identity.email);if(!validEmail(email))throw fail(401,'Email Google chưa hợp lệ.');
      const id=hash(email);let user=await store.get('cham_users',id);
      // Existing privileged/password accounts cannot be claimed by self-registration.
      if(user && user.authProvider!=='google')throw fail(409,'Email này đã có tài khoản được cấp. Hãy đăng nhập bằng mật khẩu.');
      if(!user){user={id,email,name:String(identity.name||email).slice(0,100),role:'teacher',active:true,version:1,authProvider:'google',googleSubject:identity.sub};
        try{await store.put('cham_users',id,user,true);}catch(e){if(e.status!==409)throw e;user=await store.get('cham_users',id);}}
      if(!user?.active||user.role!=='teacher'||user.authProvider!=='google'||user.googleSubject!==identity.sub)throw fail(403,'Tài khoản không được phép truy cập.');
      const token=randomBytes(32).toString('hex');await store.put('cham_sessions',hash(token),{userId:id,version:user.version,expiresAt:Date.now()+28800000});
      cookie(res,token);json(res,200,{user:safeUser(user)});return true;
    }
    if(pathname === '/api/teacher/workspace') {
      const user=await userFor(req);if(!user)throw fail(401,'Vui lòng đăng nhập.');
      if(!['teacher','admin'].includes(user.role))throw fail(403,'Không có quyền.');
      if(req.method==='GET'){json(res,200,{workspace:await store.get('cham_teacher_workspaces',user.id)});return true;}
      if(req.method!=='PUT')throw fail(405,'Phương thức không hỗ trợ.');
      const data=await body(req);
      const text=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
      if(!text(data.school,200)||!text(data.book,200)||!/^20\d{2}-20\d{2}$/.test(data.year)||Number(data.year.slice(5))!==Number(data.year.slice(0,4))+1||!Number.isInteger(data.grade)||data.grade<1||data.grade>5)throw fail(400,'Kiểm tra trường, bộ sách, khối và năm học.');
      if(!Array.isArray(data.records)||data.records.length>100||data.records.some(r=>r.grade!==data.grade))throw fail(400,'Tối đa 100 bài cùng khối.');
      const records=cleanGddpCatalog({year:'2026-2027',records:data.records}).records;
      const workspace={school:data.school.trim(),book:data.book.trim(),year:data.year,grade:data.grade,records,updatedAt:new Date().toISOString()};
      if(Buffer.byteLength(JSON.stringify(workspace))>250000)throw fail(400,'Kế hoạch quá lớn; hãy giảm số bài.');
      const existing=await store.get('cham_teacher_workspaces',user.id);
      if(JSON.stringify({...existing,updatedAt:''})!==JSON.stringify({...workspace,updatedAt:''}))await store.put('cham_teacher_workspaces',user.id,workspace);
      if(user.schoolName!==workspace.school)await store.put('cham_users',user.id,{...user,schoolName:workspace.school});
      json(res,200,{workspace});return true;
    }
    if(pathname === '/api/auth/login' && req.method === 'POST') {
      const data=await body(req), email=emailOf(data.email);
      try {
        if(!validEmail(email) || typeof data.password !== 'string' || data.password.length > 128)
          throw fail(401,'Email hoặc mật khẩu chưa đúng.');
        await ready();

        const id=hash(email); let rate=await store.get('cham_auth_limits',id);
        if(rate?.until > Date.now()) throw fail(429,'Bạn đã thử nhiều lần. Vui lòng chờ 1 phút.');

        try { await store.put('cham_auth_locks',id,{until:Date.now()+30000},true); }
        catch(error) {
          if(error.status !== 409) throw error;
          const lock=await store.get('cham_auth_locks',id);
          if(lock?.until > Date.now()) throw fail(429,'Vui lòng chờ rồi thử lại.');
          await store.remove('cham_auth_locks',id);
          throw fail(429,'Vui lòng thử lại.');
        }

        try {
          let user=await store.get('cham_users',id);
          if(!user?.active || !(await matches(data.password,user.passwordHash))) {
            const count=(rate?.updatedAt > Date.now()-600000 ? rate.count : 0)+1;
            await store.put('cham_auth_limits',id,{count,updatedAt:Date.now(),until:count>=5 ? Date.now()+60000 : 0});
            throw fail(401,'Email hoặc mật khẩu chưa đúng.');
          }
          if (rate) await store.remove('cham_auth_limits',id);
          const token=randomBytes(32).toString('hex');
          await store.put('cham_sessions',hash(token),{userId:id,version:user.version,expiresAt:Date.now()+28800000});
          cookie(res,token);
          json(res,200,{user:safeUser(user)});
          return true;
        } finally {
          try { await store.remove('cham_auth_locks',id); }
          catch (cleanupError) { console.error('Auth lock cleanup failed', cleanupError.message); }
        }
      } catch (error) {
        throw error;
      }
    }
    if(pathname === '/api/auth/session' && req.method === 'GET') {
      const user=await userFor(req); json(res,200,{user:user ? safeUser(user) : null}); return true;
    }
    if(pathname === '/api/auth/logout' && req.method === 'POST') {
      const id=sessionId(req); if(id) { await ready(); await store.remove('cham_sessions',id); }
      cookie(res,'',0); json(res,200,{ok:true}); return true;
    }
    // Protected handlers below call userFor/requireAdmin before touching storage.
    // Do not bootstrap Firestore for unauthenticated probes or unknown routes.
    if(pathname === '/api/auth/password' && req.method === 'POST') {
      const user=await userFor(req); if(!user) throw fail(401,'Vui lòng đăng nhập lại.');
      const data=await body(req);
      if(typeof data.currentPassword !== 'string' || data.currentPassword.length>128 || !(await matches(data.currentPassword,user.passwordHash))) throw fail(401,'Mật khẩu hiện tại chưa đúng.');
      await store.put('cham_users',user.id,{...user,passwordHash:await passwordHash(data.password),version:user.version+1});
      cookie(res,'',0); json(res,200,{ok:true}); return true;
    }
    if(pathname === '/api/teacher/implementations' || pathname === '/api/teacher/proposals') {
      const staff=await userFor(req);
      if(!staff)throw fail(401,'Vui lòng đăng nhập lại.');
      if(!['teacher','admin'].includes(staff.role))throw fail(403,'Không có quyền truy cập.');
      const isImplementation=pathname.endsWith('/implementations');
      const collection=isImplementation?'cham_implementations':'cham_learning_proposals';
      if(req.method==='GET') {
        const records=(await store.list(collection)).filter(r=>staff.role==='admin'||r.teacherId===staff.id)
          .sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
        json(res,200,{records});return true;
      }
      if(req.method!=='POST' && !(req.method==='PUT'&&!isImplementation))throw fail(405,'Phương thức không hỗ trợ.');
      const data=await body(req);
      if(!isImplementation && req.method==='PUT') {
        await requireAdmin(req);
        if(typeof data.id!=='string'||!/^(?:[a-f0-9]{32}|[a-f0-9]{64})$/.test(data.id)||!['accepted','rejected'].includes(data.status))throw fail(400,'Quyết định không hợp lệ.');
        const old=await store.get(collection,data.id);if(!old)throw fail(404,'Không tìm thấy đề xuất.');
        await store.put(collection,data.id,{...old,status:data.status,reviewedAt:new Date().toISOString()});json(res,200,{ok:true});return true;
      }
      const text=(value,max,required=true)=>typeof value==='string'&&value.trim().length<=max&&(!required||value.trim().length>0);
      if(!text(data.stationId,100)||!/^[a-zA-Z0-9_-]+$/.test(data.stationId)||!text(data.stationName,200))
        throw fail(400,'Thông tin bài học chưa hợp lệ.');
      const id=randomBytes(16).toString('hex');
      let record={id,teacherId:staff.id,teacherName:staff.name,stationId:data.stationId,stationName:data.stationName.trim(),createdAt:new Date().toISOString()};
      if(isImplementation){
        if(typeof data.classId!=='string'||!/^[a-f0-9]{64}$/.test(data.classId))throw fail(400,'Vui lòng chọn lớp đã tạo.');
        const classroom=await store.get('cham_classes',data.classId);
        if(!classroom)throw fail(404,'Không tìm thấy lớp.');
        if(staff.role!=='admin'&&classroom.teacherId!==staff.id)throw fail(403,'Chỉ được ghi nhận lớp mình phụ trách.');
        const methods=['Dạy trực tiếp trên lớp','Tích hợp vào môn học','Hoạt động trải nghiệm','Giao học sinh tự học'];
        const date=typeof data.implementationDate==='string'?new Date(data.implementationDate+'T00:00:00Z'):null;
        if(data.grade!==classroom.grade||!date||!/^\d{4}-\d{2}-\d{2}$/.test(data.implementationDate)||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==data.implementationDate||!methods.includes(data.method)||!text(data.session,200)||!text(data.note??'',3000,false))
          throw fail(400,'Kiểm tra khối, ngày dạy, buổi/tiết và ghi chú.');
        record={...record,classId:classroom.id,className:classroom.name,grade:classroom.grade,academicYear:classroom.academicYear,implementationDate:data.implementationDate,session:data.session.trim(),method:data.method,note:(data.note||'').trim()};
      }else{
        if(!Number.isInteger(data.grade)||data.grade<1||data.grade>5||!text(data.text,3000))throw fail(400,'Đề xuất cần nội dung từ 1 đến 3000 ký tự và khối hợp lệ.');
        record={...record,grade:data.grade,text:data.text.trim(),status:'pending'};
        if(data.stationId==='teacher-plan'){const workspace=await store.get('cham_teacher_workspaces',staff.id);if(!workspace?.records?.length)throw fail(400,'Lưu kế hoạch trước khi đề xuất.');record={...record,workspace};}
      }
      await store.put(collection,id,record,true);
      json(res,200,{record});return true;
    }
    if(pathname === '/api/teacher/progress') {
      const staff=await userFor(req);
      if(!staff) throw fail(401,'Vui lòng đăng nhập lại.');
      if(!['teacher','admin'].includes(staff.role)) throw fail(403,'Không có quyền xem kết quả học sinh.');
      const url=new URL(req.url,'http://localhost');
      const classId=req.method==='GET'?url.searchParams.get('classId'):undefined;
      const data=req.method==='POST'?(sameOrigin(req),await body(req)):null;
      const id=classId || data?.classId;
      if(typeof id!=='string' || !/^[a-f0-9]{64}$/.test(id)) throw fail(400,'Vui lòng chọn lớp hợp lệ.');
      const classroom=await store.get('cham_classes',id);
      if(!classroom) throw fail(404,'Không tìm thấy lớp.');
      if(staff.role!=='admin' && classroom.teacherId!==staff.id) throw fail(403,'Bạn chỉ được xem lớp mình phụ trách.');
      const norm=s=>String(s||'').trim().replace(/\s+/g,' ').normalize('NFC').toLocaleLowerCase('vi');
      if(req.method==='POST') {
        const code=String(data.syncCode||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
        if(!/^[A-Z0-9]{12}$/.test(code)) throw fail(400,'Mã đồng bộ chưa hợp lệ.');
        const resolved=await resolveStudentSync(store,hash(code));
        const key=resolved?.key,saved=resolved?.saved;
        if(saved?.accessId){const access=await store.get('cham_student_access',saved.accessId);if(access?.classId!==id)throw fail(403,'Mã này thuộc lớp khác.');}
        if(!saved?.profile) throw fail(404,'Không tìm thấy mã học sinh.');
        const student=saved.profile;
        if(student.grade!==classroom.grade || norm(student.className)!==norm(classroom.name) ||
          !classroom.students.some(name=>norm(name)===norm(student.name)))
          throw fail(400,'Tên, khối và lớp của mã học sinh chưa khớp danh sách đã duyệt.');
        await store.put('cham_teacher_progress_links',hash(id+':'+key),
          {classId:id,syncKey:key,name:student.name,linkedAt:Date.now()});
        json(res,200,{ok:true,name:student.name});return true;
      }
      if(req.method!=='GET') throw fail(405,'Phương thức không hỗ trợ.');
      const links=(await store.list('cham_teacher_progress_links')).filter(link=>link.classId===id);
      const results=[];
      for(const link of links.slice(0,100)){
        if(!classroom.students.some(n=>norm(n)===norm(link.name))) continue;
        const saved=await store.get('cham_student_sync',link.syncKey);
        if(!saved?.profile || saved.profile.grade!==classroom.grade ||
          norm(saved.profile.className)!==norm(classroom.name) || norm(saved.profile.name)!==norm(link.name)) continue;
        const stations=Object.entries(saved.progress||{}).slice(0,30).map(([stationId,p])=>({
          stationId,completed:!!p.stationCompleted,stamp:!!p.stampReceived,
          completedStages:[p.stage1Completed,p.stage2Completed,p.stage3Completed,p.stage4Completed].filter(Boolean).length,
          lastVisitedAt:typeof p.lastVisitedAt==='string'?p.lastVisitedAt:null
        }));
        results.push({name:classroom.students.find(n=>norm(n)===norm(link.name)),stations,completedStations:stations.filter(x=>x.completed).length,
          totalStamps:stations.filter(x=>x.stamp).length});
      }
      json(res,200,{className:classroom.name,academicYear:classroom.academicYear,
        rosterCount:classroom.students.length,linkedCount:results.length,students:results});
      return true;
    }
    if(pathname === '/api/teacher/classes') {
      const staff=await userFor(req);
      if(!staff) throw fail(401,'Vui lòng đăng nhập lại.');
      if(staff.role !== 'teacher' && staff.role !== 'admin') throw fail(403,'Không có quyền quản lý lớp.');
      if(req.method === 'GET') {
        const classes=(await store.list('cham_classes')).filter(c=>staff.role === 'admin' || c.teacherId === staff.id);
        json(res,200,{classes}); return true;
      }
      const data=await body(req);
      if(!Number.isInteger(data.grade) || data.grade<1 || data.grade>5 ||
         typeof data.name !== 'string' || !new RegExp(`^${data.grade}/[1-9][0-9]{0,2}$`).test(data.name) ||
         typeof data.academicYear !== 'string' || !/^20[0-9]{2}-20[0-9]{2}$/.test(data.academicYear))
        throw fail(400,'Nhập đúng khối, tên lớp (ví dụ 2/24) và năm học (2026-2027).');
      const [startYear,endYear]=data.academicYear.split('-').map(Number);
      if(endYear !== startYear+1) throw fail(400,'Năm học phải gồm hai năm liên tiếp.');
      if(!Array.isArray(data.students) || data.students.length>100 || data.students.some(n=>typeof n !== 'string' || !n.trim() || n.length>100))
        throw fail(400,'Danh sách tối đa 100 học sinh; mỗi họ tên từ 1 đến 100 ký tự.');
      const id=hash((staff.authProvider==='google'?staff.id+':':'')+data.academicYear+':'+data.name);
      const existing=await store.get('cham_classes',id);
      if(existing && existing.teacherId !== staff.id && staff.role !== 'admin') throw fail(403,'Lớp này thuộc giáo viên khác.');
      if(req.method === 'POST' && existing) throw fail(409,'Lớp đã tồn tại. Chọn lớp để cập nhật danh sách.');
      if(req.method === 'PUT' && !existing) throw fail(404,'Không tìm thấy lớp.');
      const names=data.students.map(n=>n.trim());
      if(existing){
        const nextIds=new Set(rosterSlots({...existing,students:names}).map(s=>s.id));
        for(const slot of rosterSlots(existing)){
          if(!nextIds.has(slot.id)&&(await store.get('cham_student_access',slot.id))?.activeKey)
            throw fail(409,'Không xóa hoặc đổi tên em đã có mã bằng danh sách này. Giữ nguyên hồ sơ để bảo toàn tiến độ.');
        }
      }
      const classroom={id,name:data.name,grade:data.grade,academicYear:data.academicYear,
        teacherId:existing?.teacherId || staff.id,teacherName:existing?.teacherName || staff.name,
        students:names,totalStudents:names.length,updatedAt:Date.now()};
      await store.put('cham_classes',id,classroom,req.method === 'POST');
      json(res,200,{classroom}); return true;
    }
    if(pathname === '/api/admin/users') {
      await requireAdmin(req);
      if(req.method === 'GET') { json(res,200,{users:(await store.list('cham_users')).map(user=>({...safeUser(user),active:user.active}))}); return true; }
      const data=await body(req), email=emailOf(data.email), id=hash(email);
      if(!validEmail(email)) throw fail(400,'Email chưa hợp lệ.');
      if(req.method === 'POST') {
        if(typeof data.name !== 'string' || !data.name.trim() || data.name.length>100) throw fail(400,'Vui lòng nhập tên giáo viên.');
        await store.put('cham_users',id,{id,email,name:data.name.trim(),role:'teacher',active:true,version:1,passwordHash:await passwordHash(data.password)},true);
      } else {
        const user=await store.get('cham_users',id); if(!user || user.role !== 'teacher') throw fail(400,'Chỉ có thể chỉnh tài khoản giáo viên.');
        if(typeof data.active !== 'boolean') throw fail(400,'Trạng thái chưa hợp lệ.');
        await store.put('cham_users',id,{...user,active:data.active,version:user.version+1,...(data.password ? {passwordHash:await passwordHash(data.password)} : {})});
      }
      json(res,200,{ok:true}); return true;
    }
    json(res,404,{error:'Not found'}); return true;
  }
  async function requireTeacher(req) {
    const user=await userFor(req);
    if(!user) throw fail(401,'Vui lòng đăng nhập tài khoản giáo viên.');
    if(user.role!=='teacher' && user.role!=='admin') throw fail(403,'Chức năng chỉ dành cho giáo viên và quản trị viên.');
    return user;
  }
  return { handle, requireAdmin, requireTeacher, sameOrigin, userFor };
}


