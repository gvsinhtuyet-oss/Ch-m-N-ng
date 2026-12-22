import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';

const productionRoot=process.env.CHAM_TEST_PRODUCTION_DIR;
for (const runtime of (productionRoot?['production']:['production','vite'])) test(runtime+' HTTP server: Admin, Teacher, GDĐP, one learner sync and class report', {timeout:40000},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'cham-api-test-'));
 const preload=join(dir,'mock-firestore.mjs');
 const journal=join(dir,'synthetic-requests.log');
 await writeFile(journal,'');
 // Fail closed: only the synthetic metadata/Firestore endpoints and local loopback
 // can be fetched by the test server. No real credentials or Internet I/O.
 await writeFile(preload,`import {appendFileSync} from 'node:fs';
 const nativeFetch=globalThis.fetch;const docs=new Map();
 const journal=${JSON.stringify(journal)};
 globalThis.fetch=async(input,options={})=>{
 const u=new URL(String(input));
 const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
 if(u.hostname==='metadata.google.internal')return response({access_token:'synthetic-token',expires_in:3600});
 if(u.hostname!=='firestore.googleapis.com'){
  if(u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname))return nativeFetch(input,options);
  throw new Error('External network prohibited by synthetic API test');
 }
 const prefix='/v1/projects/test-project/databases/test-db/documents/';
 if(u.protocol!=='https:'||!u.pathname.startsWith(prefix))throw new Error('Attempted non-test project/database');
 const key=u.pathname.slice(prefix.length),method=options.method||'GET';
 appendFileSync(journal,method+' '+key+String.fromCharCode(10));
 if(method==='GET'){
  // Firestore alternates collection/document path segments, including subcollections.
  if(key.split('/').length%2===0)return docs.has(key)?response(docs.get(key)):response({error:{message:'Document not found'}},404);
  const children=[...docs].filter(([k])=>k.startsWith(key+'/')&&!k.slice(key.length+1).includes('/')).sort(([a],[b])=>a.localeCompare(b));
  const start=Number(u.searchParams.get('pageToken')||0),end=start+Number(u.searchParams.get('pageSize')||100);
  return response({documents:children.slice(start,end).map(([,v])=>v),...(end<children.length?{nextPageToken:String(end)}:{})});
 }
 if(method==='DELETE'){docs.delete(key);return response({});}
 if(!['POST','PATCH'].includes(method))throw new Error('Unexpected synthetic method '+method);
 const id=method==='POST'?key+'/'+u.searchParams.get('documentId'):key;
 if(method==='POST'&&docs.has(id))return response({error:{message:'Already exists'}},409);
 const data=JSON.parse(options.body),payload=JSON.parse(data.fields.payload.stringValue);
 if(payload.stationId==='simulate-storage-failure')return response({error:{message:'Permission denied',status:'PERMISSION_DENIED'}},403);
 if(payload.stationId==='simulate-quota-exhaustion')return response({error:{message:'Synthetic quota exhausted',status:'RESOURCE_EXHAUSTED'}},429);
 docs.set(id,data);return response(data);};`);
 const child=spawn(process.execPath,['--import',preload,...(runtime==='vite'?['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','3198','--strictPort']:['content-server.mjs'])],{cwd:productionRoot||new URL('.',import.meta.url),env:{...process.env,NO_COLOR:'1',FORCE_COLOR:'0',PORT:'0',CHAM_ENV:'test',AUTH_FIRESTORE_PROJECT:'test-project',AUTH_FIRESTORE_DATABASE:'test-db',AUTH_ADMIN_EMAIL:'owner@example.com',AUTH_ADMIN_PASSWORD:'Synthetic-owner-password-42',AUTH_LOCAL_HTTP:'true',K_SERVICE:'',CONTENT_DATA_DIR:join(dir,'data')},stdio:['ignore','pipe','pipe']});
 let logs='';child.stderr.on('data',x=>{logs+=x;});
 try{
 const port=await new Promise((resolve,reject)=>{let output='';const timer=setTimeout(()=>reject(new Error('Server startup timeout '+logs)),15000);
 child.stdout.on('data',x=>{output+=x.toString().replace(/\x1b\[[0-9;]*m/g,'');const match=output.match(runtime==='vite'?/127\.0\.0\.1:(\d+)/:/started port=(\d+)/);if(match){clearTimeout(timer);resolve(match[1]);}});
 child.once('exit',code=>{clearTimeout(timer);reject(new Error('Server exited '+code+' '+logs));});child.once('error',reject);});
 const base='http://127.0.0.1:'+port;
 const call=async(path,method='GET',data,cookie='')=>{const r=await fetch(base+path,{method,headers:{Origin:base,...(data?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{})},...(data?{body:JSON.stringify(data)}:{})});return {status:r.status,data:await r.json(),retryAfter:r.headers.get('retry-after'),cookie:r.headers.get('set-cookie')?.split(';')[0]};};
 const requests=async()=>String(await readFile(journal,'utf8')).trim().split('\n').filter(Boolean);
 const readinessCalls=await Promise.all(Array.from({length:12},()=>call('/api/release/readiness')));
 assert.ok(readinessCalls.every(r=>r.status===200&&r.data.storage==='connected'&&r.data.writeTest==='not-run'));
 assert.deepEqual(await requests(),['GET cham_users/health-check']);
 const readOnlyHealth=await call('/api/health');
 assert.equal(readOnlyHealth.data.auth.ready,true);
 assert.equal(readOnlyHealth.data.firestoreWrite,'not-tested');
 assert.equal((await call('/api/health?writeProbe=1')).status,401);
 const admin=await call('/api/auth/login','POST',{email:'owner@example.com',password:'Synthetic-owner-password-42'});assert.equal(admin.status,200);
 const explicitProbe=await call('/api/health?writeProbe=1','GET',undefined,admin.cookie);
 assert.equal(explicitProbe.status,200);
 assert.equal(explicitProbe.data.firestoreWrite,'connected');
 assert.equal((await call('/api/admin/users','POST',{email:'teacher@example.com',name:'GV thử nghiệm',password:'Synthetic-teacher-password-42'},admin.cookie)).status,200);
 const teacher=await call('/api/auth/login','POST',{email:'teacher@example.com',password:'Synthetic-teacher-password-42'});assert.equal(teacher.data.user.role,'teacher');
 assert.equal((await call('/api/admin/gddp/catalog','GET',undefined,teacher.cookie)).status,403);
 const checkedRow={id:'gddp-2026-2-01',grade:2,subject:'Tiếng Việt',week:'1',lesson:'Bài 23: Bóp nát quả cam',integrationType:'Bộ phận',activity:'Khởi động',content:'Nội dung kiểm thử'};
 const otherBookRow={...checkedRow,id:'gddp-2026-2-05',subject:'HĐTN',lesson:'Chủ đề 4: Truyền thống quê em'};
 const catalog={year:'2026-2027',records:[checkedRow,otherBookRow]};
 assert.equal((await call('/api/admin/gddp/catalog','PUT',catalog,admin.cookie)).status,200);
 assert.equal((await call('/api/admin/gddp/catalog','GET',undefined,admin.cookie)).data.catalog.records[0].content,'Nội dung kiểm thử');
 assert.equal((await call('/api/admin/gddp/publish','POST',{},teacher.cookie)).status,403);
 assert.equal((await call('/api/admin/gddp/publish','POST',{},admin.cookie)).status,200);
 const publicCatalog=await call('/api/gddp/catalog','GET',undefined,teacher.cookie);
 assert.equal(publicCatalog.data.records[0].content,'Nội dung kiểm thử');
 assert.deepEqual(publicCatalog.data.records.map(row=>row.id),['gddp-2026-2-01','gddp-2026-2-09']);
 assert.equal((await call('/api/admin/gddp/catalog','GET',undefined,admin.cookie)).data.catalog.records[1].id,otherBookRow.id);
 const roster={name:'2/24',grade:2,academicYear:'2026-2027',students:['Học sinh giả lập']};
 const classroom=await call('/api/teacher/classes','POST',roster,teacher.cookie);assert.equal(classroom.status,200);const id=classroom.data.classroom.id;
 const registered=await call('/api/student/sync/register','POST',{profile:{id:'synthetic-student',name:'Học sinh giả lập',grade:2,className:'2/24'}});assert.equal(registered.status,200);const syncCode=registered.data.syncCode;
 const progress={'hoi-an':{stage1Completed:true,stage2Completed:true,stage3Completed:true,stage4Completed:true,journeyMapReceived:true,keyFragmentReceived:true,stampReceived:true,stationCompleted:true,lastVisitedAt:'2026-10-09T08:00:00.000Z'}};
 const firstSync=await call('/api/student/sync/progress','PUT',{syncCode,progress});
 assert.equal(firstSync.status,200);
 const duplicate=await call('/api/student/sync/progress','PUT',{syncCode,progress});
 assert.equal(duplicate.data.unchanged,true);
 const withoutVisit=structuredClone(progress);delete withoutVisit['hoi-an'].lastVisitedAt;
 assert.equal((await call('/api/student/sync/progress','PUT',{syncCode,progress:withoutVisit})).data.unchanged,true);
 const reordered={'hoi-an':Object.fromEntries(Object.entries(progress['hoi-an']).reverse())};
 assert.equal((await call('/api/student/sync/progress','PUT',{syncCode,progress:reordered})).data.unchanged,true);
 const advanced=structuredClone(progress);advanced['hoi-an'].lastVisitedAt='2026-10-09T09:00:00.000Z';
 assert.equal((await call('/api/student/sync/progress','PUT',{syncCode,progress:advanced})).data.unchanged,undefined);
 assert.equal((await call('/api/student/sync/restore','POST',{syncCode})).data.progress['hoi-an'].lastVisitedAt,'2026-10-09T09:00:00.000Z');
 assert.equal((await call('/api/student/sync/restore','POST',{syncCode})).data.progress['hoi-an'].stationCompleted,true);
 assert.equal((await call('/api/teacher/progress','POST',{classId:id,syncCode},teacher.cookie)).status,200);
 const report=await call('/api/teacher/progress?classId='+id,'GET',undefined,teacher.cookie);assert.equal(report.data.linkedCount,1);assert.equal(report.data.students[0].completedStations,1);
 assert.equal((await call('/api/teacher/classes','PUT',{...roster,students:[...roster.students,'Bạn giả lập thứ hai']},teacher.cookie)).status,200);
 assert.equal((await call('/api/teacher/classes','GET',undefined,teacher.cookie)).data.classes[0].totalStudents,2);

 // Teacher-issued access: legacy adoption, unique identities for duplicate names,
 // automatic class reporting, rotation without lost progress and revoked writes.
 const accessPath='/api/teacher/student-access';
 assert.equal((await call(accessPath+'?classId='+id)).status,401);
 let rosterAccess=await call(accessPath+'?classId='+id,'GET',undefined,teacher.cookie);
 assert.equal(rosterAccess.data.students.length,2);
 const firstSlot=rosterAccess.data.students[0].id,secondSlot=rosterAccess.data.students[1].id;
 const adopted=await call(accessPath,'POST',{classId:id,studentId:firstSlot,action:'adopt',syncCode},teacher.cookie);
 assert.equal(adopted.status,200);assert.equal(adopted.data.profile.id,'synthetic-student');
 assert.equal((await call('/api/student/sync/restore','POST',{syncCode})).data.progress['hoi-an'].stationCompleted,true);
 const issued=await call(accessPath,'POST',{classId:id,studentId:secondSlot,action:'issue'},teacher.cookie);
 assert.equal(issued.status,200);const newCode=issued.data.syncCode,newStudentId=issued.data.profile.id;
 assert.equal((await call(accessPath,'POST',{classId:id,studentId:secondSlot,action:'issue'},teacher.cookie)).status,409);
 assert.equal((await call('/api/student/sync/progress','PUT',{syncCode:newCode,progress})).status,200);
 const rotated=await call(accessPath,'POST',{classId:id,studentId:secondSlot,action:'rotate'},teacher.cookie);
 assert.equal(rotated.status,200);assert.equal(rotated.data.profile.id,newStudentId);
 assert.equal((await call('/api/student/sync/restore','POST',{syncCode:newCode})).status,404);
 assert.equal((await call('/api/student/sync/progress','PUT',{syncCode:newCode,progress})).status,404);
 const restoredManaged=await call('/api/student/sync/restore','POST',{syncCode:rotated.data.syncCode});
 assert.equal(restoredManaged.data.profile.id,newStudentId);assert.equal(restoredManaged.data.progress['hoi-an'].stationCompleted,true);
 const managedReport=await call('/api/teacher/progress?classId='+id,'GET',undefined,teacher.cookie);
 assert.equal(managedReport.data.linkedCount,2);assert.equal(managedReport.data.students[1].completedStations,1);
 assert.equal((await call('/api/teacher/classes','PUT',{...roster,students:['Học sinh giả lập']},teacher.cookie)).status,409);
 assert.equal((await call('/api/teacher/classes','PUT',{...roster,students:['Bạn giả lập thứ hai','Học sinh giả lập']},teacher.cookie)).status,200);
 rosterAccess=await call(accessPath+'?classId='+id,'GET',undefined,teacher.cookie);
 assert.equal(rosterAccess.data.students[0].id,secondSlot);assert.equal(rosterAccess.data.students[0].issued,true);
 assert.ok(!JSON.stringify(rosterAccess.data).includes(rotated.data.syncCode));
 // Server-side teaching logs and proposals, including author and class isolation.
 const implementation={classId:id,grade:2,stationId:'hoi-an',stationName:'Hội An',implementationDate:'2026-10-09',session:'Tiết 1',method:'Dạy trực tiếp trên lớp',note:'Lớp học thử',teacherId:'spoofed-id',teacherName:'Giả mạo'};
 assert.equal((await call('/api/teacher/implementations','POST',implementation)).status,401);
 assert.equal((await call('/api/teacher/implementations','POST',{...implementation,implementationDate:'2026-02-30'},teacher.cookie)).status,400);
 assert.equal((await call('/api/teacher/implementations','POST',{...implementation,grade:3},teacher.cookie)).status,400);
 const recorded=await call('/api/teacher/implementations','POST',implementation,teacher.cookie);assert.equal(recorded.status,200);
 assert.equal(recorded.data.record.teacherId,teacher.data.user.id);assert.equal(recorded.data.record.className,'2/24');
 assert.equal((await call('/api/teacher/implementations','GET',undefined,admin.cookie)).data.records.length,1);
 const proposal={stationId:'hoi-an',stationName:'Hội An',grade:2,text:'Đề nghị bổ sung hình ảnh',teacherId:'spoofed-id'};
 assert.equal((await call('/api/teacher/proposals','POST',{...proposal,text:' '},teacher.cookie)).status,400);
 assert.equal((await call('/api/teacher/proposals','POST',proposal,teacher.cookie)).status,200);
 assert.equal((await call('/api/teacher/proposals','POST',{...proposal,stationId:'simulate-storage-failure'},teacher.cookie)).status,503);
 const received=await call('/api/teacher/proposals','GET',undefined,admin.cookie);
 assert.equal(received.data.records[0].text,proposal.text);assert.equal(received.data.records[0].teacherId,teacher.data.user.id);
 assert.equal((await call('/api/admin/users','POST',{email:'second@example.com',name:'GV thứ hai',password:'Synthetic-second-password-42'},admin.cookie)).status,200);
 const second=await call('/api/auth/login','POST',{email:'second@example.com',password:'Synthetic-second-password-42'});
 assert.equal((await call('/api/teacher/implementations','POST',implementation,second.cookie)).status,403);
 assert.equal((await call(accessPath+'?classId='+id,'GET',undefined,second.cookie)).status,403);
 assert.equal((await call(accessPath,'POST',{classId:id,studentId:secondSlot,action:'rotate'},second.cookie)).status,403);
 assert.equal((await call('/api/admin/users','GET',undefined,teacher.cookie)).status,403);

 assert.equal((await call('/api/teacher/implementations','GET',undefined,second.cookie)).data.records.length,0);
 assert.equal((await call('/api/teacher/proposals','GET',undefined,second.cookie)).data.records.length,0);
 assert.equal((await call('/api/auth/logout','POST',{},teacher.cookie)).status,200);
 assert.equal((await call('/api/teacher/classes','GET',undefined,teacher.cookie)).status,401);
 const again=await call('/api/auth/login','POST',{email:'teacher@example.com',password:'Synthetic-teacher-password-42'});
 assert.equal((await call('/api/teacher/implementations','GET',undefined,again.cookie)).data.records.length,1);
 assert.equal((await call('/api/teacher/proposals','GET',undefined,again.cookie)).data.records.length,1);
 // Integrated class task lifecycle, through real HTTP routes and nested Firestore collections.
 const taskPath='/api/teacher/learning-tasks',studentTaskPath='/api/student/learning-tasks';
 const taskInput={classId:id,stationId:'g2-station-4',title:'Nhiệm vụ thử nghiệm',instructions:'Khám phá và kể lại điều em nhớ.',dueDate:'2027-01-08',requestId:'c'.repeat(36)};
 assert.equal((await call(taskPath+'?classId='+id)).status,401);
 assert.equal((await call(taskPath,'POST',taskInput,second.cookie)).status,403);
 const task=await call(taskPath,'POST',taskInput,again.cookie);assert.equal(task.status,201);
 assert.equal((await call(taskPath,'POST',taskInput,again.cookie)).status,200);
 assert.equal((await call(taskPath+'?classId='+id,'GET',undefined,again.cookie)).data.tasks.length,1);
 assert.equal((await call(studentTaskPath,'POST',{syncCode:newCode})).status,404);
 const studentTasks=await call(studentTaskPath,'POST',{syncCode:rotated.data.syncCode,classId:'f'.repeat(64)});
 assert.equal(studentTasks.status,200);assert.equal(studentTasks.data.tasks[0].id,task.data.task.id);
 assert.equal(studentTasks.data.tasks[0].title,taskInput.title);
 assert.equal(studentTasks.data.tasks[0].requestId,undefined);
 const canonicalProgress={'g2-station-4':structuredClone(progress['hoi-an'])};
 assert.equal((await call('/api/student/sync/progress','PUT',{syncCode:rotated.data.syncCode,progress:canonicalProgress})).status,200);
 assert.equal((await call('/api/student/sync/restore','POST',{syncCode:rotated.data.syncCode})).data.progress['g2-station-4'].stationCompleted,true);
 assert.equal((await call('/api/teacher/implementations','POST',{...implementation,stationId:'g2-station-4'},again.cookie)).status,200);
 const classReportPath='/api/admin/school-class-report?year=2026-2027&classId='+id;
 assert.equal((await call(classReportPath,'GET',undefined,again.cookie)).status,403);
 const reportReadStart=(await requests()).length;
 const classSummary=await call(classReportPath,'GET',undefined,admin.cookie);
 assert.equal(classSummary.status,200);assert.equal(classSummary.data.roster,2);
 assert.equal(classSummary.data.linked,2);
 assert.deepEqual(classSummary.data.stations.find(s=>s.stationId==='g2-station-4'),{stationId:'g2-station-4',started:1,completed:1,openTasks:1,closedTasks:0});
 const school=await call('/api/admin/school-report?year=2026-2027','GET',undefined,admin.cookie);
 assert.equal(school.status,200);assert.equal(school.data.classes[0].roster,2);
 assert.ok(school.data.logs.some(l=>l.stationId==='g2-station-4'));
 for(const r of [classSummary.data,school.data])for(const privateValue of ['Học sinh giả lập','Bạn giả lập thứ hai','teacher@example.com',rotated.data.syncCode,'passwordHash'])assert.ok(!JSON.stringify(r).includes(privateValue),'Report leaks synthetic private data');
 assert.ok((await requests()).slice(reportReadStart).every(line=>line.startsWith('GET ')));
 assert.equal((await call(taskPath,'PUT',{classId:id,id:task.data.task.id,action:'close'},again.cookie)).status,200);
 assert.deepEqual((await call(studentTaskPath,'POST',{syncCode:rotated.data.syncCode})).data.tasks,[]);
 const closedReport=await call(classReportPath,'GET',undefined,admin.cookie);
 assert.equal(closedReport.data.stations.find(s=>s.stationId==='g2-station-4').closedTasks,1);
 assert.equal(closedReport.data.stations.find(s=>s.stationId==='g2-station-4').completed,1);

 // Published content burst is coalesced and successful admin publication invalidates it.
 const initialContentCount=(await requests()).filter(line=>line==='GET cham_content').length;
 const burst=await Promise.all(Array.from({length:40},()=>call('/api/content')));
 assert.ok(burst.every(r=>r.status===200&&r.data.schemaVersion===1));
 assert.equal((await requests()).filter(line=>line==='GET cham_content').length-initialContentCount,1);
 assert.equal((await call('/api/theme','PUT',{desktop:'https://example.org/synthetic.png',lightness:.21,blur:0},again.cookie)).status,403);
 assert.equal((await call('/api/theme','PUT',{desktop:'https://example.org/synthetic.png',lightness:.21,blur:0},admin.cookie)).status,200);
 const newContent=await call('/api/content');
 assert.equal(newContent.data.theme.lightness,.21);
 assert.equal(newContent.data.theme.coverDesktop,'https://example.org/synthetic.png');
 assert.equal((await requests()).filter(line=>line==='GET cham_content').length-initialContentCount,2);

 // New feedback shares the deployed server and the existing private admin inbox.
 const feedbackStation='g1-station-1';
 const guest=await call('/api/learning/rating','POST',{stationId:feedbackStation,action:'read'});
 assert.equal(guest.status,200);assert.match(guest.cookie,/^cham_feedback=/);
 assert.equal((await call('/api/learning/rating','POST',{stationId:feedbackStation,stars:5},guest.cookie)).data.saved,true);
 assert.equal((await call('/api/learning/rating','POST',{stationId:feedbackStation,action:'read'},guest.cookie)).data.stars,5);
 assert.equal((await call('/api/learning/rating','POST',{stationId:feedbackStation,stars:4,syncCode})).data.saved,true);
 assert.equal((await call('/api/learning/rating','POST',{stationId:feedbackStation,action:'read',syncCode})).data.stars,4);
 assert.equal((await call('/api/learning/proposals','POST',{stationId:feedbackStation,category:'Hình ảnh/âm thanh',text:'Góp ý từ khách thử nghiệm',source:'https://example.org/reference'},guest.cookie)).data.saved,true);
 const guestProposal=(await call('/api/teacher/proposals','GET',undefined,admin.cookie)).data.records.find(r=>r.actorKind==='guest');
 assert.equal(guestProposal.source,'https://example.org/reference');assert.equal(guestProposal.id.length,64);
 assert.equal((await call('/api/teacher/proposals','PUT',{id:guestProposal.id,status:'accepted'},second.cookie)).status,403);
 assert.equal((await call('/api/teacher/proposals','PUT',{id:guestProposal.id,status:'accepted'},admin.cookie)).status,200);
 assert.equal((await call('/api/teacher/proposals','GET',undefined,second.cookie)).data.records.length,0);
 // Simulate quota exhaustion last: do not acknowledge a failed write, do not
 // retry during the circuit-breaker window, and still reject unauthenticated requests.
 const exhaustion=await call('/api/teacher/proposals','POST',{...proposal,stationId:'simulate-quota-exhaustion'},again.cookie);
 assert.equal(exhaustion.status,503);assert.equal(exhaustion.data.storageCode,'RESOURCE_EXHAUSTED');
 assert.ok(Number(exhaustion.retryAfter)>=1&&Number(exhaustion.retryAfter)<=60);
 const blockedStart=(await requests()).length;
 const blocked=await call('/api/teacher/classes','GET',undefined,again.cookie);
 assert.equal(blocked.status,503);assert.equal(blocked.data.storageCode,'RESOURCE_EXHAUSTED');
 assert.equal((await call('/api/teacher/classes')).status,401);
 assert.equal((await requests()).length,blockedStart,'No Firestore I/O during active quota cooldown');
 }catch(error){error.message+='\nServer stderr: '+logs;throw error;}finally{child.kill();await new Promise(resolve=>child.exitCode!==null?resolve():child.once('exit',resolve));await rm(dir,{recursive:true,force:true});}
});
