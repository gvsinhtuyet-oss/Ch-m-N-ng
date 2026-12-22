import React,{useMemo,useState} from 'react';
import {useApp} from '../../contexts/AppContext';
import {ALL_25_STATIONS} from '../../data/allStations';
import {DEMO_STATION_IDS} from '../../data/demoStations';
import type {Station} from '../../types';
import {authService,type ManagedClass,type RealClassProgress} from '../../services/AuthService';
import {classLearningTasks,type ClassLearningTask} from '../../services/ClassLearningTasks';
import {lessonPhases,stationLessonDraft,stationLessonWord,saveTeacherFile,observationCriteria,taskProgressSummary,taskEvidenceExcel} from '../../services/TeacherStationLessonService';

const button='min-h-11 rounded-xl bg-blue-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50';
const outline='min-h-11 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 disabled:opacity-50';
const field='mt-1 min-h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-normal text-slate-900';
const openStations=(grade:number)=>ALL_25_STATIONS.filter(s=>s.grade===grade&&DEMO_STATION_IDS.has(s.id));

function LessonDraft({station,teacher,onOpen}:{station:Station;teacher:string;onOpen:()=>void}){
 const [points,setPoints]=useState<string[]>(station.hotspots.slice(0,1).map(p=>p.id));
 const basis=useMemo(()=>stationLessonDraft(station,points),[station,points]);
 const [edited,setEdited]=useState<typeof basis|null>(null);
 const plan=edited||basis;
 const [school,setSchool]=useState(''),[className,setClassName]=useState(''),[date,setDate]=useState('');
 const [confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 function choose(id:string,checked:boolean){
  const next=checked?[...points,id]:points.filter(p=>p!==id);
  if(!next.length||next.length>2)return;
  if(edited&&!window.confirm('Đổi điểm sẽ tạo lại gợi ý hoạt động. Bạn đã lưu bản Word đang soạn chưa?'))return;
  setPoints(next);setEdited(null);setConfirmed(false);
 }
 function changePhase(i:number,key:'teacher'|'student',value:string){
  setEdited({...plan,phases:plan.phases.map((row,index)=>index===i?{...row,[key]:value}:row)});setConfirmed(false);
 }
 async function download(){
  if(!confirmed||busy||!plan.goals.trim()||plan.phases.some(p=>!p.teacher.trim()||!p.student.trim()))return;
  setBusy(true);setError('');
  try{saveTeacherFile(await stationLessonWord({...plan,title:station.titleVi,grade:station.grade,school,teacher,className,date}), 'KHBD_GDDP_35p_'+station.id+'.docx');}
  catch(e){setError('Chưa xuất được Word: '+(e as Error).message);}finally{setBusy(false);}
 }
 return <div className="min-w-0 space-y-3" data-lesson-draft>
   <div className="rounded-xl bg-sky-50 p-3 text-sm text-sky-950">Gợi ý cho một tiết tại trạm, không mặc định gắn với tuần hoặc bài SGK. Chọn 1–2 điểm để bảo đảm thời lượng. Thầy cô điều chỉnh mục tiêu và hoạt động theo lớp thực tế.</div>
   <fieldset className="space-y-2"><legend className="font-bold">Điểm khám phá (chọn 1–2)</legend>
    {station.hotspots.map(point=><label key={point.id} className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 p-2 text-sm">
     <input type="checkbox" className="h-5 w-5 shrink-0" checked={points.includes(point.id)} disabled={points.includes(point.id)?points.length===1:points.length===2}
       onChange={e=>choose(point.id,e.target.checked)}/><span className="min-w-0 break-words">{point.titleVi}</span>
    </label>)}
   </fieldset>
   <button type="button" className={outline} onClick={onOpen}>Mở trạm để xem học liệu gốc</button>
   <div className="grid gap-2 sm:grid-cols-3">
    <label className="text-sm font-semibold">Trường<input className={field} maxLength={200} value={school} onChange={e=>setSchool(e.target.value)}/></label>
    <label className="text-sm font-semibold">Lớp dạy<input className={field} maxLength={30} value={className} onChange={e=>setClassName(e.target.value)}/></label>
    <label className="text-sm font-semibold">Ngày dự kiến<input type="date" className={field} value={date} onChange={e=>setDate(e.target.value)}/></label>
   </div>
   <label className="block text-sm font-semibold">Yêu cầu cần đạt<textarea className={field} rows={4} maxLength={3000} value={plan.goals} onChange={e=>{setEdited({...plan,goals:e.target.value});setConfirmed(false);}}/></label>
   <h3 className="font-black text-blue-950">Tiến trình 35 phút</h3>
   {lessonPhases.map((phase,i)=><details key={phase.label} className="rounded-xl border border-slate-200 p-3" open={i===0?true:undefined}>
    <summary className="cursor-pointer font-bold text-blue-950">{phase.label} · {phase.minutes} phút</summary>
    <div className="mt-2 grid gap-2 md:grid-cols-2">
     <label className="text-sm font-semibold">Giáo viên<textarea rows={5} maxLength={4000} className={field} value={plan.phases[i].teacher} onChange={e=>changePhase(i,'teacher',e.target.value)}/></label>
     <label className="text-sm font-semibold">Học sinh<textarea rows={5} maxLength={4000} className={field} value={plan.phases[i].student} onChange={e=>changePhase(i,'student',e.target.value)}/></label>
    </div>
   </details>)}
   <details className="rounded-xl border p-3"><summary className="cursor-pointer font-bold">Nguồn học liệu và tiêu chí quan sát</summary>
    <ul className="mt-2 list-disc space-y-1 break-words pl-5 text-sm">{plan.sources.map(source=><li key={source}>{source}</li>)}</ul>
    <ul className="mt-2 space-y-1 text-sm">{observationCriteria.map(([label,detail])=><li key={label}><strong>{label}:</strong> {detail}</li>)}</ul>
   </details>
   <label className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm"><input className="mt-1 h-5 w-5 shrink-0" type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>Tôi đã xem nội dung, rà soát mục tiêu và nguồn theo kế hoạch nhà trường.</label>
   <p className="text-xs text-slate-600">Bản soạn không tự lưu lên máy chủ. Tải Word trước khi đổi trạm hoặc rời trang để giữ thay đổi.</p>
   {error&&<p role="alert" className="text-sm text-rose-800">{error}</p>}
   <button type="button" className={button} disabled={!confirmed||busy||!plan.goals.trim()||plan.phases.some(p=>!p.teacher.trim()||!p.student.trim())} onClick={()=>void download()}>{busy?'Đang tạo Word…':'Tải Word tiết 35 phút'}</button>
 </div>;
}

function Assessment({task,classroom,station}:{task:ClassLearningTask;classroom:ManagedClass;station:Station}){
 const [report,setReport]=useState<RealClassProgress|null>(null),[capturedAt,setCapturedAt]=useState('');
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[names,setNames]=useState(false);
 async function load(){
  if(busy)return;setBusy(true);setReport(null);setMessage('');
  try{const r=await authService.classProgress(classroom.id);taskProgressSummary(r,task.stationId);setReport(r);setCapturedAt(new Date().toISOString());}
  catch(e){setMessage((e as Error).message);}finally{setBusy(false);}
 }
 async function exportFile(){
  if(!report||busy)return;
  setBusy(true);setMessage('');
  try{saveTeacherFile(await taskEvidenceExcel(task,station.titleVi,report,capturedAt,names),'Minh_chung_tien_do_'+station.id+'.xlsx');}
  catch(e){setMessage((e as Error).message);}finally{setBusy(false);}
 }
 const summary=report?taskProgressSummary(report,task.stationId):null;
 return <div className="mt-3 space-y-3 rounded-xl border border-sky-200 bg-white p-3">
  <h4 className="font-bold text-sky-950">Tiến độ trạm và phiếu quan sát</h4>
  <p className="text-xs text-slate-600">Chỉ lấy khi bấm nút; số liệu có thể bao gồm lượt học trước khi giao. Không tự chấm năng lực hay xác nhận đã làm nhiệm vụ.</p>
  <button type="button" className={outline} disabled={busy} onClick={()=>void load()}>{busy?'Đang xử lý…':'Lấy tiến độ đã đồng bộ'}</button>
  {message&&<p role="alert" className="break-words text-sm text-rose-800">{message}</p>}
  {summary&&<><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
    {([['Danh sách',summary.roster],['Đã liên kết',summary.linked],['Hoàn thành trạm',summary.completed],['Chưa hoàn thành',summary.started],['Chưa có bản ghi',summary.noStation],['Chưa liên kết',summary.unlinked]] as const).map(([label,value])=><div key={label} className="rounded-lg bg-slate-50 p-2"><strong className="block text-xl text-blue-900">{value}</strong><span className="text-xs">{label}</span></div>)}
   </div>
   <p className="text-xs text-slate-600">Bản chụp lúc {new Date(capturedAt).toLocaleString('vi-VN')}. Mức độ nhận xét do giáo viên tự điền dựa trên quan sát, lời nói và sản phẩm của học sinh.</p>
   <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 h-5 w-5 shrink-0" checked={names} onChange={e=>setNames(e.target.checked)}/>Kèm tên học sinh (chỉ dùng hồ sơ riêng, không dùng minh chứng công khai)</label>
   <button type="button" className={button} disabled={busy} onClick={()=>void exportFile()}>Xuất minh chứng và phiếu nhận xét Excel</button>
  </>}
 </div>;
}

function ClassTasks({demo}:{demo:boolean}){
 const [classes,setClasses]=useState<ManagedClass[]|null>(null),[classId,setClassId]=useState('');
 const classroom=classes?.find(c=>c.id===classId);
 const [tasks,setTasks]=useState<ClassLearningTask[]|null>(null),[limit,setLimit]=useState(30);
 const [stationId,setStationId]=useState(''),[title,setTitle]=useState(''),[instructions,setInstructions]=useState(''),[dueDate,setDueDate]=useState('');
 const [review,setReview]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [requestId,setRequestId]=useState(''),[selectedId,setSelectedId]=useState('');
 const stations=classroom?openStations(classroom.grade):[];
 const station=stations.find(s=>s.id===stationId);
 const selected=tasks?.find(t=>t.id===selectedId);
 const selectedStation=selected?stations.find(s=>s.id===selected.stationId):undefined;
 function resetForm(){setStationId('');setTitle('');setInstructions('');setDueDate('');setReview(false);setRequestId('');}
 function chooseClass(id:string){setClassId(id);setTasks(null);setSelectedId('');resetForm();setMessage('');}
 async function getClasses(){
  setBusy(true);setMessage('');
  try{const list=await authService.classes();setClasses(list);chooseClass(list[0]?.id||'');}catch(e){setMessage((e as Error).message);}finally{setBusy(false);}
 }
 async function load(){
  if(!classroom||busy)return;setBusy(true);setMessage('');
  try{const result=await classLearningTasks.list(classroom.id);setTasks(result.tasks);setLimit(result.limit);}
  catch(e){setTasks(null);setMessage((e as Error).message);}finally{setBusy(false);}
 }
 function patch(){setReview(false);setRequestId('');}
 async function submit(){
  if(!classroom||!station||!review||busy||!tasks||!title.trim()||!instructions.trim())return;
  const id=requestId||Array.from(globalThis.crypto.getRandomValues(new Uint8Array(18)),byte=>byte.toString(16).padStart(2,'0')).join('');setRequestId(id);
  setBusy(true);setMessage('');
  try{
   const task=await classLearningTasks.create(classroom.id,{stationId,title,instructions,dueDate,requestId:id});
   setTasks(old=>[task,...(old||[]).filter(t=>t.id!==task.id)]);resetForm();setMessage('Đã giao nhiệm vụ. Học sinh có mã của lớp có thể mở “Xem nhiệm vụ”.');
  }catch(e){setMessage((e as Error).message+' Hãy tải lại danh sách nếu chưa rõ kết quả; bản nhập vẫn còn.');}finally{setBusy(false);}
 }
 async function close(task:ClassLearningTask){
  if(!classroom||busy||!window.confirm('Ngừng hiển thị nhiệm vụ với học sinh? Lịch sử và tiến độ vẫn giữ nguyên.'))return;
  setBusy(true);setMessage('');
  try{const result=await classLearningTasks.close(classroom.id,task.id);setTasks(old=>old?.map(t=>t.id===task.id?result:t)||[]);setMessage('Đã đóng nhiệm vụ.');}
  catch(e){setMessage((e as Error).message);}finally{setBusy(false);}
 }
 if(demo)return <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950">Chế độ trải nghiệm cho phép chuẩn bị học liệu và tải bản Word ở thẻ Tiết 35 phút. Đăng nhập giáo viên được cấp quyền để giao nhiệm vụ cho lớp thật. Không tạo nhiệm vụ, danh sách hoặc kết quả minh họa tại đây.</div>;
 return <div className="space-y-3">
  <p className="text-sm text-slate-600">Giao cho cả lớp bằng mã học sinh hiện có. Không gửi mã hay thông tin cá nhân trong hướng dẫn. Học sinh tự mở nhiệm vụ; app không quét tiến độ định kỳ.</p>
  {!classes&&<button type="button" className={button} disabled={busy} onClick={()=>void getClasses()}>{busy?'Đang tải…':'Tải danh sách lớp của tôi'}</button>}
  {classes&&<label className="block text-sm font-semibold">Lớp<select className={field} disabled={busy} value={classId} onChange={e=>chooseClass(e.target.value)}><option value="">Chọn lớp</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name} · {c.academicYear}</option>)}</select></label>}
  {classes?.length===0&&<p className="text-sm text-slate-600">Chưa có lớp. Tạo lớp và cấp mã tại “Lớp của tôi · Mã QR”.</p>}
  {classroom&&<button type="button" disabled={busy} className={outline} onClick={()=>void load()}>{tasks?'Làm mới nhiệm vụ':'Tải nhiệm vụ của lớp'}</button>}
  {message&&<p role="status" className="break-words rounded-xl bg-slate-100 p-3 text-sm" aria-live="polite">{message}</p>}
  {tasks&&<><div className="rounded-xl border border-sky-100 bg-sky-50 p-3 text-xs text-slate-700">Đã tạo {tasks.length}/{limit} nhiệm vụ trong lớp/năm học. Có thể đóng nhiệm vụ, không xóa lịch sử. Tiến độ trạm không bị đặt lại khi giao.</div>
   <form className="space-y-3 rounded-xl border p-3" onSubmit={e=>{e.preventDefault();void submit();}}>
    <h3 className="font-black text-sky-950">Giao nhiệm vụ mới</h3>
    <fieldset disabled={busy||tasks.length>=limit} className="min-w-0 space-y-3 disabled:opacity-60">
     <label className="block text-sm font-semibold">Trạm khám phá<select className={field} required value={stationId} onChange={e=>{const s=stations.find(s=>s.id===e.target.value);setStationId(e.target.value);setTitle(s?'Khám phá '+s.titleVi.slice(0,105):'');setInstructions(s?'Mở trạm, quan sát học liệu và trao đổi với bạn. Chia sẻ một điều em nhớ hoặc một việc em có thể làm. Tiếp tục các chặng theo hướng dẫn của thầy cô.':'');patch();}}><option value="">Chọn trạm đúng khối</option>{stations.map(s=><option key={s.id} value={s.id}>{s.titleVi}</option>)}</select></label>
     <label className="block text-sm font-semibold">Tên nhiệm vụ<input className={field} required maxLength={120} value={title} onChange={e=>{setTitle(e.target.value);patch();}}/></label>
     <label className="block text-sm font-semibold">Hướng dẫn học sinh<textarea className={field} required rows={4} maxLength={800} value={instructions} onChange={e=>{setInstructions(e.target.value);patch();}}/></label>
     <label className="block text-sm font-semibold">Hạn (không bắt buộc)<input type="date" className={field} value={dueDate} onChange={e=>{setDueDate(e.target.value);patch();}}/></label>
     <label className="flex items-start gap-2 text-sm font-semibold"><input className="mt-1 h-5 w-5 shrink-0" type="checkbox" checked={review} onChange={e=>setReview(e.target.checked)}/>Tôi đã kiểm tra lớp, trạm và hướng dẫn; đồng ý giao cho lớp này.</label>
     <button type="submit" className={button} disabled={!review||!station||!title.trim()||!instructions.trim()}>Giao cho lớp</button>
    </fieldset>
   </form>
   <h3 className="font-black text-sky-950">Nhiệm vụ đã giao</h3>
   {!tasks.length&&<p className="text-sm text-slate-600">Chưa có nhiệm vụ.</p>}
   {tasks.map(task=><article key={task.id} className="min-w-0 space-y-2 rounded-xl border p-3">
    <h4 className="break-words font-bold">{task.title} <span className="text-xs font-normal text-slate-600">· {task.closedAt?'Đã đóng':'Đang mở'}</span></h4>
    <p className="text-xs text-slate-600">{stations.find(s=>s.id===task.stationId)?.titleVi||task.stationId} · Giao {new Date(task.createdAt).toLocaleDateString('vi-VN')}{task.dueDate?' · Hạn '+task.dueDate:''}</p>
    <p className="whitespace-pre-wrap break-words text-sm">{task.instructions}</p>
    <div className="flex flex-wrap gap-2"><button type="button" className={outline} aria-expanded={selectedId===task.id} onClick={()=>setSelectedId(old=>old===task.id?'':task.id)}>Tiến độ và nhận xét</button>{!task.closedAt&&<button type="button" className={outline} disabled={busy} onClick={()=>void close(task)}>Đóng nhiệm vụ</button>}</div>
    {classroom&&selected?.id===task.id&&selectedStation&&<Assessment key={classroom.id+task.id} task={task} classroom={classroom} station={selectedStation}/>}
   </article>)}
  </>}
 </div>;
}
export function TeacherLessonTasks(){
 const {currentUser,currentGrade,setCurrentGrade,openStation}=useApp();
 const [tab,setTab]=useState<'lesson'|'tasks'>('lesson');
 const [stationId,setStationId]=useState('');
 const stations=openStations(currentGrade);
 const station=stations.find(s=>s.id===stationId)||stations[0];
 return <section className="min-w-0 space-y-4 rounded-2xl border border-sky-100 bg-white p-3 sm:p-5" aria-label="Tiết dạy và nhiệm vụ">
  <nav className="flex flex-wrap gap-2" aria-label="Công cụ tiết dạy">
   <button type="button" aria-pressed={tab==='lesson'} className={tab==='lesson'?button:outline} onClick={()=>setTab('lesson')}>Tiết GDĐP 35 phút</button>
   <button type="button" aria-pressed={tab==='tasks'} className={tab==='tasks'?button:outline} onClick={()=>setTab('tasks')}>Nhiệm vụ và nhận xét</button>
  </nav>
  {tab==='lesson'?<>
    <div className="grid gap-2 sm:grid-cols-[8rem_minmax(0,1fr)]">
     <label className="text-sm font-semibold">Khối<select className={field} value={currentGrade} onChange={e=>{setStationId('');setCurrentGrade(Number(e.target.value));}}>{[1,2,3,4,5].map(g=><option key={g} value={g}>{g}</option>)}</select></label>
     <label className="text-sm font-semibold">Trạm học liệu<select className={field} value={station?.id||''} onChange={e=>setStationId(e.target.value)}>{stations.map(s=><option key={s.id} value={s.id}>{s.titleVi}</option>)}</select></label>
    </div>
    {station&&<LessonDraft key={station.id} station={station} teacher={currentUser?.id==='teacher-demo'?'':currentUser?.name||''} onOpen={()=>openStation(station,1)}/>}
  </>:<ClassTasks key={currentUser?.id} demo={currentUser?.id==='teacher-demo'}/>}
 </section>;
}
