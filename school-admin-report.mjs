import {rosterSlots} from './auth-server.mjs';
import {TASK_STATIONS_BY_GRADE,MAX_CLASS_TASKS} from './class-learning-tasks.mjs';

const fail=(status,message)=>Object.assign(Error(message),{status});
const hex=id=>typeof id==='string'&&/^[a-f0-9]{64}$/.test(id);
const grade=g=>Number.isInteger(g)&&g>=1&&g<=5;
const yearValid=y=>typeof y==='string'&&/^20\d{2}-20\d{2}$/.test(y)&&Number(y.slice(5))===Number(y.slice(0,4))+1;
const station=(g,id)=>grade(g)&&TASK_STATIONS_BY_GRADE[g].includes(id);
const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const label=v=>typeof v==='string'?v.slice(0,200):'';
const validClass=c=>c&&hex(c.id)&&grade(c.grade)&&yearValid(c.academicYear)&&Array.isArray(c.students)&&c.students.every(s=>typeof s==='string')&&typeof c.teacherId==='string';
const now=()=>new Date().toISOString();
export const REPORT_LIMITS=Object.freeze({classes:300,users:500,implementations:1000,proposals:500,roster:100});
async function bounded(store,collection,limit){
  const result=await store.listBounded(collection,limit);
  if(!result?.complete||!Array.isArray(result.records)||result.records.length>limit)
    throw fail(409,'Kho dữ liệu vượt giới hạn đọc an toàn của báo cáo. Chưa thể tính tổng đầy đủ; không sử dụng số liệu một phần.');
  return result.records;
}
export async function schoolSnapshot(store,year){
  const allClasses=await bounded(store,'cham_classes',REPORT_LIMITS.classes);
  const users=await bounded(store,'cham_users',REPORT_LIMITS.users);
  const implementations=await bounded(store,'cham_implementations',REPORT_LIMITS.implementations);
  const proposals=await bounded(store,'cham_learning_proposals',REPORT_LIMITS.proposals);
  const teachers=new Map(users.filter(u=>u?.role==='teacher'&&typeof u.id==='string').map(u=>[u.id,{id:u.id,name:label(u.name)||'Chưa có tên',active:u.active===true}]));
  const classes=allClasses.filter(c=>validClass(c)&&c.academicYear===year).map(c=>({
    id:c.id,name:label(c.name),grade:c.grade,teacherId:c.teacherId,roster:c.students.length,
  }));
  const byId=new Map(classes.map(c=>[c.id,c]));
  const excluded={classes:allClasses.filter(c=>c?.academicYear===year&&!validClass(c)).length,logs:0,plans:0,unassignedYearLogs:0,unassignedYearPlans:0};
  const logs=[];
  for(const r of implementations){
    if(!yearValid(r?.academicYear)){excluded.unassignedYearLogs++;continue;}
    if(r.academicYear!==year)continue;
    const c=byId.get(r.classId);
    if(!c||c.grade!==r.grade||!station(c.grade,r.stationId)||!validDate(r.implementationDate)){excluded.logs++;continue;}
    logs.push({classId:c.id,grade:c.grade,stationId:r.stationId,date:r.implementationDate,method:['Dạy trực tiếp trên lớp','Tích hợp vào môn học','Hoạt động trải nghiệm','Giao học sinh tự học'].includes(r.method)?r.method:'Không xác định'});
  }
  const plans=[];
  for(const r of proposals){
    if(r?.stationId!=='teacher-plan')continue;
    const w=r.workspace;
    if(!yearValid(w?.year)){excluded.unassignedYearPlans++;continue;}
    if(w.year!==year)continue;
    if(!grade(w.grade)||!['pending','accepted','rejected'].includes(r.status)||typeof r.teacherId!=='string'){excluded.plans++;continue;}
    plans.push({teacherId:r.teacherId,grade:w.grade,status:r.status});
  }
  // Only return teacher labels needed by the selected year, not account details.
  const ids=new Set([...classes.map(c=>c.teacherId),...plans.map(p=>p.teacherId)]);
  return {year,createdAt:now(),scope:'deployment',classes,logs,plans,
    teachers:[...ids].map(id=>teachers.get(id)||{id,name:'Tài khoản không còn trong danh sách',active:false}),excluded};
}
export async function classSnapshot(store,year,id){
  const classroom=await store.get('cham_classes',id);
  if(!validClass(classroom)||classroom.id!==id||classroom.academicYear!==year)throw fail(404,'Không tìm thấy lớp hợp lệ trong năm học đã chọn.');
  if(classroom.students.length>REPORT_LIMITS.roster)throw fail(409,'Danh sách lớp vượt giới hạn đọc an toàn (100 vị trí).');
  const stats=TASK_STATIONS_BY_GRADE[classroom.grade].map(stationId=>({stationId,started:0,completed:0,openTasks:0,closedTasks:0}));
  const tasks=await bounded(store,'cham_class_learning_tasks/'+id+'/tasks',MAX_CLASS_TASKS);
  let excludedTasks=0;
  for(const t of tasks){const s=stats.find(s=>s.stationId===t?.stationId);if(!s){excludedTasks++;continue;}s[t.closedAt?'closedTasks':'openTasks']++;}
  const seen=new Set();let issued=0,linked=0,learning=0,invalid=0;
  // Only managed roster slots: no global legacy-link scan and no writes.
  const slots=rosterSlots(classroom);
  for(let i=0;i<slots.length;i+=5){
    const batch=await Promise.all(slots.slice(i,i+5).map(async slot=>{
      const access=await store.get('cham_student_access',slot.id);
      if(!access)return {slot,access:null,saved:null};
      if(access.id!==slot.id||access.classId!==id||!hex(access.canonicalKey)||!access.profile?.id)return {slot,access,saved:null};
      const saved=await store.get('cham_student_sync',access.canonicalKey);
      return {slot,access,saved};
    }));
    for(const {slot,access,saved} of batch){
      if(!access)continue;
      if(access.id!==slot.id||access.classId!==id||!hex(access.canonicalKey)||!access.profile?.id){invalid++;continue;}
      issued++;
      if(!saved?.profile||saved.accessId!==slot.id||saved.profile.id!==access.profile.id||
        saved.profile.classId!==id||saved.profile.grade!==classroom.grade||seen.has(saved.profile.id)){invalid++;continue;}
      seen.add(saved.profile.id);linked++;
      let hasLearning=false;
      for(const s of stats){
        const p=saved.progress?.[s.stationId];
        if(!p||typeof p!=='object')continue;
        const complete=p.stationCompleted===true;
        const started=complete||p.stage1Completed===true||p.stage2Completed===true||p.stage3Completed===true||p.stage4Completed===true||typeof p.lastVisitedAt==='string'&&!!p.lastVisitedAt;
        if(started){s.started++;hasLearning=true;}
        if(complete)s.completed++;
      }
      if(hasLearning)learning++;
    }
  }
  return {year,classId:id,grade:classroom.grade,createdAt:now(),roster:classroom.students.length,issued,linked,learning,invalid,excludedTasks,stations:stats};
}
export function createSchoolAdminReport({store,auth}){
  let active=false;
  return async(req,res,pathname,json)=>{
    if(!['/api/admin/school-report','/api/admin/school-class-report'].includes(pathname))return false;
    await auth.requireAdmin(req);
    if(req.method!=='GET')throw fail(405,'Báo cáo chỉ hỗ trợ đọc.');
    if(!store)throw fail(503,'Kho dữ liệu chưa sẵn sàng.');
    const query=new URL(req.url,'http://localhost').searchParams;
    const year=query.get('year'),id=query.get('classId');
    if(!yearValid(year))throw fail(400,'Chọn năm học hợp lệ.');
    if(pathname.endsWith('school-class-report')&&!hex(id))throw fail(400,'Chọn lớp hợp lệ.');
    if(active)throw fail(429,'Đang tạo báo cáo khác. Vui lòng thử lại sau.');
    active=true;
    try{
      const data=pathname.endsWith('school-class-report')?await classSnapshot(store,year,id):await schoolSnapshot(store,year);
      res.setHeader('Cache-Control','private, no-store');
      json(res,200,data);return true;
    }finally{active=false;}
  };
}
