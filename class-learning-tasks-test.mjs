import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createClassLearningTasks,cleanTaskInput,MAX_CLASS_TASKS} from './class-learning-tasks.mjs';
import {createStudentAccess,rosterSlots} from './auth-server.mjs';

const a='a'.repeat(64),b='b'.repeat(64);
const taskPath='/api/teacher/learning-tasks',studentPath='/api/student/learning-tasks';
const input={classId:a,stationId:'g2-station-4',title:'Khám phá Hội An',instructions:'Nói một điều em nhớ.',dueDate:'2027-01-08',requestId:'a'.repeat(36)};
function fixture(){
 const docs=new Map(),reads=[],writes=[];
 const store={
  async get(c,k){reads.push([c,k]);return structuredClone(docs.get(c+'/'+k)||null);},
  async list(c){reads.push([c,'LIST']);return [...docs].filter(([k])=>k.startsWith(c+'/')).map(([,v])=>structuredClone(v));},
  async put(c,k,v,create){if(create&&docs.has(c+'/'+k))throw Object.assign(Error('exists'),{status:409});writes.push([c,k]);docs.set(c+'/'+k,structuredClone(v));},
 };
 for(const [id,teacherId] of [[a,'teacher-a'],[b,'teacher-b']])docs.set('cham_classes/'+id,{id,teacherId,grade:2,name:'2/24',students:['Kiểm thử'],academicYear:'2026-2027'});
 const auth={async requireTeacher(req){if(!req.staff)throw Object.assign(Error('unauthorized'),{status:401});if(req.staff==='student')throw Object.assign(Error('forbidden'),{status:403});return {id:req.staff,role:'teacher'};},sameOrigin(req){if(req.cross)throw Object.assign(Error('origin'),{status:403});}};
 const handle=createClassLearningTasks({store,auth}),access=createStudentAccess({store,auth});
 async function call(path,method,data,staff='teacher-a',cross=false){
  let output;
  const url=path+(method==='GET'?'?classId='+data.classId:'');
  const req={method,url,staff,cross};
  const json=(_r,status,body)=>output={status,body};
  const matched=access===null?false:await handle(req,{},path,async()=>data,json);
  if(!matched)await access(req,{},path,async()=>data,json);return output;
 }
 return {call,docs,reads,writes,store};
}
test('class task workflow is scoped, idempotent, retains archive and never writes learning progress',async()=>{
 const {call,reads,writes,docs}=fixture();
 const got=await call(taskPath,'GET',{classId:a});assert.deepEqual(got.body.tasks,[]);
 await assert.rejects(()=>call(taskPath,'GET',{classId:b}),{status:403});
 await assert.rejects(()=>call(taskPath,'GET',{classId:a},null),{status:401});
 await assert.rejects(()=>call(taskPath,'POST',input,'student'),{status:403});
 await assert.rejects(()=>call(taskPath,'POST',input,'teacher-a',true),{status:403});
 await assert.rejects(()=>call(taskPath,'POST',{...input,stationId:'g3-station-1'}),{status:400});
 const created=await call(taskPath,'POST',input);assert.equal(created.status,201);
 assert.equal(writes.length,1);assert.equal(created.body.task.id,'slot-1');assert.equal(created.body.task.requestId,undefined);
 const repeated=await call(taskPath,'POST',input);assert.equal(repeated.status,200);assert.equal(writes.length,1);
 await assert.rejects(()=>call(taskPath,'POST',{...input,title:'different title'}),{status:409});
 const accessSlot=rosterSlots(docs.get('cham_classes/'+a))[0];
 const access=await call('/api/teacher/student-access','POST',{classId:a,studentId:accessSlot.id,action:'issue'});
 const code=access.body.syncCode;
 const existingProgress=[...docs].filter(([k])=>k.startsWith('cham_student_sync/')).map(([k,v])=>[k,structuredClone(v)]);
 const student=await call(studentPath,'POST',{syncCode:code,classId:b},null);
 assert.equal(student.body.tasks[0].id,'slot-1');assert.equal(student.body.tasks[0].title,input.title);
 assert.deepEqual([...docs].filter(([k])=>k.startsWith('cham_student_sync/')),existingProgress);
 const other=await call('/api/teacher/student-access','POST',{classId:b,studentId:rosterSlots(docs.get('cham_classes/'+b))[0].id,action:'issue'},'teacher-b');
 assert.deepEqual((await call(studentPath,'POST',{syncCode:other.body.syncCode,classId:a},null)).body.tasks,[]);
 const rotated=await call('/api/teacher/student-access','POST',{classId:a,studentId:accessSlot.id,action:'rotate'});
 await assert.rejects(()=>call(studentPath,'POST',{syncCode:code},null),{status:404});
 const beforeClose=writes.length;
 await assert.rejects(()=>call(taskPath,'PUT',{classId:a,id:'slot-1',action:'close'},'teacher-b'),{status:403});
 const closed=await call(taskPath,'PUT',{classId:a,id:'slot-1',action:'close'});assert.ok(closed.body.task.closedAt);
 await call(taskPath,'PUT',{classId:a,id:'slot-1',action:'close'});assert.equal(writes.length,beforeClose+1);
 assert.deepEqual((await call(studentPath,'POST',{syncCode:rotated.body.syncCode},null)).body.tasks,[]);
 assert.equal((await call(taskPath,'GET',{classId:a})).body.tasks.length,1);
 assert.ok(reads.filter(x=>x[1]==='LIST').every(x=>/^cham_class_learning_tasks\/[ab]{64}\/tasks$/.test(x[0])));
});
test('task creation bounds, concurrent slot collision and input validation',async()=>{
 const {call,docs,writes}=fixture();
 for(const invalid of [{...input,dueDate:'2026-02-30'},{...input,title:' '},{...input,instructions:'x'.repeat(801)},{...input,requestId:'not-valid'}])assert.throws(()=>cleanTaskInput(invalid,2),{status:400});
 const results=await Promise.allSettled([call(taskPath,'POST',input),call(taskPath,'POST',{...input,requestId:'b'.repeat(36)})]);
 assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
 for(let i=2;i<=MAX_CLASS_TASKS;i++)await call(taskPath,'POST',{...input,requestId:i.toString(16).padStart(36,'0')});
 await assert.rejects(()=>call(taskPath,'POST',{...input,requestId:'c'.repeat(36)}),{status:409});
 assert.equal(writes.length,30);assert.equal([...docs].filter(([k])=>k.includes('/tasks/')).length,30);
});
test('legacy and fake student identity cannot retrieve assignments; no global collection scan',async()=>{
 const {call,store,reads,writes}=fixture();
 const code='ABCD-EFGH-JKLM';const key=createHash('sha256').update(code.replace(/-/g,'')).digest('hex');
 await store.put('cham_student_sync',key,{profile:{id:'legacy',classId:a,grade:2}});
 await assert.rejects(()=>call(studentPath,'POST',{syncCode:code,classId:a},null),{status:403});
 await assert.rejects(()=>call(studentPath,'POST',{syncCode:'no'},null),{status:400});
 assert.equal(reads.filter(x=>x[1]==='LIST').length,0);assert.equal(writes.length,1);
});
