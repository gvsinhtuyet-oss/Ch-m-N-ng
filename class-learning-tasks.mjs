import { createHash } from 'node:crypto';
import { resolveStudentSync, rosterSlots } from './auth-server.mjs';

// Mirrors the existing opened station IDs, checked against ALL_25_STATIONS by CI.
// Class IDs and station IDs are always validated on the server, never trusted from a form.
export const TASK_STATIONS_BY_GRADE = Object.freeze({
  1: ['g1-station-1','g1-station-2','g1-station-3','g1-station-4','g1-station-5'],
  2: ['g2-station-1','g2-station-2','g2-station-3','g2-station-4','g2-station-5'],
  3: ['g3-station-1','g3-station-2','g3-station-3','g3-station-4','g3-station-5'],
  4: ['g4-station-1','g4-station-2','g4-station-3','g4-station-4','g4-thu-bon-hon-kem'],
  5: ['g5-lua-ma-chau','g5-ky-anh-me-nhu','g5-station-3','g5-station-4','g5-station-5'],
});
export const MAX_CLASS_TASKS = 30; // bounded by fixed slots, even under concurrent creates
const collection = id => 'cham_class_learning_tasks/'+id+'/tasks';
const validClass = id => typeof id==='string' && /^[a-f0-9]{64}$/.test(id);
const hash = code => createHash('sha256').update(code).digest('hex');
const fail = (status,message) => Object.assign(Error(message),{status});
const validDate = value => typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value+'T00:00:00Z')) && new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
const publicTask = ({id,stationId,title,instructions,dueDate,createdAt,closedAt}) => ({
  id,stationId,title,instructions,dueDate,createdAt,closedAt:closedAt||null,
});
const byNewest = (a,b)=>String(b.createdAt).localeCompare(String(a.createdAt));
export function cleanTaskInput(data,grade) {
  if(!data || !TASK_STATIONS_BY_GRADE[grade]?.includes(data.stationId))
    throw fail(400,'Chọn trạm đang mở đúng khối của lớp.');
  if(typeof data.requestId!=='string'||!/^[a-f0-9-]{36}$/.test(data.requestId))
    throw fail(400,'Mã yêu cầu chưa hợp lệ.');
  if(typeof data.title!=='string'||!data.title.trim()||data.title.length>120||
     typeof data.instructions!=='string'||!data.instructions.trim()||data.instructions.length>800||
     (data.dueDate!==''&&!validDate(data.dueDate)))
    throw fail(400,'Điền tên nhiệm vụ, hướng dẫn (tối đa 800 ký tự) và hạn hợp lệ nếu có.');
  return {stationId:data.stationId,title:data.title.trim(),instructions:data.instructions.trim(),dueDate:data.dueDate,requestId:data.requestId};
}
export function createClassLearningTasks({store,auth}) {
  const getClass=async id=>{
    if(!validClass(id))throw fail(400,'Chọn lớp hợp lệ.');
    const classroom=await store.get('cham_classes',id);
    if(!classroom||classroom.id!==id)throw fail(404,'Không tìm thấy lớp.');
    return classroom;
  };
  const list=async id=>(await store.list(collection(id))).sort(byNewest);
  return async (req,res,pathname,body,json)=>{
    const teacher=pathname==='/api/teacher/learning-tasks';
    const student=pathname==='/api/student/learning-tasks';
    if(!teacher&&!student)return false;
    if(teacher&&!['GET','POST','PUT'].includes(req.method)||student&&req.method!=='POST')throw fail(405,'Phương thức không hỗ trợ.');
    if(req.method!=='GET')auth.sameOrigin(req);
    if(student){
      if(!store)throw fail(503,'Máy chủ chưa sẵn sàng.');
      const data=await body(req);
      const code=String(data?.syncCode||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
      if(!/^[A-Z0-9]{12}$/.test(code))throw fail(400,'Mã học sinh chưa hợp lệ.');
      const result=await resolveStudentSync(store,hash(code));
      if(!result?.saved?.profile)throw fail(404,'Không tìm thấy mã học sinh đang hoạt động.');
      const {profile,accessId}=result.saved;
      // Never accept a class ID (or learner name) supplied by the client.
      if(!accessId||!validClass(profile.classId))throw fail(403,'Cần mã học sinh do giáo viên cấp để nhận nhiệm vụ của lớp.');
      const classroom=await getClass(profile.classId);
      if(profile.grade!==classroom.grade||!rosterSlots(classroom).some(slot=>slot.id===accessId))
        throw fail(403,'Hồ sơ không còn khớp lớp.');
      const tasks=(await list(classroom.id)).filter(task=>!task.closedAt&&TASK_STATIONS_BY_GRADE[classroom.grade]?.includes(task.stationId)).map(publicTask);
      json(res,200,{tasks});return true;
    }
    const staff=await auth.requireTeacher(req);
    if(!store)throw fail(503,'Máy chủ chưa sẵn sàng.');
    const data=req.method==='GET'?Object.fromEntries(new URL(req.url,'http://localhost').searchParams):await body(req);
    const classroom=await getClass(data?.classId);
    if(staff.role!=='admin'&&staff.id!==classroom.teacherId)throw fail(403,'Chỉ được quản lý nhiệm vụ của lớp mình.');
    if(req.method==='GET'){
      json(res,200,{tasks:(await list(classroom.id)).map(publicTask),limit:MAX_CLASS_TASKS});return true;
    }
    if(req.method==='PUT'){
      if(!/^slot-(?:[1-9]|[12]\d|30)$/.test(data.id||'')||data.action!=='close')throw fail(400,'Thao tác chưa hợp lệ.');
      const old=await store.get(collection(classroom.id),data.id);
      if(!old)throw fail(404,'Không tìm thấy nhiệm vụ.');
      const record=old.closedAt?old:{...old,closedAt:new Date().toISOString()};
      if(!old.closedAt)await store.put(collection(classroom.id),old.id,record);
      json(res,200,{task:publicTask(record)});return true;
    }
    const input=cleanTaskInput(data,classroom.grade);
    const records=await list(classroom.id);
    const existing=records.find(row=>row.requestId===input.requestId);
    if(existing){
      if(Object.keys(input).some(key=>existing[key]!==input[key]))throw fail(409,'Yêu cầu trước đã được giao. Hãy tải lại danh sách.');
      json(res,200,{task:publicTask(existing)});return true;
    }
    const ids=new Set(records.map(row=>row.id));
    const id=Array.from({length:MAX_CLASS_TASKS},(_,i)=>'slot-'+(i+1)).find(id=>!ids.has(id));
    if(!id)throw fail(409,'Lớp đã dùng đủ 30 nhiệm vụ trong năm học. Các nhiệm vụ cũ được giữ làm lịch sử.');
    const record={id,...input,createdAt:new Date().toISOString(),closedAt:null};
    // Firestore create-only avoids overwriting another teacher request or any history.
    await store.put(collection(classroom.id),id,record,true);
    json(res,201,{task:publicTask(record)});return true;
  };
}
