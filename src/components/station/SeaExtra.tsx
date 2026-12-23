import {shelves,pictures,photoNotes,streamRefs,streamSources} from './quickNames';
import {galleryReferences,galleryPhotoCredits} from './galleryKnowledge';
import {questionsFor,sourceLabel,sources} from './knowledge';
import React, {useEffect, useRef, useState} from 'react';
import {ALL_25_STATIONS} from '../../data/allStations';
import {LearningImage} from '../LearningImage';
import {LessonOverlay} from '../common/LessonOverlay';
import {audioService} from '../../services/AudioService';
import {connections, places, themes} from './discovery';
import {ChevronLeft,ChevronRight,Maximize2,Minimize2,ImageOff,Volume2,Eye,BookOpen,Lightbulb,X,PanelRightOpen,PanelRightClose} from 'lucide-react';

const topics:Record<string,string>={
 'g1-station-1':'Quê hương','g1-station-2':'Trò chơi','g1-station-3':'Suối và thác','g1-station-4':'Di tích','g1-station-5':'Món ngon',
 'g2-station-1':'Làng nghề','g2-station-2':'Biển và rừng','g2-station-3':'Danh nhân','g2-station-4':'Hội An','g2-station-5':'Lễ hội',
 'g3-station-1':'Bãi biển','g3-station-2':'Danh nhân','g3-station-3':'Văn hóa','g3-station-4':'Làng biển','g3-station-5':'Thuyền thúng',
 'g4-station-1':'Núi và sông','g4-station-2':'Di sản','g4-station-3':'Chợ và cảng','g4-thu-bon-hon-kem':'Dòng sông','g4-station-4':'Làng nghề',
 'g5-ky-anh-me-nhu':'Di tích','g5-station-3':'Núi và đèo','g5-station-4':'Di sản','g5-lua-ma-chau':'Làng lụa','g5-station-5':'Rừng và sâm'
};
export function StationExtra({id}:{id:string}) {
  const [open,setOpen] = useState(false);
  if (!themes[id]) return null;
  return <>
    <button type="button" aria-haspopup="dialog" style={{width:'100%',background:'linear-gradient(105deg,#07576c,#00837e)',color:'white',fontWeight:800,border:'2px solid #ffc460',borderRadius:16,minHeight:48,padding:'8px 12px',marginBottom:8,fontSize:18,boxShadow:'0 3px 0 #d69b38'}}
      onClick={()=>{audioService.stopNarration(); setOpen(true);}}>
      🧭 Khám phá thêm　›
    </button>
    {open && <LessonOverlay><DiscoveryPanel id={id} close={()=>setOpen(false)}/></LessonOverlay>}
  </>;
}

type DiscoveryTab='observe'|'learn'|'apply';
type LearnPage='main'|'questions'|'related'|'beaches';
export const discoveryTabs=[
  {id:'observe',label:'Quan sát',icon:Eye},
  {id:'learn',label:'Tìm hiểu',icon:BookOpen},
  {id:'apply',label:'Vận dụng',icon:Lightbulb}
] as const;
export const relatedGroupIndexes:Record<string,number[]>={
  'g1-station-4':[2], 'g2-station-3':[1,2], 'g3-station-2':[1,2],
  'g3-station-4':[0], 'g3-station-5':[1,2], 'g4-station-3':[1,2],
  'g5-ky-anh-me-nhu':[1], 'g5-station-3':[2], 'g5-station-4':[2]
};
export function firstDiscoveryGroup(id:string){
  return shelves[id]?.findIndex((_,i)=>!relatedGroupIndexes[id]?.includes(i)) ?? 0;
}
export function DiscoveryPanel({id, close}:{id:string; close:()=>void}) {
  const modal=useRef<HTMLDialogElement>(null);
  const [tab,setTab]=useState<DiscoveryTab>('observe');
  const [learnPage,setLearnPage]=useState<LearnPage>('main');
  const [presenting,setPresenting]=useState(false);
  const [reading,setReading]=useState(false);
  const [message,notify]=useState('');
  const [hint,reveal]=useState(false);
  const [question,explanation,task]=themes[id];
  const beaches=id==='g3-station-1'?places:[];
  const related=connections(id,ALL_25_STATIONS);
  const deck=questionsFor(id);
  const [index,choose]=useState(0);
  const [linked,setLinked]=useState(0);
  const [beachIndex,setBeachIndex]=useState(0);
  const [group,setGroup]=useState(()=>Math.max(0,firstDiscoveryGroup(id)));
  const [photo,setPhoto]=useState(id==='g5-lua-ma-chau'?'Lụa Mã Châu':'');
  const topic=topics[id]||'Học liệu';
  const card=deck[index],relatedCard=related[linked],beach=beaches[beachIndex];
  const stop=()=>{audioService.stopNarration();setReading(false);notify('');};
  const changeTab=(next:DiscoveryTab)=>{
    stop();setPresenting(false);setTab(next);
    modal.current?.querySelector('.discovery-study-body')?.scrollTo(0,0);
  };
  const changeLearn=(next:LearnPage)=>{stop();setPresenting(false);reveal(false);setLearnPage(next);};
  const changePresentation=(value:boolean)=>{
    setPresenting(value);
    if(value)modal.current?.querySelector('.discovery-study-body')?.scrollTo(0,0);
  };
  const read=(text:string)=>{
    notify('');
    audioService.stopNarration();
    setReading(true);
    audioService.speakNarration(text,'vi-VN',()=>setReading(false),reason=>{
      setReading(false);
      notify(reason==='muted'?'Em bật âm thanh trong ứng dụng nhé!':'Thiết bị chưa đọc được. Em xem chữ trên thẻ nhé!');
    });
  };
  const listen=(text:string)=><button type="button" className="discovery-listen" onClick={()=>reading?stop():read(text)}>
    <Volume2 size={18}/>{reading?'Dừng đọc':'Nghe nội dung'}
  </button>;
  const closeOrExit=()=>{if(presenting)changePresentation(false);else close();};
  useEffect(()=>{
    const dialog=modal.current!;
    const last=document.activeElement;
    if(typeof dialog.showModal==='function')dialog.showModal();
    else{dialog.setAttribute('open','');dialog.focus();}
    return()=>{
      audioService.stopNarration();
      dialog.removeAttribute('open');
      if(last instanceof HTMLElement)last.focus();
    };
  },[]);
  return <dialog ref={modal} tabIndex={-1} aria-label="Khám phá thêm" onCancel={event=>{event.preventDefault();closeOrExit();}}
    className={'cdn-extra cdn-study-mode'+(presenting?' cdn-presentation':'')}>
    <header className="discovery-study-header">
      <div className="discovery-study-title"><span>Khám phá thêm</span><strong>{topic}</strong></div>
      <button type="button" className="discovery-close" onClick={close}>Đóng <X size={20}/></button>
    </header>
    <nav className="discovery-study-tabs" aria-label="Các mục học liệu">
      {discoveryTabs.map(({id:tabId,label,icon:Icon})=><button key={tabId} type="button" aria-pressed={tab===tabId} onClick={()=>changeTab(tabId)}>
        <Icon size={20} aria-hidden="true"/><span>{label}</span>
      </button>)}
    </nav>
    <div className="discovery-study-body">
      {message&&<p className="discovery-message" role="status">{message}</p>}
      {tab==='observe'&&<QuickGallery id={id} group={group} photo={photo}
        switchGroup={i=>{stop();setGroup(i);setPhoto('');}}
        pick={name=>{stop();setPhoto(name);}} speak={read}
        presentation={presenting} onPresentationChange={changePresentation}/>}
      {tab==='learn'&&<section className={'discovery-learn'+(presenting?' is-presenting-related':'')} aria-label="Tìm hiểu">
        {!presenting&&<nav className="discovery-learn-tabs" aria-label="Nội dung tìm hiểu">
          <button type="button" aria-pressed={learnPage==='main'} onClick={()=>changeLearn('main')}>Kiến thức chính</button>
          <button type="button" aria-pressed={learnPage==='questions'} onClick={()=>changeLearn('questions')}>Câu hỏi mở rộng ({deck.length})</button>
          <button type="button" aria-pressed={learnPage==='related'} onClick={()=>changeLearn('related')}>Khám phá liên quan ({related.length})</button>
          {beaches.length>0&&<button type="button" aria-pressed={learnPage==='beaches'} onClick={()=>changeLearn('beaches')}>Câu chuyện bãi biển</button>}
        </nav>}
        {learnPage==='main'&&<article className="discovery-study-card">
          <h2>{question}</h2><p>{explanation}</p>
          {listen(question+'. '+explanation)}
          <div className="discovery-card-footer"><button type="button" className="discovery-primary" onClick={()=>changeLearn('questions')}>Câu hỏi mở rộng <ChevronRight size={18}/></button></div>
        </article>}
        {learnPage==='questions'&&card&&<div className="discovery-study-card">
          <QuestionCard card={card} index={index} total={deck.length} choose={next=>{stop();choose(next);}}/>
          {listen(card.q+'. '+card.a)}
        </div>}
        {learnPage==='related'&&relatedCard&&<RelatedFactView card={relatedCard} index={linked} count={related.length}
          move={step=>{stop();setLinked(moveIndex(linked,step,related.length));}} listen={listen(relatedCard.label+'. '+relatedCard.keyFactVi)}
          presenting={presenting} setPresenting={changePresentation}/>}
        {learnPage==='beaches'&&beach&&<article className="discovery-study-card">
          <p className="discovery-item-position">Câu chuyện bãi biển · {beachIndex+1}/{beaches.length}</p>
          <h2>{beach[0]}</h2><p>{beach[1]}</p>{listen([beach[0],beach[1],beach[2],hint?beach[3]:''].join('. '))}
          <div className="discovery-activity-box"><strong>{beach[2]}</strong>{hint?<p>{beach[3]}</p>:<button className="discovery-link-button" type="button" onClick={()=>reveal(true)}>Xem gợi ý</button>}</div>
          <div className="discovery-gallery-controls"><button type="button" onClick={()=>{stop();reveal(false);setBeachIndex(moveIndex(beachIndex,-1,beaches.length));}}><ChevronLeft size={18}/> Trước</button><span>{beachIndex+1}/{beaches.length}</span><button type="button" onClick={()=>{stop();reveal(false);setBeachIndex(moveIndex(beachIndex,1,beaches.length));}}>Tiếp <ChevronRight size={18}/></button></div>
        </article>}
      </section>}
      {tab==='apply'&&<section className="discovery-apply" aria-label="Vận dụng">
        <article className="discovery-study-card">
          <div className="discovery-task-label"><Lightbulb size={23}/> Hoạt động vận dụng</div>
          <h2>{task}</h2>
          <p>{id.startsWith('g1-')?'Em có thể nói cho bạn nghe hoặc vẽ nhé!':'Em hãy chia sẻ với bạn rồi lắng nghe xem bạn có ý tưởng nào khác nhé!'}</p>
          {listen(task)}
          <div className="discovery-card-footer"><button type="button" className="discovery-primary" onClick={close}>Trở về bài học <ChevronRight size={18}/></button></div>
          <p className="discovery-optional">Hoạt động tự chọn, không ảnh hưởng tiến độ hay điểm của hành trình.</p>
        </article>
      </section>}
    </div>
  </dialog>;
}

// Existing linked facts remain read-only and can be presented in the same
// workspace without opening a second dialog.
function RelatedFactView({card,index,count,move,listen,presenting,setPresenting}:{
  card:ReturnType<typeof connections>[number];index:number;count:number;move:(step:number)=>void;
  listen:React.ReactNode;presenting:boolean;setPresenting:(next:boolean)=>void;
}){
  const [showInfo,setShowInfo]=useState(true);
  const imageButton=useRef<HTMLButtonElement>(null),exitButton=useRef<HTMLButtonElement>(null),previous=useRef(false);
  useEffect(()=>{
    if(presenting)exitButton.current?.focus({preventScroll:true});
    else if(previous.current)imageButton.current?.focus({preventScroll:true});
    previous.current=presenting;
  },[presenting]);
  const toggle=()=>{if(!presenting)setShowInfo(true);setPresenting(!presenting);};
  const picture=card.image?<button ref={imageButton} type="button" className="discovery-photo-zoom" aria-label={presenting?'Thu nhỏ ảnh liên quan':'Phóng lớn ảnh liên quan'} onClick={toggle}>
    <LearningImage src={card.image} alt={card.label} honestFallback style={{width:'100%',height:'100%',objectFit:'contain'}}/>
    {!presenting&&<span className="discovery-photo-zoom-icon"><Maximize2 size={18}/> Phóng lớn</span>}
  </button>:<div className="discovery-photo-placeholder"><ImageOff size={36}/><span>Chưa có ảnh riêng</span></div>;
  return <article className={presenting?'discovery-gallery is-zoomed'+(!showInfo?' hide-information':''):'discovery-study-card'} onKeyDown={e=>{
    if(presenting&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
      e.preventDefault();move(e.key==='ArrowLeft'?-1:1);
    }
  }}>
    {presenting?<header className="discovery-presentation-toolbar">
      <button ref={exitButton} className="discovery-presentation-button" type="button" onClick={()=>setPresenting(false)}><Minimize2 size={20}/> Thoát trình chiếu</button>
      <strong className="discovery-presentation-title">{card.label} · {index+1}/{count}</strong>
      <button type="button" className="discovery-presentation-button" aria-pressed={showInfo} onClick={()=>setShowInfo(v=>!v)}>{showInfo?<PanelRightClose size={20}/>:<PanelRightOpen size={20}/>} {showInfo?'Ẩn kiến thức':'Hiện kiến thức'}</button>
    </header>:<><p className="discovery-item-position">Khám phá liên quan · {index+1}/{count}</p><h2>{card.label}</h2></>}
    <div className={presenting?'discovery-photo-layout':'discovery-related-layout'}>
      <figure className="discovery-photo-figure"><div className="discovery-photo-frame">{picture}</div>
        {presenting&&<figcaption>{card.label}</figcaption>}
      </figure>
      <div className="discovery-photo-information" hidden={presenting&&!showInfo}>
        {presenting&&<h2>{card.label}</h2>}
        <p className="discovery-photo-fact">{card.keyFactVi}</p>{listen}
      </div>
    </div>
    <div className="discovery-gallery-controls"><button type="button" onClick={()=>move(-1)}><ChevronLeft size={18}/> Trước</button><span>{index+1}/{count}</span><button type="button" onClick={()=>move(1)}>Tiếp <ChevronRight size={18}/></button></div>
  </article>;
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
              <SourceLink key={code} href={sources[code]}>Đọc nguồn {code} · {new URL(sources[code]).hostname}</SourceLink>)}
          </details>
        </article>;
}

function SourceLink({href,children}:{href:string;children:React.ReactNode}) {
  return <a href={href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer"
    style={{display:'flex',alignItems:'center',minHeight:44,padding:'4px 0',fontWeight:700,textDecoration:'underline',overflowWrap:'anywhere'}}>
    <span>{children} ↗</span>
  </a>;
}

export const online:Record<string,{url:string;source:string;author:string;license:string}>={};
const onlineNotes:Record<string,string>={};
export const sourcePages:Record<string,string>={
  "Kéo co": "https://baodanang.vn/240-van-dong-vien-du-giai-keo-co-dai-hoi-the-duc-the-thao-thanh-pho-da-nang-3335813.html",
  "Đập niêu đất": "https://commons.wikimedia.org/wiki/File%3AB%E1%BB%8Bt_m%E1%BA%AFt_%C4%91%E1%BA%ADp_ni%C3%AAu_-_H%E1%BB%99i_Lim%2C_B%E1%BA%AFc_Ninh.JPG",
  "Suối Mơ Loong": "https://namgiang.danang.gov.vn/du-lich/xa-nam-giang-khao-sat-tiem-nang-du-lich-sinh-thai-348831",
  "Suối Nà Nghệ": "https://baodanang.vn/la-lam-ho-giang-thom-suoi-na-nghe-3305710.html",
  "Suối Vũng Bọt": "https://baodanang.vn/kham-pha-ve-dep-quyen-ru-cua-ta-lang-gian-bi-3196191.html",
  "Suối Sông Hương": "https://baodanang.vn/suoi-song-huong-3195786.html",
  "Suối Nước Ví": "https://baodanang.vn/hoang-so-thac-nuoc-vi-3082345.html",
  "Suối nước nóng Tây Viên": "https://baodanang.vn/huyen-tich-suoi-nuoc-nong-tay-vien-3235490.html",
  "Suối nước nóng A Păng": "https://baodanang.vn/suoi-nong-a-pang-3082455.html",
  "Khe Răm": "https://baodanang.vn/hoang-so-khe-ram-3196581.html",
  "Thác Bạch Lan": "https://baodanang.vn/suoi-song-huong-3195786.html",
  "Thác Mây Treo": "https://baodanang.vn/hung-vi-thac-may-treo-3287039.html",
  "Thác Khe Lim": "https://baodaklak.vn/channel/8427/201906/ky-thu-thac-khe-lim-5635520/",
  "Hòn Lao": "https://dt.gov.vn/data/chua-hai-tang",
  "Rừng dừa Bảy Mẫu": "https://baodanang.vn/trong-10-thang-khu-du-lich-rung-dua-bay-mau-cam-thanh-don-1-65-trieu-luot-khach-3357456.html",
  "Mân Thái": "https://baodanang.vn/duoi-anh-binh-minh-3344908.html",
  "Phạm Văn Đồng": "https://baodanang.vn/soi-noi-phong-trao-luyen-tap-street-workout-3159833.html",
  "Trà Nhiêu": "https://baodanang.vn/tra-nhieu-cang-thi-sam-uat-thoi-chua-nguyen-3110188.html",
  "Núi Chúa ở Bà Nà": "https://baodanang.vn/nui-ba-na-3236379.html",
  "Hoa Nghiêm": "https://baodanang.vn/kham-pha-son-ky-thuy-tu-o-ngu-hanh-son-3195770.html",
  "Sông Cu Đê": "https://baodanang.vn/tram-tich-cu-de-3091590.html",
  "Sông Lỗ Đông": "https://baovinhlong.com.vn/mon-ngon/202111/ruou-can-phu-tuc-ca-uc-lo-dong-3088144/",
  "Cảng Chu Lai": "https://thangdien.danang.gov.vn/chi-tiet-tin/group/113/nid/4347/don-bay-tu-kinh-te-bien",
  "Trà Nam": "https://baodanang.vn/phat-trien-vung-sam-va-duoc-lieu-quang-nam-huong-den-san-pham-hang-hoa-3025727.html",
  "Trà Tập": "https://baodanang.vn/khao-sat-doi-song-dong-bao-dan-toc-thieu-so-tai-xa-tra-tap-3300492.html"
};
// Facts are deliberately limited to existing lesson text or verified source
// captions. Missing images never stand in for a different place.
const galleryFacts:Record<string,string>={
 'Huyền Không':'Động Huyền Không nằm trên ngọn Thủy Sơn, thuộc danh thắng Ngũ Hành Sơn.',
 'Âm Phủ':'Động Âm Phủ là một hang động trong danh thắng Ngũ Hành Sơn.',
 'Sông Thu Bồn':'Sông Thu Bồn là một dòng sông gắn với đời sống và giao thương của vùng đất Quảng. Quan sát mặt nước, bờ sông và các hoạt động ven sông.',
 'Thúng chai Thọ Quang':'Thuyền thúng là phương tiện gắn với nghề biển. Ảnh minh họa thuyền thúng ven biển Thọ Quang, không phải ảnh công đoạn đan.',
 'Cơ Tu':'Quan sát trang phục Cơ Tu ở bên phải ảnh; bên trái là trang phục Ê Đê. Đây là hiện vật bảo tàng, không phải ảnh sinh hoạt đương thời.',
 'Lụa Mã Châu':'Từ sợi tơ, người thợ dệt thành những tấm lụa. Ảnh là sản phẩm lụa, không phải công đoạn dệt.'
};
export function QuickGallery({id,group,photo,switchGroup,pick,speak,presentation,onPresentationChange}:{
  id:string;group:number;photo:string;switchGroup:(i:number)=>void;pick:(name:string)=>void;speak?:(text:string)=>void;
  presentation?:boolean;onPresentationChange?:(next:boolean)=>void
}) {
  const groups=shelves[id],items=groups[group][1];
  const selected=items.includes(photo)?photo:(items.find(name=>pictures[name])||items.find(name=>online[name])||items[0]);
  const itemIndex=items.indexOf(selected);
  const local=pictures[selected],external=online[selected],pageUrl=sourcePages[selected];
  const reference=galleryReferences[selected];
  const credit=galleryPhotoCredits[local];
  const [localZoom,setLocalZoom]=useState(false);
  const zoom=presentation??localZoom;
  const [showInfo,setShowInfo]=useState(true);
  const [relatedOpen,setRelatedOpen]=useState(relatedGroupIndexes[id]?.includes(group)||false);
  const zoomButton=useRef<HTMLButtonElement>(null);
  const exitButton=useRef<HTMLButtonElement>(null);
  const previousZoom=useRef(false);
  const setZoom=(next:boolean)=>{
    if(next)setShowInfo(true);
    setLocalZoom(next);
    onPresentationChange?.(next);
  };
  useEffect(()=>{
    if(zoom)exitButton.current?.focus({preventScroll:true});
    else if(previousZoom.current)zoomButton.current?.focus({preventScroll:true});
    previousZoom.current=zoom;
  },[zoom]);
  const [creditOpen,setCreditOpen]=useState(false);
  const [failed,setFailed]=useState('');
  const asset=local||external?.url;
  const streamRef=id==='g1-station-3' && itemIndex>=0 ? streamRefs[group]?.[itemIndex] : undefined;
  const caption=local?(credit?.caption||photoNotes[selected]||selected):external?(onlineNotes[selected]||selected):'';
  const fact=galleryFacts[selected]||reference?.[0]||caption||'Em cùng thầy cô tìm hiểu thêm qua tư liệu của địa danh này.';
  const hasOpenRecord=!!credit?.licenseUrl&&!credit?.reviewNeeded&&(/creativecommons\.org|commons\.wikimedia\.org/.test(credit.licenseUrl));
  const change=(name:string)=>{setCreditOpen(false);setFailed('');pick(name);};
  const move=(step:number)=>change(items[moveIndex(itemIndex,step,items.length)]);
  const changeGroup=(i:number)=>{setZoom(false);setCreditOpen(false);setFailed('');if(relatedGroupIndexes[id]?.includes(i))setRelatedOpen(true);switchGroup(i);};
  const relatedIndexes=relatedGroupIndexes[id]||[];
  const groupButtons=(related:boolean)=>groups.map(([title],i)=>relatedIndexes.includes(i)===related?<button type="button" key={title} aria-pressed={i===group} onClick={()=>changeGroup(i)}>{title}</button>:null);
  // No autoplay or scrollIntoView when the selected item changes. The fixed
  // image viewport reserves its space even while an image is loading or failing.
  return <div className={'discovery-gallery'+(zoom?' is-zoomed':'')+(zoom&&!showInfo?' hide-information':'')} aria-label="Góc ảnh"
    onKeyDown={event=>{
      if(!zoom||event.altKey||event.ctrlKey||event.metaKey)return;
      if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move(event.key==='ArrowLeft'?-1:1);}
    }}>
    {zoom?<header className="discovery-presentation-toolbar">
      <button ref={exitButton} type="button" onClick={()=>setZoom(false)} className="discovery-presentation-button"><Minimize2 size={20}/> Thoát trình chiếu</button>
      <strong className="discovery-presentation-title">{selected} · {itemIndex+1}/{items.length}</strong>
      <button type="button" aria-pressed={showInfo} onClick={()=>setShowInfo(v=>!v)} className="discovery-presentation-button">{showInfo?<PanelRightClose size={20}/>:<PanelRightOpen size={20}/>} {showInfo?'Ẩn kiến thức':'Hiện kiến thức'}</button>
    </header>:<>
      {groups.length>1&&<div className="discovery-group-bar">
        <nav className="discovery-groups" aria-label="Nhóm học liệu chính">{groupButtons(false)}</nav>
        {relatedIndexes.length>0&&<details className="discovery-related-groups" open={relatedOpen} onToggle={e=>setRelatedOpen(e.currentTarget.open)}>
          <summary>Khám phá liên quan ({relatedIndexes.length})</summary>
          <nav className="discovery-groups" aria-label="Nhóm học liệu liên quan">{groupButtons(true)}</nav>
        </details>}
      </div>}
    </>}
    <div className="discovery-photo-layout">
      <figure className="discovery-photo-figure">
        <div className="discovery-photo-frame" data-photo-name={selected}>
          {asset&&failed!==asset?<button ref={zoomButton} className="discovery-photo-zoom" type="button" aria-label={zoom?'Thu nhỏ ảnh':'Phóng lớn ảnh'} aria-pressed={zoom} onClick={()=>setZoom(!zoom)}>
            <img key={asset} src={asset} alt={caption||selected} decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(asset)}/>
            {!zoom&&<span className="discovery-photo-zoom-icon"><Maximize2 size={18}/> Phóng lớn</span>}
          </button>:<div className="discovery-photo-placeholder" role="status"><ImageOff size={42}/><strong>{asset?'Ảnh chưa tải được':'Chưa có ảnh riêng được đối chiếu'}</strong><span>{asset?'Em vẫn có thể đọc nội dung bên cạnh.':'Không dùng ảnh của địa danh khác để thay thế.'}</span>{asset&&<button type="button" onClick={()=>setFailed('')}>Thử tải lại</button>}</div>}
        </div>
        <figcaption>{asset?caption:'Ảnh đang được bổ sung'}</figcaption>
      </figure>
      <article className="discovery-photo-information" hidden={zoom&&!showInfo} aria-label={'Kiến thức về '+selected}>
        <p className="discovery-item-position">{groups[group][0]} · {itemIndex+1}/{items.length}</p>
        <h2>{selected}</h2>
        <p className="discovery-photo-fact">{fact}</p>
        {asset&&<p className="discovery-photo-state">{external?'Ảnh trực tuyến · cần kết nối mạng':hasOpenRecord?'Ảnh cục bộ · có hồ sơ giấy phép mở':'Ảnh tư liệu · cần kiểm duyệt nguồn/quyền sử dụng'}</p>}
        {speak&&<button type="button" className="discovery-listen" onClick={()=>speak(selected+'. '+fact)}><Volume2 size={18}/> Nghe kiến thức</button>}
        {asset&&<details className="discovery-source" open={creditOpen} onToggle={e=>setCreditOpen(e.currentTarget.open)}>
          <summary>Nguồn ảnh</summary>
          {credit?<><p>{credit.author&&'Tác giả: '+credit.author}</p>{credit.credit&&<p>{credit.credit}</p>}{credit.sourceUrl&&<SourceLink href={credit.sourceUrl}>Trang nguồn ảnh</SourceLink>}{credit.license&&<p>Quyền sử dụng: {credit.license}</p>}{credit.licenseUrl&&<SourceLink href={credit.licenseUrl}>Điều khoản giấy phép</SourceLink>}{credit.changes&&<p>Xử lý: {credit.changes}</p>}{credit.reviewNeeded&&<p>Chưa xác nhận được nguồn ảnh gốc; không dùng ảnh này làm minh chứng nguồn độc lập.</p>}</>:external?<><p>Tác giả: {external.author}</p><SourceLink href={external.source}>Wikimedia Commons – ảnh và thông tin gốc</SourceLink><SourceLink href={external.license}>Giấy phép sử dụng</SourceLink></>:<p>{photoNotes[selected]||'Chưa có hồ sơ nguồn ảnh chi tiết.'}</p>}
        </details>}
        {reference&&<details className="discovery-source"><summary>Nguồn kiến thức</summary><SourceLink href={reference[2]}>{reference[1]}</SourceLink></details>}
        {pageUrl&&<details className="discovery-source"><summary>Đọc tư liệu cùng người lớn</summary><SourceLink href={pageUrl}>Xem tư liệu tại {new URL(pageUrl).hostname}</SourceLink><p>Ảnh tại nguồn có thể là ảnh bối cảnh.</p></details>}
        {!reference&&streamRef!==undefined&&<details className="discovery-source"><summary>Nguồn tên địa danh</summary>{typeof streamRef==='number'&&streamSources[streamRef]?<SourceLink href={streamSources[streamRef]}>Tư liệu địa danh</SourceLink>:<p>{sourceLabel(String(streamRef))}</p>}</details>}
      </article>
    </div>
    <div className="discovery-gallery-controls">
      <button type="button" aria-label="Ảnh trước" onClick={()=>move(-1)}><ChevronLeft size={20}/> Trước</button>
      <span>{zoom?selected:groups[group][0]} · {itemIndex+1}/{items.length}</span>
      <button type="button" aria-label="Ảnh tiếp theo" onClick={()=>move(1)}>Tiếp <ChevronRight size={20}/></button>
    </div>
    {!zoom&&<div className="discovery-gallery-choices" aria-label="Danh sách địa danh">
      {items.map(name=><button type="button" key={name} aria-pressed={selected===name} onClick={()=>change(name)}>
        {pictures[name]?<div className="discovery-choice-thumb"><LearningImage src={pictures[name]} alt="" thumbnail honestFallback/></div>:<div className="discovery-choice-thumb discovery-choice-text">{online[name]?'Ảnh online':'Tư liệu'}</div>}
        <span>{name}</span>
      </button>)}
    </div>}
  </div>;
}
