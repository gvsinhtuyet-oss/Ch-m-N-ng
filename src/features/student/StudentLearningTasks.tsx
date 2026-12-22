import React,{useEffect,useRef,useState} from 'react';
import type {Station,Student} from '../../types';
import {classLearningTasks,type ClassLearningTask} from '../../services/ClassLearningTasks';
import {progressService} from '../../services/ProgressService';
import {journeyCompleted} from '../stations/stageAccess';

/** Device uses the existing managed code; no polling, no writes, no new login. */
export function StudentLearningTasks({student,stations,onOpen}:{student:Student;stations:Station[];onOpen:(station:Station)=>void}){
 const [tasks,setTasks]=useState<ClassLearningTask[]|null>(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const active=useRef(true);
 useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
 async function load(){
  if(busy)return;
  setBusy(true);setError('');setTasks(null);
  try{
   const saved=JSON.parse(localStorage.getItem('cham_danang_student_profile_v1')||'null');
   if(saved?.id!==student.id||typeof saved.syncCode!=='string')throw Error('Em cần đăng nhập lại bằng mã thầy cô cấp.');
   const result=await classLearningTasks.student(saved.syncCode);
   if(active.current)setTasks(result);
  }catch(e){if(active.current)setError((e as Error).message);}
  finally{if(active.current)setBusy(false);}
 }
 return <section className="min-w-0 rounded-2xl border border-amber-200 bg-white p-3 sm:p-4" aria-label="Nhiệm vụ thầy cô giao">
  <div className="flex flex-wrap items-center justify-between gap-2">
   <h2 className="font-black text-orange-950">Nhiệm vụ thầy cô giao</h2>
   <button type="button" disabled={busy} className="min-h-11 rounded-xl bg-orange-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50" onClick={()=>void load()}>{busy?'Đang tải…':tasks?'Làm mới nhiệm vụ':'Xem nhiệm vụ'}</button>
  </div>
  {error&&<p role="alert" className="mt-2 break-words text-sm text-rose-800">{error} Em vẫn có thể khám phá các trạm.</p>}
  {tasks&&tasks.length===0&&<p className="mt-2 text-sm text-slate-600">Hiện chưa có nhiệm vụ đang mở.</p>}
  {!!tasks?.length&&<ul className="mt-3 space-y-2">{tasks.map(task=>{
   const station=stations.find(s=>s.id===task.stationId&&s.grade===student.grade);
   if(!station)return null;
   const complete=journeyCompleted(progressService.getStationProgress(student.id,station.id));
   return <li key={task.id} className="min-w-0 rounded-xl border border-sky-100 bg-sky-50 p-3">
    <p className="break-words font-bold text-sky-950">{task.title}</p><p className="mt-1 break-words text-xs font-semibold text-sky-900">{station.titleVi}{task.dueDate?' · Hạn '+task.dueDate.split('-').reverse().join('/'):''}</p>
    <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-800">{task.instructions}</p>
    <p className="mt-2 text-xs text-slate-600">{complete?'Em đã hoàn thành trạm trước đó hoặc trên thiết bị này. Hãy làm theo yêu cầu thầy cô.':'Em có thể tiếp tục theo đúng tiến độ của mình.'}</p>
    <button type="button" onClick={()=>onOpen(station)} className="mt-3 min-h-11 rounded-xl bg-sky-700 px-4 py-2 text-sm font-bold text-white">{complete?'Khám phá lại':'Mở trạm'}</button>
   </li>;
  })}</ul>}
 </section>;
}
