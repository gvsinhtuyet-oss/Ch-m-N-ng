import {shelves,pictures} from './quickNames';
import {questionsFor,sourceLabel,sources} from './knowledge';
import React, {useEffect, useRef, useState} from 'react';
import {ALL_25_STATIONS} from '../../data/allStations';
import {LearningImage} from '../LearningImage';
import {LessonOverlay} from '../common/LessonOverlay';
import {audioService} from '../../services/AudioService';
import {connections, places, themes} from './discovery';

export function StationExtra({id}:{id:string}) {
  const [open,setOpen] = useState(false);
  if (!themes[id]) return null;
  return <>
    <button type="button" aria-haspopup="dialog" className="rounded-xl bg-cyan-100 px-3 py-2 text-sm font-bold text-cyan-950"
      onClick={()=>{audioService.stopNarration(); setOpen(true);}}>
      {id==='g3-station-1'?'🌊 Khám phá thêm về biển':'🔎 Khám phá thêm'}
    </button>
    {open && <LessonOverlay><DiscoveryPanel id={id} close={()=>setOpen(false)}/></LessonOverlay>}
  </>;
}

export function DiscoveryPanel({id, close}:{id:string; close:()=>void}) {
  const modal = useRef<HTMLDialogElement>(null);
  const [active,select] = useState(0);
  const [reading,setReading] = useState(false);
  const [message,notify] = useState('');
  const [hint,reveal] = useState(false);
  const [question, explanation, task] = themes[id];
  const beaches = id==='g3-station-1'?places:[];
  const related = connections(id,ALL_25_STATIONS);
  const deck = questionsFor(id);
  const [index,choose] = useState(0);
  const card = deck[index];
  const groups = shelves[id] || [];
  const [group,setGroup] = useState(0);
  const [photo,setPhoto] = useState('');
  const labels = [...beaches.map(p=>p[0]),'Em thắc mắc','Có liên quan','Em kể nhé','10 câu hỏi']
    .map((label,i)=>({label,i}));
  if (groups.length) labels.unshift({label:'Tên và ảnh',i:beaches.length+4});
  const beach = beaches[active];
  const page = active-beaches.length;
  const stop = () => {audioService.stopNarration(); setReading(false); notify('');};
  const read = (item?:string) => {
    notify('');
    if (reading && !item) { audioService.stopNarration(); setReading(false); return; }
    const text = item || (page===4 ? groups[group][1].join('. ') : page===3 ? card.q+' '+card.a : beach ? [beach[0],beach[1],beach[2],hint?beach[3]:''].join('. ')
      : page===0 ? question+' '+explanation
      : page===1 ? related.map(p=>p.label+'. '+p.keyFactVi).join(' ') : task);
    setReading(true);
    audioService.speakNarration(text,'vi-VN',()=>setReading(false),reason=>{
      setReading(false);
      notify(reason==='muted'?'Em bật âm thanh trong ứng dụng nhé!':'Thiết bị chưa đọc được. Em xem chữ trên thẻ nhé!');
    });
  };
  useEffect(()=>{
    const dialog = modal.current!;
    const last = document.activeElement;
    if (typeof dialog.showModal==='function') dialog.showModal();
    else { dialog.setAttribute('open',''); dialog.focus(); }
    return ()=>{
      audioService.stopNarration();
      dialog.removeAttribute('open');
      if(last instanceof HTMLElement) last.focus();
    };
  },[]);
  return <dialog ref={modal} tabIndex={-1} aria-label="Khám phá thêm" onCancel={close}
    className="backdrop:bg-slate-900/50" style={{position:'fixed',inset:0,zIndex:99999,boxSizing:'border-box',margin:'auto',width:'92vw',maxWidth:540,maxHeight:'85vh',padding:0,border:0,borderRadius:20,color:'#123e54',background:'#f4fcff',overflow:'auto',overscrollBehavior:'contain'}}>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',position:'sticky',top:0,zIndex:1,padding:'4px 16px',background:'#075e75',color:'white'}}>
      <strong>Khám phá thêm</strong><button type="button" style={{minHeight:44}} onClick={close}>Đóng ✕</button>
    </div>
    <div style={{padding:14,lineHeight:1.55,overflowWrap:'anywhere'}}>
      <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:12}}>
        {labels.map(({label,i})=><button type="button" key={label} aria-pressed={i===active}
          style={{fontSize:14,minHeight:44,padding:'6px 10px',borderRadius:20,background:i===active?'#075e75':'#d4f3fa',color:i===active?'white':'#16405a'}}
          onClick={()=>{audioService.stopNarration(); setReading(false); notify(''); select(i); reveal(false)}}>{label}</button>)}
      </div>
      <button type="button" onClick={()=>read()} style={{minHeight:44,color:'#075e75',fontWeight:700}}>
        {reading?'■ Dừng đọc':'🔊 Nghe nội dung'}
      </button>
      {message && <p role="status">{message}</p>}
      <section aria-live="polite" key={active}>
        {beach && <>
          <strong>{beach[0]}</strong><p>{beach[1]}</p>
          <div style={{background:'#fff2cc',padding:12,borderRadius:14,margin:'12px 0'}}>
            <b>Thử tài</b><p>{beach[2]}</p>
            {hint?<p>💡 {beach[3]}</p>:<button type="button" style={{minHeight:44,textDecoration:'underline'}} onClick={()=>reveal(true)}>Xem gợi ý</button>}
          </div>
        </>}
        {page===4 && <QuickGallery id={id} group={group} photo={photo}
          switchGroup={i=>{stop();setGroup(i);setPhoto('');}}
          pick={name=>{setPhoto(name);read(name);}}/>}
        {page===3 && card && <QuestionCard card={card} index={index} total={deck.length} choose={next=>{
          audioService.stopNarration(); setReading(false); notify(''); choose(next);
        }}/>}
        {page===0 && <><strong>{question}</strong><p>{explanation}</p></>}
        {page===1 && related.map(p=><article key={p.ref} style={{background:'white',padding:12,borderRadius:14,marginBottom:12}}>
          <strong>{p.label}</strong>
          {p.image && <LearningImage src={p.image} alt={p.label} loading="lazy" honestFallback style={{width:'100%',maxHeight:180,objectFit:'contain'}}/>}
          <p>{p.keyFactVi}</p>
        </article>)}
        {page===2 && <><strong>{task}</strong><p>{id.startsWith('g1-')?'Em có thể nói cho bạn nghe hoặc vẽ nhé!':'Em hãy chia sẻ với bạn rồi lắng nghe xem bạn có ý tưởng nào khác nhé!'}</p></>}
      </section>
    </div>
  </dialog>;
}

export function moveIndex(index:number,step:number,total:number) {
  return (index+step+total)%total;
}

export function QuestionCard({card,index,total,choose}:{
  card:ReturnType<typeof questionsFor>[number]; index:number; total:number; choose:(next:number)=>void
}) {
  return <article>
          <div style={{fontSize:14,color:'#126659',fontWeight:700}}>
            {index<5?'Tìm hiểu':'Khám phá thêm'} · {index+1}/{total}
          </div>
          <strong>{card.q}</strong>
          <p style={{marginTop:8}}>{card.a}</p>
          <div style={{display:'flex',justifyContent:'space-between',gap:8,marginTop:12}}>
            {[-1,1].map(step=><button type="button" key={step}
              style={{minHeight:44,padding:'6px 12px',background:'#075e75',color:'white',borderRadius:12}}
              onClick={()=>{
                choose(moveIndex(index,step,total));
              }}>{step<0?'‹ Câu trước':'Câu tiếp ›'}</button>)}
          </div>
          <details key={index} style={{marginTop:10,fontSize:14}}>
            <summary style={{cursor:'pointer'}}>Nguồn tham khảo</summary>
            <p>{sourceLabel(card.ref)}</p>
            {card.ref.split(',').filter(code=>sources[code]).map(code=>
              <small key={code} style={{display:'block',overflowWrap:'anywhere'}}>{code} · {sources[code]}</small>)}
          </details>
        </article>;
}

export function QuickGallery({id,group,photo,switchGroup,pick}:{
  id:string;group:number;photo:string;switchGroup:(i:number)=>void;pick:(name:string)=>void
}) {
  const groups=shelves[id];
  return <>
    {groups.length>1 && <div style={{display:'flex',gap:6,overflowX:'auto',paddingBottom:8}}>
      {groups.map(([title],i)=><button type="button" key={title} aria-pressed={i===group}
        style={{flexShrink:0,borderRadius:14,padding:'8px 12px',minHeight:44,background:i===group?'#ffdf85':'#fff'}}
        onClick={()=>switchGroup(i)}>{title}</button>)}
    </div>}
    <p style={{fontSize:14}}>Chạm vào tên để nghe đọc. {group+1}/{groups.length}</p>
    {photo && pictures[photo] && <figure>
      <LearningImage key={photo} src={pictures[photo]} honestFallback alt={photo}
        style={{width:'100%',maxHeight:'28vh',objectFit:'contain'}}/>
      <figcaption style={{textAlign:'center',fontWeight:700}}>{photo}</figcaption>
    </figure>}
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(126px,100%),1fr))',gap:8,marginTop:8}}>
      {groups[group][1].map(name=><button type="button" key={name} aria-pressed={photo===name}
        onClick={()=>pick(name)} style={{background:photo===name?'#d4f3fa':'white',border:'1px solid #9ecdd7',minHeight:48,
          fontSize:16,lineHeight:1.3,padding:7,borderRadius:12,fontWeight:600}}>
        {pictures[name] && <LearningImage src={pictures[name]} alt="" loading="lazy" honestFallback
          style={{width:'100%',height:78,objectFit:'cover',borderRadius:8,marginBottom:5}}/>}
        {name}
      </button>)}
    </div>
    {groups.length>1 && <button type="button" style={{minHeight:44,color:'#075e75',fontWeight:700}}
      onClick={()=>switchGroup((group+1)%groups.length)}>Xem nhóm tiếp theo ›</button>}
  </>;
}
