import React,{useEffect,useMemo,useRef,useState} from 'react';
import type {Station} from '../../types';
import {ALL_25_STATIONS} from '../../data/allStations';
import {makeSmartProgram,SMART_PROGRAM_VERSION,storedTeachingChoice,type TeachingProgram,type TeachingMode,type ProgramSlide} from '../../services/TeacherSmartProgram';
import {audioService,type NarrationState} from '../../services/AudioService';
import {stage1Narration} from '../../components/station/stage1Narration';
import {AppFullscreenButton} from '../../components/common/AppFullscreen';
import {InteractiveGeoMap} from '../../components/station/InteractiveGeoMap';

const action='min-h-11 rounded-xl px-4 py-2.5 font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40 disabled:cursor-not-allowed';
const neutral=action+' border border-slate-300 bg-white text-blue-950 hover:bg-sky-50';
const options:{value:TeachingMode;label:string;description:string}[]=[
 {value:'quick',label:'Mở đầu · 3 phút',description:'Một điểm nổi bật mỗi trạm'},
 {value:'theme',label:'Khám phá · 15 phút',description:'Khởi động, khám phá và kết nối'},
 {value:'full',label:'Bài học · 35 phút',description:'Khám phá, vận dụng và đánh giá'},
];
function readChoice(key:string,grade:number){
 try{return storedTeachingChoice(localStorage.getItem(key),ALL_25_STATIONS)||{grade,ids:[],mode:'theme' as TeachingMode};}catch{return {grade,ids:[],mode:'theme' as TeachingMode};}
}

/** Teacher-only: separate class grade from original grade; no student API or writes. */
export function TeacherSmartClassroom({teacherId,initialGrade}:{teacherId:string;initialGrade:number}){
 const key='cham-smart-class-v1:'+teacherId;
 const [choice,setChoice]=useState(()=>readChoice(key,initialGrade));
 const [filter,setFilter]=useState(0);
 const [program,setProgram]=useState<TeachingProgram|null>(null);
 const [error,setError]=useState('');
 const [storageError,setStorageError]=useState(false);
 const startRef=useRef<HTMLButtonElement>(null);
 const openedNative=useRef(false);
 const catalog=ALL_25_STATIONS;
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify({version:SMART_PROGRAM_VERSION,...choice}));}catch{setStorageError(true);}},[key,choice]);
 const selected=catalog.filter(s=>choice.ids.includes(s.id));
 const planned=useMemo(()=>{try{return choice.ids.length?makeSmartProgram(catalog,choice.ids,choice.grade,choice.mode):null;}catch{return null;}},[choice,catalog]);
 const visible=filter?catalog.filter(s=>s.grade===filter):catalog;
 const toggle=(id:string)=>setChoice(c=>({...c,ids:c.ids.includes(id)?c.ids.filter(x=>x!==id):[...c.ids,id]}));
 const begin=()=>{
  try{const result=makeSmartProgram(catalog,choice.ids,choice.grade,choice.mode);setProgram(result);setError('');
   // The CSS full-screen presentation is always available. Native fullscreen
   // is optional and invoked from the teacher's click, including touch devices.
   if(!document.fullscreenElement&&document.documentElement.requestFullscreen)void document.documentElement.requestFullscreen().then(()=>{openedNative.current=true;}).catch(()=>{});
  }catch(e){setError((e as Error).message);}
 };
 const finish=()=>{setProgram(null);if(openedNative.current&&document.fullscreenElement===document.documentElement)void document.exitFullscreen().catch(()=>{});openedNative.current=false;requestAnimationFrame(()=>startRef.current?.focus());};
 return <section aria-label="Dạy ngay theo trạm" className="rounded-2xl border border-sky-200 bg-white p-4 shadow-sm sm:p-6">
  <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
   <div><h2 className="text-xl font-black text-blue-950 sm:text-2xl">Chọn trạm, dạy ngay</h2><p className="mt-1 max-w-2xl text-sm text-slate-600">Chọn lớp đang dạy và các trạm. Hệ thống tự chuẩn bị chương trình từ điểm khám phá hiện có.</p></div>
   <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-950">Bản nghiệm thu · Chưa xuất bản</span>
  </div>
  <div className="rounded-xl bg-sky-50 p-3">
   <label className="block text-sm font-bold text-sky-950" htmlFor="smart-teaching-grade">Lớp đang dạy</label>
   <select id="smart-teaching-grade" value={choice.grade} onChange={e=>setChoice(c=>({...c,grade:Number(e.target.value)}))} className="mt-1 min-h-11 w-full rounded-xl border border-sky-200 bg-white px-3 font-semibold text-slate-900 sm:w-52">
    {[1,2,3,4,5].map(g=><option key={g} value={g}>Khối {g}</option>)}
   </select>
  </div>
  <div className="mt-5 flex flex-wrap items-center justify-between gap-2"><h3 className="font-black text-slate-900">Kho 25 trạm</h3><span role="status" className="text-sm font-bold text-blue-800">Đã chọn {choice.ids.length} trạm</span></div>
  <div className="mt-2 flex flex-wrap gap-2" aria-label="Lọc khối gốc">
   {[0,1,2,3,4,5].map(g=><button key={g} type="button" aria-pressed={filter===g} onClick={()=>setFilter(g)} className={action+(filter===g?' bg-blue-700 text-white':' bg-slate-100 text-slate-800')}>{g?'Khối '+g:'Tất cả'}</button>)}
  </div>
  <div className="mt-3 grid max-h-[45dvh] gap-2 overflow-y-auto overscroll-contain sm:grid-cols-2 xl:grid-cols-3" aria-label="Chọn trạm liên khối">
   {visible.map((s:Station)=><label key={s.id} data-station-id={s.id} className={'flex min-h-[76px] cursor-pointer items-start gap-3 rounded-xl border p-3 '+(choice.ids.includes(s.id)?'border-blue-600 bg-blue-50':'border-slate-200 bg-white hover:bg-sky-50')}>
    <input type="checkbox" checked={choice.ids.includes(s.id)} onChange={()=>toggle(s.id)} className="mt-1 h-5 w-5 shrink-0 accent-blue-700"/>
    <span className="min-w-0"><strong className="block break-words text-sm leading-5 text-blue-950">{s.titleVi}</strong><span className="mt-1 block text-xs font-medium text-slate-600">Khối gốc {s.grade} · {s.hotspots.length} điểm khám phá</span></span>
   </label>)}
  </div>
  {selected.length>0&&<div className="mt-3 flex flex-wrap gap-2" aria-label="Các trạm đã chọn">{selected.map(s=><button type="button" key={s.id} onClick={()=>toggle(s.id)} className="min-h-10 rounded-full border border-sky-200 bg-sky-50 px-3 text-xs font-semibold text-blue-900" aria-label={'Bỏ chọn '+s.titleVi}>{s.titleVi} ×</button>)}</div>}
  <fieldset className="mt-5"><legend className="mb-2 font-black text-slate-900">Hình thức dạy</legend>
   <div className="grid gap-2 sm:grid-cols-3">{options.map(o=><label key={o.value} className={'flex cursor-pointer items-start gap-2 rounded-xl border p-3 '+(choice.mode===o.value?'border-blue-600 bg-blue-50':'border-slate-200')}>
    <input type="radio" name="smart-mode" checked={choice.mode===o.value} onChange={()=>setChoice(c=>({...c,mode:o.value}))} className="mt-1 h-4 w-4 accent-blue-700"/><span><strong className="block text-sm text-blue-950">{o.label}</strong><span className="block text-xs text-slate-600">{o.description}</span></span>
   </label>)}</div>
  </fieldset>
  {planned&&<div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
   <strong className="text-blue-950">{planned.title}</strong><p>{planned.slides.length} hoạt động · {planned.suggestedMinutes} phút gợi ý · {planned.stationIds.length} trạm</p>
   {planned.warning&&<p role="status" className="mt-2 text-amber-900">{planned.warning}</p>}
   <p className="mt-1 text-xs text-slate-600">Học liệu bản nghiệm thu; ảnh chưa xác minh quyền sử dụng sẽ không được chiếu. Các nguồn đã xác minh nhưng chưa tải chỉ hiển thị dưới dạng liên kết.</p>
  </div>}
  {storageError&&<p className="mt-2 text-sm text-amber-800">Thiết bị không lưu được lựa chọn; vẫn có thể dạy trong phiên hiện tại.</p>}
  {error&&<p role="alert" className="mt-2 text-sm text-rose-800">{error}</p>}
  <button ref={startRef} type="button" onClick={begin} disabled={!choice.ids.length||!planned} className={action+' mt-4 w-full bg-blue-700 text-white hover:bg-blue-800 sm:w-auto'}>▶ DẠY NGAY</button>
  {program&&<SmartPresentation program={program} onExit={finish}/>}
 </section>;
}

function PhotoView({slide}:{slide:ProgramSlide}){
 const [index,setIndex]=useState(0);
 const [failed,setFailed]=useState<string[]>([]);
 const [large,setLarge]=useState(false);
 const photo=slide.photos[index];
 const broken=photo&&failed.includes(photo.src);
 return <div className="min-w-0 space-y-3">
  {photo&&!broken?<figure className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-900">
   <button type="button" onClick={()=>setLarge(x=>!x)} className="block w-full text-left" aria-label={large?'Thu nhỏ ảnh':'Phóng lớn ảnh'} aria-pressed={large}>
    <img src={photo.src} alt={photo.caption} onError={()=>setFailed(old=>[...old,photo.src])} className={'w-full object-contain '+(large?'max-h-[80dvh]':'max-h-[54dvh]')} />
   </button>
   <figcaption className="p-3 text-sm"><p>{photo.caption}</p><p className="mt-1 break-words text-xs text-slate-300">{photo.author} · {photo.date} · {photo.license} · {photo.changes}. <a className="underline" href={photo.sourceUrl} target="_blank" rel="noreferrer noopener">Nguồn ảnh</a>{photo.licenseUrl&&<> · <a href={photo.licenseUrl} className="underline" target="_blank" rel="noopener noreferrer">Giấy phép</a></>}</p></figcaption>
  </figure>:<div role="status" className="rounded-xl border border-amber-300 bg-amber-950/40 p-4 text-amber-100">{broken?'Ảnh không tải được. Tiếp tục với nội dung và câu hỏi bên cạnh.':'Điểm này chưa có ảnh cục bộ đủ hồ sơ quyền sử dụng. Tiếp tục bằng nội dung đã chuẩn bị, không thay ảnh sai địa danh.'}</div>}
  {slide.photos.length>1&&<div className="flex flex-wrap gap-2" aria-label="Bộ ảnh điểm khám phá">{slide.photos.map((p,i)=><button type="button" key={p.src} onClick={()=>{setIndex(i);setLarge(false);}} aria-pressed={index===i} className={action+(index===i?' bg-amber-300 text-slate-950':' bg-slate-800 text-white')}>Ảnh {i+1}</button>)}</div>}
  {slide.sourceCandidates.length>0&&<details className="rounded-xl bg-slate-800 p-3"><summary className="cursor-pointer text-sm font-bold">Ảnh thực tế đã tìm nguồn và giấy phép · chưa tải vào kho</summary>{slide.sourceCandidates.map(p=><p key={p.sourceUrl} className="mt-2 text-sm"><a className="font-bold underline" href={p.sourceUrl} target="_blank" rel="noopener noreferrer">{p.caption}</a> · {p.author} · {p.date} · <a className="underline" href={p.licenseUrl} target="_blank" rel="noopener noreferrer">{p.license}</a></p>)}</details>}
 </div>;
}

function SmartPresentation({program,onExit}:{program:TeachingProgram;onExit:()=>void}){
 const [index,setIndex]=useState(0);
 const [location,setLocation]=useState(0);
 const [answers,setAnswers]=useState<Record<string,string>>({});
 const [revealed,setRevealed]=useState<Record<string,boolean>>({});
 const [audio,setAudio]=useState<NarrationState>('idle');
 const [audioError,setAudioError]=useState('');
 const [mapOpen,setMapOpen]=useState(false);
 const [online,setOnline]=useState(typeof navigator==='undefined'||navigator.onLine);
 const dialog=useRef<HTMLDivElement>(null);
 const scroll=useRef<HTMLDivElement>(null);
 const slide=program.slides[index];
 const stop=()=>{audioService.stopNarration();setAudioError('');};
 const move=(newIndex:number)=>{stop();setIndex(Math.max(0,Math.min(program.slides.length-1,newIndex)));scroll.current?.scrollTo(0,0);};
 useEffect(()=>{dialog.current?.focus();const sub=audioService.subscribeState(setAudio);const handle=()=>setOnline(navigator.onLine);window.addEventListener('online',handle);window.addEventListener('offline',handle);return()=>{sub();audioService.stopNarration();window.removeEventListener('online',handle);window.removeEventListener('offline',handle);};},[]);
 const replay=()=>{
  setAudioError('');
  const error=()=>setAudioError('Không phát được thuyết minh. Có thể đọc phần lời dẫn trên màn hình.');
  const recorded=slide.station&&slide.point&&slide.body===slide.point.narrationVi?stage1Narration(slide.station,slide.point,'vi'):undefined;
  if(recorded)audioService.playRecordedNarration(recorded,undefined,error);
  else audioService.speakNarration(slide.body,'vi-VN',undefined,error);
 };
 const close=()=>{stop();onExit();};
 return <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Trình chiếu dạy ngay" className="fixed inset-0 z-[100] flex h-[100dvh] min-h-0 flex-col bg-slate-950 text-white outline-none" onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();close();}else if(e.key==='ArrowRight'&&e.target===dialog.current)move(index+1);else if(e.key==='ArrowLeft'&&e.target===dialog.current)move(index-1);}}>
  <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-700 px-3 py-2 sm:px-6 sm:py-3">
   <div className="min-w-0"><p className="text-xs text-amber-200">Khối đang dạy {program.grade} · Bản nghiệm thu {program.version}</p><p className="text-sm font-bold">{index+1}/{program.slides.length} hoạt động · {program.title}</p></div>
   <div className="flex flex-wrap gap-2"><AppFullscreenButton className="min-h-11 rounded-xl bg-slate-800 px-3 py-2 text-sm text-white"/><button type="button" onClick={close} className={action+' bg-rose-700 text-white'}>Kết thúc</button></div>
  </header>
  <div ref={scroll} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-6 lg:px-10">
   <div className="mx-auto max-w-[1500px] space-y-4">
    <div><p className="text-sm font-bold text-amber-300">{slide.stationTitle?slide.stationTitle+' · Khối gốc '+slide.originalGrade:slide.kind==='opening'?'Khởi động':slide.kind==='summary'?'Tổng kết':'Liên hệ'}</p><h2 className="mt-1 break-words text-2xl font-black leading-tight sm:text-4xl">{slide.title}</h2></div>
    {program.locations.length>0&&<section hidden={slide.kind!=='opening'} className="space-y-3 rounded-xl bg-slate-900 p-3"><h3 className="text-lg font-bold">Xác định địa danh</h3>
      <div className="flex flex-wrap gap-2">{program.locations.map((p,i)=><button key={p.stationId+':'+p.name} type="button" onClick={()=>{setLocation(i);setMapOpen(true);}} aria-pressed={mapOpen&&i===location} className={action+(mapOpen&&i===location?' bg-amber-300 text-slate-950':' bg-slate-700 text-white')}>📍 {p.name}</button>)}</div>
      {mapOpen&&online?<InteractiveGeoMap points={program.locations} selected={location} onSelect={setLocation}/>:<p className="text-sm text-slate-300">{online?'Chọn địa danh để mở bản đồ trong bài.':'Mất kết nối: bản đồ trực tuyến chưa khả dụng; giữ tên và vị trí tham khảo của từng địa danh.'}</p>}
      {mapOpen&&program.locations[location]&&<p className="text-xs text-slate-300">{program.locations[location].description} · Tọa độ tham khảo {program.locations[location].lat.toFixed(3)}, {program.locations[location].lon.toFixed(3)}</p>}
    </section>}
    <div className={slide.kind==='point'?'grid items-start gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]':'space-y-4'}>
     {slide.kind==='point'&&<PhotoView key={slide.id} slide={slide}/>}
     <section className="min-w-0 space-y-4">
      {program.mode==='full'&&slide.point&&slide.station&&<p className="rounded-xl bg-slate-800 p-3 text-sm text-slate-200"><strong>Mục tiêu: </strong>{slide.station.pedagogyGoals.knowGoalVi}</p>}
      <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-slate-100 sm:text-xl">{slide.body}</p>
      <div className="rounded-2xl border border-amber-400/50 bg-slate-900 p-4">
       <p className="mb-3 text-lg font-black text-amber-300 sm:text-xl">{slide.prompt}</p>
       {slide.options?.map(o=><button type="button" key={o.id} aria-pressed={answers[slide.id]===o.id} onClick={()=>setAnswers(a=>({...a,[slide.id]:o.id}))} className={action+' mb-2 block w-full break-words text-left '+(answers[slide.id]===o.id?(o.isCorrect?'bg-emerald-800 text-white':'bg-rose-900 text-white'):'bg-slate-800 text-white hover:bg-slate-700')}>{o.textVi}</button>)}
       {slide.options&&answers[slide.id]&&<p role="status" className="text-sm">{slide.options.find(o=>o.id===answers[slide.id])?.isCorrect?'Chính xác!':'Chưa đúng, hãy quan sát và thử lại.'}</p>}
       {slide.answer&&<button type="button" onClick={()=>setRevealed(a=>({...a,[slide.id]:!a[slide.id]}))} className={action+' mt-2 bg-amber-300 text-slate-950'}>{revealed[slide.id]?'Ẩn gợi ý':'Hiện gợi ý'}</button>}
       {revealed[slide.id]&&<p className="mt-3 text-emerald-200">{slide.answer}</p>}
      </div>
      {!!slide.sources.length&&<details className="rounded-xl bg-slate-800 p-3"><summary className="text-sm font-semibold">Nguồn nội dung</summary>{slide.sources.map((s,i)=><p key={i} className="mt-2 break-words text-xs text-slate-200">{/^https:\/\//i.test(s)?<a className="underline" href={s} target="_blank" rel="noopener noreferrer">{s}</a>:s}</p>)}</details>}
     </section>
    </div>
    {audioError&&<p role="alert" className="text-sm text-amber-200">{audioError}</p>}
   </div>
  </div>
  <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-700 bg-slate-900 p-3 sm:px-6">
   <button type="button" disabled={index===0} onClick={()=>move(index-1)} className={action+' bg-white text-slate-950'}>← Trước</button>
   <div className="flex flex-wrap gap-2">
    <button type="button" onClick={replay} className={action+' bg-sky-700 text-white'}>{audio==='idle'?'Nghe lời dẫn':'Phát lại'}</button>
    <button type="button" disabled={audio==='idle'} onClick={()=>audio==='paused'?audioService.resumeNarration():audioService.pauseNarration()} className={action+' bg-slate-700 text-white'}>{audio==='paused'?'Tiếp tục nghe':'Tạm dừng'}</button>
   </div>
   <button type="button" onClick={()=>index+1===program.slides.length?close():move(index+1)} className={action+' bg-amber-300 text-slate-950'}>{index+1===program.slides.length?'Hoàn thành':'Tiếp theo →'}</button>
  </footer>
 </div>;
}
