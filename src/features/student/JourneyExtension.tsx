import React, {useEffect, useRef, useState} from 'react';
import {BookOpen, ChevronLeft, ChevronRight, ArrowRight, Maximize2, Minimize2, Volume2, Pause, X, Sprout, CircleDot, Layers, Shirt, CheckCircle2} from 'lucide-react';
import {GRADE4_MA_CHAU_EXTENSION as lesson} from '../../data/grade4ExtensionContent';
import {LearningMediaCredit} from '../../components/LearningMediaCredit';
import {audioService, type NarrationState} from '../../services/AudioService';
import './JourneyExtension.css';

const photo='/learning/grade45/photos/ma-chau.webp';
const brief='Mã Châu là làng nghề tơ lụa của đất Quảng. Từ kén tằm, người thợ tạo sợi và dệt thành lụa.';
const overviewFacts=['Tơ được lấy từ kén tằm.','Sợi dọc, sợi ngang đan thành vải.','Giữ nghề là quý công sức người thợ.'];
const steps=[{label:'Nuôi tằm',Icon:Sprout},{label:'Ươm tơ',Icon:CircleDot},{label:'Dệt lụa',Icon:Layers},{label:'Sản phẩm',Icon:Shirt}];
const tabs=[{id:'overview',label:'Khám phá'},{id:'details',label:'Tìm hiểu thêm'},{id:'quiz',label:'Thử tài'}] as const;
type Tab=typeof tabs[number]['id'];

/** Optional material, entirely separate from station progress and rewards. */
export function JourneyExtension(){
 const [open,setOpen]=useState(false);
 const launcher=useRef<HTMLButtonElement>(null);
 const dialog=useRef<HTMLDialogElement>(null);
 const body=useRef<HTMLDivElement>(null);
 const [tab,setTab]=useState<Tab>('overview');
 const [pointIndex,setPointIndex]=useState(0);
 const [questionIndex,setQuestionIndex]=useState(0);
 const [answers,setAnswers]=useState<Record<number,number>>({});
 const [zoom,setZoom]=useState(false);
 const [photoFailed,setPhotoFailed]=useState(false);
 const [audio,setAudio]=useState<NarrationState>('idle');
 const [audioError,setAudioError]=useState('');
 useEffect(()=>{
   if(!open)return;
   const el=dialog.current;
   if(!el)return;
   if(!el.open)el.showModal();
   const unsubscribe=audioService.subscribeState(setAudio);
   return()=>{unsubscribe();audioService.stopNarration();if(el.open)el.close();};
 },[open]);
 const stop=()=>{audioService.stopNarration();setAudioError('');};
 const resetScroll=()=>body.current?.scrollTo({top:0});
 const selectTab=(next:Tab)=>{stop();setZoom(false);setTab(next);resetScroll();};
 const close=()=>{stop();dialog.current?.close();setOpen(false);requestAnimationFrame(()=>launcher.current?.focus({preventScroll:true}));};
 const start=()=>{setTab('overview');setPointIndex(0);setQuestionIndex(0);setAnswers({});setZoom(false);setAudioError('');setOpen(true);};
 const speak=(text:string)=>{
   setAudioError('');
   if(audio==='playing'){audioService.pauseNarration();return;}
   if(audio==='paused'){audioService.resumeNarration();return;}
   audioService.speakNarration(text,'vi-VN',undefined,()=>setAudioError('Không phát được lời dẫn. Em có thể đọc nội dung trên màn hình.'));
 };
 const audioButton=(text:string)=><button type="button" className="extension-secondary" onClick={()=>speak(text)}>{audio==='playing'?<Pause size={17}/>:<Volume2 size={17}/>} {audio==='playing'?'Tạm dừng':audio==='paused'?'Nghe tiếp':'Nghe lời dẫn'}</button>;
 const question=lesson.questions[questionIndex];
 const renderQuestion=(index:number,compact=false)=>{
   const q=lesson.questions[index],selected=answers[index];
   return <div className={'extension-question'+(compact?' extension-question-compact':'')}>
    {compact&&<p className="extension-kicker">Em thử tài</p>}
    <h3>{q.text}</h3>
    <div className="extension-answers">{q.answers.map((answer,i)=><button key={answer} type="button" aria-pressed={selected===i} data-answer-index={i} data-correct={selected===i?i===0:undefined} onClick={()=>setAnswers(previous=>({...previous,[index]:i}))}>{answer}</button>)}</div>
    {selected!==undefined&&<p role="status" className={'extension-feedback '+(selected===0?'is-correct':'is-retry')}>{selected===0?'Chính xác! Em làm rất tốt.':'Chưa chính xác. '+q.hint}</p>}
   </div>;
 };
 return <>
   <section className="journey-extension extension-launcher" aria-label="Học liệu mở rộng">
    <div className="extension-launcher-symbol"><BookOpen size={23} aria-hidden="true"/></div>
    <div className="extension-launcher-text"><p>Khám phá thêm</p><h2>{lesson.title}</h2><span>Học liệu tự chọn · Không tính tiến độ hộ chiếu</span></div>
    <button ref={launcher} type="button" className="extension-primary" onClick={start} aria-haspopup="dialog">Khám phá <ArrowRight size={17} aria-hidden="true"/></button>
   </section>
   {open&&<dialog ref={dialog} className="extension-dialog" aria-labelledby="extension-title" onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===e.currentTarget)close();}}>
    <div className="extension-shell">
     <header className="extension-header">
      <div><p className="extension-kicker">Khám phá thêm · Khối 4</p><h2 id="extension-title">{lesson.title}</h2></div>
      <button type="button" className="extension-close" aria-label="Đóng học liệu mở rộng" onClick={close} autoFocus><X size={21}/></button>
     </header>
     <nav className="extension-tabs" aria-label="Nội dung học liệu">{tabs.map(item=><button type="button" key={item.id} aria-pressed={tab===item.id} onClick={()=>selectTab(item.id)}>{item.label}</button>)}</nav>
     <div ref={body} className="extension-body" data-extension-page={tab} tabIndex={0} aria-label="Nội dung khám phá">
      {tab==='overview'&&<>
       <div className={'extension-overview-grid'+(zoom?' extension-zoom':'')}>
        <figure className="extension-figure">
         <button type="button" className="extension-image-button" onClick={()=>setZoom(v=>!v)} aria-label={zoom?'Thu nhỏ ảnh':'Phóng lớn ảnh'} aria-pressed={zoom} disabled={photoFailed}>
          {!photoFailed?<img src={photo} alt="Sản phẩm lụa Mã Châu" onError={()=>setPhotoFailed(true)}/>:<span>Ảnh chưa tải được</span>}
          {!photoFailed&&<span className="extension-zoom-icon">{zoom?<Minimize2 size={18}/>:<Maximize2 size={18}/>}</span>}
         </button>
         <figcaption>Ảnh sản phẩm lụa <details className="extension-credit"><summary>Nguồn ảnh</summary><LearningMediaCredit src={photo}/></details></figcaption>
        </figure>
        <section className="extension-facts">
         <h3>Em khám phá</h3>
         <p>{brief}</p>
         <h4>Điều em cần nhớ</h4>
         <ul>{overviewFacts.map(fact=><li key={fact}><CheckCircle2 size={16} aria-hidden="true"/><span>{fact}</span></li>)}</ul>
         {audioButton(brief+' '+overviewFacts.join(' '))}
        </section>
       </div>
       <section className="extension-process" aria-label="Sơ đồ khái quát hành trình làm lụa">
        <h3>Từ sợi tơ đến tấm lụa <span>· Sơ đồ minh họa</span></h3>
        <div className="extension-process-steps">{steps.map(({label,Icon},i)=><React.Fragment key={label}><div><Icon size={24} aria-hidden="true"/><span>{label}</span></div>{i<steps.length-1&&<ArrowRight className="extension-process-arrow" size={16} aria-hidden="true"/>}</React.Fragment>)}</div>
       </section>
       {renderQuestion(0,true)}
      </>}
      {tab==='details'&&<section className="extension-detail">
       <div className="extension-page-top"><p className="extension-kicker">Điểm khám phá {pointIndex+1}/{lesson.points.length}</p><span>{lesson.subtitle}</span></div>
       <h3>{lesson.points[pointIndex].title}</h3>
       <p className="extension-narration">{lesson.points[pointIndex].narration}</p>
       <p className="extension-fact-note"><strong>Cần nhớ:</strong> {lesson.points[pointIndex].fact}</p>
       {audioButton(lesson.points[pointIndex].narration)}
       <details className="extension-content-credit"><summary>Nguồn nội dung</summary>{lesson.sources.map(source=><p key={source}><a href={source} target="_blank" rel="noopener noreferrer">{source}</a></p>)}</details>
       <div className="extension-pagination">
        <button type="button" className="extension-secondary" disabled={pointIndex===0} onClick={()=>{stop();setPointIndex(v=>v-1);resetScroll();}}><ChevronLeft size={18}/> Trước</button>
        <span>{pointIndex+1}/{lesson.points.length}</span>
        <button type="button" className="extension-primary" onClick={()=>{if(pointIndex===lesson.points.length-1){selectTab('quiz');return;}stop();setPointIndex(v=>v+1);resetScroll();}}>{pointIndex===lesson.points.length-1?'Thử tài':'Tiếp theo'} <ChevronRight size={18}/></button>
       </div>
      </section>}
      {tab==='quiz'&&<section className="extension-quiz">
       <div className="extension-page-top"><p className="extension-kicker">Câu hỏi {questionIndex+1}/{lesson.questions.length}</p><span>Không tính điểm hành trình</span></div>
       {renderQuestion(questionIndex)}
       <details className="extension-content-credit" key={questionIndex}><summary>Gợi ý của cô</summary><p>{question.hint}</p></details>
       <div className="extension-pagination">
        <button type="button" className="extension-secondary" disabled={questionIndex===0} onClick={()=>{setQuestionIndex(v=>v-1);resetScroll();}}><ChevronLeft size={18}/> Trước</button>
        <span>{questionIndex+1}/{lesson.questions.length}</span>
        <button type="button" className="extension-primary" onClick={()=>{if(questionIndex===lesson.questions.length-1){close();return;}setQuestionIndex(v=>v+1);resetScroll();}}>{questionIndex===lesson.questions.length-1?'Kết thúc':'Tiếp theo'} <ChevronRight size={18}/></button>
       </div>
      </section>}
      {audioError&&<p role="alert" className="extension-audio-error">{audioError}</p>}
     </div>
     <footer className="extension-footer"><span>Học liệu tự chọn, không tính vào hộ chiếu.</span><button type="button" className="extension-secondary" onClick={close}>Về hành trình <ArrowRight size={15}/></button></footer>
    </div>
   </dialog>}
 </>;
}
