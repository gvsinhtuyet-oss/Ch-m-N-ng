import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSchoolAdminReport,schoolSnapshot,classSnapshot,REPORT_LIMITS} from './school-admin-report.mjs';
import {rosterSlots,firestoreStore} from './auth-server.mjs';
const id='a'.repeat(64),other='b'.repeat(64),key='c'.repeat(64),key2='d'.repeat(64);
const year='2026-2027', teacher='t-secret';
const classroom={id,name:'2/24',grade:2,academicYear:year,teacherId:teacher,students:['PRIVATE A','PRIVATE A','PRIVATE B','PRIVATE C']};
const slots=rosterSlots(classroom);
const profile={id:'PRIVATE-ID',classId:id,grade:2,name:'PRIVATE A'};
const record={classId:id,grade:2,academicYear:year,stationId:'g2-station-4',implementationDate:'2026-12-01',teacherName:'PRIVATE TEACHER',note:'PRIVATE NOTE'};
function fixture(){
 const reads=[];
 const lists={
   cham_classes:[classroom,{...classroom,id:other,academicYear:'2025-2026'},{...classroom,id:'broken'}],
   cham_users:[{id:teacher,name:'Teacher test',role:'teacher',active:true,passwordHash:'PRIVATE HASH',email:'PRIVATE EMAIL'}],
   cham_implementations:[record,{...record,classId:other},{...record,stationId:'g5-station-3'},{...record,implementationDate:'2026-02-31'},{...record,academicYear:'2025-2026'},{...record,academicYear:undefined}],
   cham_learning_proposals:[{stationId:'teacher-plan',teacherId:teacher,status:'accepted',workspace:{year,grade:2,records:['PRIVATE TEXT']}},{stationId:'teacher-plan',teacherId:teacher,status:'pending',workspace:{year,grade:3}},{stationId:'teacher-plan',teacherId:teacher,status:'made-up',workspace:{year,grade:2}},{stationId:'teacher-plan',workspace:{}},{stationId:'other',status:'pending'}],
   ['cham_class_learning_tasks/'+id+'/tasks']:[{stationId:'g2-station-4',title:'PRIVATE TASK'},{stationId:'g2-station-4',closedAt:'2026-12-02'},{stationId:'g1-station-1'}],
 };
 const docs={
  ['cham_classes/'+id]:classroom,
  ['cham_student_access/'+slots[0].id]:{id:slots[0].id,classId:id,profile,canonicalKey:key,activeKey:'PRIVATE CODE'},
  ['cham_student_sync/'+key]:{profile,accessId:slots[0].id,progress:{'g2-station-4':{stationCompleted:true},'g2-station-1':{stage1Completed:true},'g3-station-1':{stationCompleted:true}}},
  ['cham_student_access/'+slots[1].id]:{id:slots[1].id,classId:id,profile,canonicalKey:key2},
  ['cham_student_sync/'+key2]:{profile,accessId:slots[1].id,progress:{'g2-station-4':{stationCompleted:true}}},
  ['cham_student_access/'+slots[2].id]:{id:slots[2].id,classId:other,profile,canonicalKey:key2}
 };
 const store={async listBounded(c,limit){reads.push(['list',c,limit]);return {records:lists[c]||[],complete:true};},async get(c,i){reads.push(['get',c,i]);return docs[c+'/'+i]||null;},async put(){assert.fail('write');},async remove(){assert.fail('delete');},async list(){assert.fail('unbounded scan');}};
 return {reads,store,lists,docs};
}
test('school snapshot only selected year, excludes invalid rows, sanitizes all personal records',async()=>{
 const {store,reads}=fixture();const s=await schoolSnapshot(store,year);
 assert.equal(s.classes.length,1);assert.equal(s.classes[0].roster,4);assert.equal(s.logs.length,1);assert.equal(s.plans.length,2);
 assert.deepEqual(s.excluded,{classes:1,logs:3,plans:1,unassignedYearLogs:1,unassignedYearPlans:1});
 assert.equal(reads.length,4);assert.equal(s.scope,'deployment');assert.ok(!JSON.stringify(s).includes('PRIVATE'));
});
test('class snapshot deduplicates stable profiles, ignores unlinked, filters station and never writes',async()=>{
 const {store,reads}=fixture();const s=await classSnapshot(store,year,id);
 assert.equal(s.roster,4);assert.equal(s.issued,2);assert.equal(s.linked,1);assert.equal(s.learning,1);assert.equal(s.invalid,2);assert.equal(s.excludedTasks,1);
 assert.deepEqual(s.stations.find(x=>x.stationId==='g2-station-4'),{stationId:'g2-station-4',started:1,completed:1,openTasks:1,closedTasks:1});
 assert.ok(!JSON.stringify(s).includes('PRIVATE'));assert.ok(reads.length<=2+2*classroom.students.length);
 assert.ok(!reads.some(r=>r[1]==='cham_teacher_progress_links'));
 await assert.rejects(classSnapshot(store,'2025-2026',id),e=>e.status===404);
});
test('over-budget reports fail closed and stop scanning',async()=>{
 const {store,reads,docs}=fixture();store.listBounded=async(c,limit)=>{reads.push(c);return {records:Array(limit).fill({}),complete:false};};
 await assert.rejects(schoolSnapshot(store,year),e=>e.status===409);assert.deepEqual(reads,['cham_classes']);
 docs['cham_classes/'+id]={...classroom,students:Array(REPORT_LIMITS.roster+1).fill('Student')};
 await assert.rejects(classSnapshot(store,year,id),e=>e.status===409);
});
test('endpoint admin only, GET only, valid year/class, no-cache and no writes',async()=>{
 const {store,reads}=fixture();let role='teacher',status,headers,data;
 const auth={async requireAdmin(){if(role!=='admin')throw Object.assign(Error('Forbidden'),{status:role==='teacher'?403:401});}};
 const route=createSchoolAdminReport({store,auth});
 const res={setHeader(k,v){headers=[k,v];}};
 const json=(_r,s,d)=>{status=s;data=d;};
 const call=(path,method='GET')=>route({method,url:path},res,path.split('?')[0],json);
 await assert.rejects(call('/api/admin/school-report?year='+year),e=>e.status===403);assert.equal(reads.length,0);
 role='guest';await assert.rejects(call('/api/admin/school-report?year='+year),e=>e.status===401);
 role='admin';await assert.rejects(call('/api/admin/school-report?year='+year,'POST'),e=>e.status===405);
 await assert.rejects(call('/api/admin/school-report?year=2026-2028'),e=>e.status===400);
 await assert.rejects(call('/api/admin/school-class-report?year='+year+'&classId=bad'),e=>e.status===400);
 assert.equal(reads.length,0);assert.equal(await call('/api/admin/school-report?year='+year),true);assert.equal(status,200);assert.equal(data.year,year);assert.deepEqual(headers,['Cache-Control','private, no-store']);
});
test('Firestore pagination stops at explicit budget, with continuation marked incomplete',async()=>{
 const requests=[];
 const doc=n=>({fields:{payload:{stringValue:JSON.stringify({n})}}});
 const store=firestoreStore('test','(default)',async(url)=>{
   if(url.includes('metadata.google'))return new Response(JSON.stringify({access_token:'fake',expires_in:300}));
   const u=new URL(url);requests.push(u);return new Response(JSON.stringify({documents:Array.from({length:Number(u.searchParams.get('pageSize'))},(_,i)=>doc(i)),nextPageToken:'more'}));
 });
 const r=await store.listBounded('demo',105);
 assert.equal(r.records.length,105);assert.equal(r.complete,false);assert.deepEqual(requests.map(u=>u.searchParams.get('pageSize')),['100','5']);
});
