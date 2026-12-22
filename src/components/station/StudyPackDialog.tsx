import React,{useEffect,useRef,useState} from 'react';
import type {Station} from '../../types';
import {createStudyPack,type StudyPack} from '../../services/StationStudyPack';
import {stage1Narration} from './stage1Narration';
import {LessonOverlay} from '../common/LessonOverlay';

export function StudyPackDialog({station,onClose}:{station:Station;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const active=useRef<AbortController|null>(null);
  const blobUrl=useRef('');
  const [includeMedia,setIncludeMedia]=useState(true);
  const [busy,setBusy]=useState(false);
  const [done,setDone]=useState(0);
  const [pack,setPack]=useState<StudyPack|null>(null);
  const [url,setUrl]=useState('');
  const [error,setError]=useState('');
  useEffect(()=>{
    const element=dialog.current;
    const previous=document.activeElement as HTMLElement|null;
    if(element&&!element.open){try{element.showModal();}catch{element.setAttribute('open','');}}
    element?.querySelector<HTMLElement>('button')?.focus({preventScroll:true});
    const keydown=(event:KeyboardEvent)=>{
      if(event.key==='Escape'){event.preventDefault();onClose();}
      if(event.key==='Tab'){
        const controls=Array.from(element?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),a[href]')||[]);
        const first=controls[0],last=controls.at(-1);
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
      }
    };
    document.addEventListener('keydown',keydown);
    return ()=>{document.removeEventListener('keydown',keydown);active.current?.abort();if(blobUrl.current)URL.revokeObjectURL(blobUrl.current);if(element?.open){if(typeof element.close==='function')element.close();else element.removeAttribute('open');}if(previous?.isConnected)previous.focus({preventScroll:true});};
  },[]);
  const prepare=async()=>{
    if(active.current)return;
    setBusy(true);setDone(0);setPack(null);setError('');setUrl('');
    if(blobUrl.current){URL.revokeObjectURL(blobUrl.current);blobUrl.current='';}
    const controller=new AbortController();active.current=controller;
    try{
      const result=await createStudyPack(station,{includeMedia,origin:window.location.origin,recording:point=>stage1Narration(station,point,'vi'),signal:controller.signal,onProgress:setDone});
      if(controller.signal.aborted)return;
      blobUrl.current=URL.createObjectURL(new Blob([result.html],{type:'text/html;charset=utf-8'}));
      setUrl(blobUrl.current);setPack(result);
    }catch{if(!controller.signal.aborted)setError('Chưa tạo được tệp. Em hãy thử bản chỉ có chữ hoặc nhờ thầy cô hỗ trợ.');}
    finally{active.current=null;if(!controller.signal.aborted)setBusy(false);}
  };
  return <LessonOverlay><div className="fixed inset-0 z-[100] bg-slate-950/65"><dialog ref={dialog} onCancel={event=>{event.preventDefault();onClose();}} role="dialog" aria-modal="true" aria-labelledby="study-pack-title" className="fixed inset-0 m-auto w-[92vw] max-w-md max-h-[85vh] overflow-y-auto rounded-2xl border-2 border-amber-300 bg-white p-4 text-slate-900 shadow-2xl backdrop:bg-slate-950/65 sm:p-5">
    <div className="flex items-start justify-between gap-2"><h2 id="study-pack-title" className="text-lg font-black text-sky-950">Học liệu ngoại tuyến</h2><button type="button" aria-label="Đóng học liệu ngoại tuyến" className="min-h-11 min-w-11 rounded-xl bg-slate-100 font-bold" onClick={onClose}>✕</button></div>
    <p className="mt-2 font-bold">{station.titleVi} · {station.hotspots.length} điểm khám phá</p>
    <p className="mt-2 text-sm leading-relaxed">Tải tệp đọc, nghe và in khi không có mạng. Không gồm trò chơi hay tiến độ học tập.</p>
    <label className="mt-4 flex min-h-11 items-start gap-3 rounded-xl bg-sky-50 p-3 text-sm"><input type="checkbox" checked={includeMedia} disabled={busy} onChange={event=>{setIncludeMedia(event.target.checked);setPack(null);setUrl('');}} className="mt-1 h-5 w-5 shrink-0"/><span><strong>Kèm ảnh đủ quyền và thuyết minh có sẵn</strong><span className="mt-1 block text-xs">Bỏ chọn để tạo bản chữ nhanh khi mạng yếu. Tệp không nhúng ảnh chỉ cho phép liên kết.</span></span></label>
    {!pack&&<button type="button" disabled={busy} onClick={()=>void prepare()} className="mt-4 min-h-12 w-full rounded-xl bg-sky-700 px-4 py-2 font-bold text-white disabled:bg-slate-400">{busy?'Đang tạo học liệu…':'Tạo học liệu'}</button>}
    {busy&&<div className="mt-3" role="status"><progress value={done} max={Math.max(1,station.hotspots.length)} className="w-full"/><p className="text-sm">Đã chuẩn bị {done}/{station.hotspots.length} điểm. Có thể đóng để hủy.</p></div>}
    {error&&<p role="alert" className="mt-3 text-sm font-bold text-rose-800">{error}</p>}
    {pack&&url&&<div className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 p-3"><p role="status" className="text-sm font-bold text-emerald-950">Tệp có {pack.pointCount} điểm, {pack.photoCount} ảnh và {pack.audioCount} thuyết minh.</p><a href={url} download={pack.filename} className="mt-3 flex min-h-12 items-center justify-center rounded-xl bg-emerald-700 px-3 py-2 text-center font-bold text-white">Tải file HTML</a><p className="mt-2 text-xs text-emerald-950">Mở tệp đã tải trong trình duyệt hoặc ứng dụng Tệp trên điện thoại. Chỉ các nội dung đã kèm mới dùng được ngoại tuyến.</p></div>}
  </dialog></div></LessonOverlay>;
}
