import React, {useEffect, useRef, useState} from 'react';
import {Lightbulb, ChevronLeft, ChevronRight, Maximize2, Minimize2, ImageOff, X, ExternalLink} from 'lucide-react';
import {LessonOverlay} from '../common/LessonOverlay';
import {LearningImage} from '../LearningImage';
import {audioService} from '../../services/AudioService';
import catalog from './guidedDiscoveryData.json';
import './GuidedDiscovery.css';

export type GuidePhoto = {src:string; caption:string; author:string; license:string; licenseUrl:string|null; sourceUrl:string|null;changes:string;review:string;sha256:string};
export type GuideCard = {id:string;title:string;lead:string;brief?:string;prompt:string;photo:GuidePhoto|null;referencePhoto?:GuidePhoto|null;contextPhoto?:GuidePhoto|null;sourceUrl:string|null;sourceNote:string};
export type GuideStation = {title:string;grade:number;cards:GuideCard[];featuredCardId?:string};
export const guidedCatalog: Record<string,GuideStation> = catalog;
// Review images exist in the legacy app but have not passed reuse-rights review.
// Default production builds must never opt into this internal QA mode.
const referenceMode=import.meta.env.VITE_GUIDED_REVIEW_IMAGES==='1';
const visiblePhoto=(card:GuideCard)=>card.photo||(referenceMode?card.referencePhoto:null)||card.contextPhoto||null;
const firstPhotoIndex=(station:GuideStation)=>{
  const cards=station.cards;
  const featured=cards.findIndex(c=>c.id===station.featuredCardId&&visiblePhoto(c));
  return featured>=0?featured:Math.max(0,cards.some(c=>c.photo)?cards.findIndex(c=>c.photo):cards.findIndex(c=>visiblePhoto(c)));
};

export function GuidedDiscovery({id}:{id:string}) {
  const [open,setOpen]=useState(false);
  if(!guidedCatalog[id]?.cards.length) return null;
  return <>
    <button type="button" className="guided-trigger" aria-haspopup="dialog" onClick={()=>{audioService.stopNarration();setOpen(true);}}>
      <Lightbulb size={19} aria-hidden="true"/><span>Khám phá thêm</span>
    </button>
    {open&&<LessonOverlay><GuidedPanel key={id} id={id} close={()=>setOpen(false)}/></LessonOverlay>}
  </>;
}

export function GuidedPanel({id,close}:{id:string;close:()=>void}) {
  const station=guidedCatalog[id];
  const cards=station.cards;
  const [index,setIndex]=useState(()=>firstPhotoIndex(station));
  const [zoom,setZoom]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const firstButton=useRef<HTMLButtonElement>(null);
  const zoomButton=useRef<HTMLButtonElement>(null);
  const exitZoomButton=useRef<HTMLButtonElement>(null);
  const zoomWasOpen=useRef(false);
  const body=useRef<HTMLDivElement>(null);
  const card=cards[index];
  const photo=visiblePhoto(card);
  const reviewOnly=!!photo&&photo===card.referencePhoto;
  const contextOnly=!!photo&&photo===card.contextPhoto;
  const choose=(i:number)=>{
    const next=Math.max(0,Math.min(cards.length-1,i));
    if(next!==index){setIndex(next); if(!visiblePhoto(cards[next]))setZoom(false);}
    body.current?.scrollTo({top:0,behavior:'auto'});
  };
  const dismiss=()=>{if(zoom)setZoom(false);else close();};
  useEffect(()=>{
    const el=dialog.current;
    if(!el)return;
    const original=document.activeElement;
    if(typeof el.showModal==='function')el.showModal();
    else el.setAttribute('open','');
    firstButton.current?.focus({preventScroll:true});
    return ()=>{
      if(el.open && typeof el.close==='function')el.close();
      else el.removeAttribute('open');
      if(original instanceof HTMLElement&&original.isConnected)original.focus({preventScroll:true});
    };
  },[]);
  useEffect(()=>{
    if(zoom)exitZoomButton.current?.focus({preventScroll:true});
    else if(zoomWasOpen.current)(zoomButton.current||firstButton.current)?.focus({preventScroll:true});
    zoomWasOpen.current=zoom;
  },[zoom]);
  return <dialog ref={dialog} className={'guided-dialog'+(zoom?' guided-zoom':'')}
    aria-labelledby="guided-title" tabIndex={-1}
    onCancel={e=>{e.preventDefault();dismiss();}}
    onKeyDown={e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLSelectElement)return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();choose(index+(e.key==='ArrowLeft'?-1:1));
      }
    }}>
    <header className="guided-header">
      <div className="guided-titlebox"><Lightbulb size={25} aria-hidden="true"/><div>
        <h2 id="guided-title">Khám phá thêm</h2><p>{station.title}</p>
      </div></div>
      <button ref={firstButton} className="guided-close" type="button" onClick={close}>Đóng <X size={19} aria-hidden="true"/></button>
    </header>
    <div className="guided-toolbar">
      {zoom&&<button ref={exitZoomButton} type="button" className="guided-control" onClick={()=>setZoom(false)}><Minimize2 size={18}/> Thu nhỏ</button>}
      <label className="guided-select">Chọn nội dung
        <select value={index} onChange={e=>choose(Number(e.target.value))} aria-label="Chọn nội dung khám phá thêm">
          {cards.map((item,k)=><option value={k} key={item.id}>{item.title}{!visiblePhoto(item)?' (chưa có ảnh)':''}</option>)}
        </select>
      </label>
    </div>
    <div ref={body} className="guided-body">
      {photo?<figure className="guided-figure">
        <button ref={zoomButton} type="button" className="guided-photo" aria-label={(zoom?'Thu nhỏ ảnh: ':'Phóng lớn ảnh: ')+card.title} onClick={()=>setZoom(v=>!v)}>
          <LearningImage key={card.id+photo.src} honestFallback src={photo.src} alt={photo.caption}/>
          {!zoom&&<span className="guided-photo-label"><Maximize2 size={18} aria-hidden="true"/> Phóng lớn</span>}
        </button>
        <figcaption>
          <span>{photo.caption}</span>
          {contextOnly&&<span className="guided-context-notice">Ảnh liên hệ · đọc chú thích để nhận biết đúng địa danh</span>}
          {reviewOnly&&<span className="guided-review-notice">Ảnh tư liệu — đang xác nhận quyền sử dụng</span>}
          <span className="guided-credit">{photo.author}{photo.sourceUrl&&<> · <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{reviewOnly?'Nguồn tư liệu':'Ảnh gốc'}</a></>}{photo.licenseUrl&&<> · <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{photo.license}</a> · <span title={photo.changes}>Bản ảnh tối ưu cho học liệu</span></>}</span>
        </figcaption>
      </figure>:null}
      {!zoom&&<article className={'guided-copy'+(!photo?' guided-copy-wide':'')} aria-live="polite" aria-atomic="true">
        <h3>{card.title}</h3>
        <p className="guided-lead">{card.brief||card.lead}</p>
        <div className="guided-prompt"><strong>Câu hỏi gợi mở</strong><p>{card.prompt}</p></div>
        {!photo&&<p className="guided-no-photo"><ImageOff size={19} aria-hidden="true"/> Chưa có ảnh riêng đủ hồ sơ sử dụng.</p>}
        {card.sourceUrl&&<a className="guided-source" href={card.sourceUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Nguồn tìm hiểu <ExternalLink size={13} aria-hidden="true"/></a>}
      </article>}
    </div>
    <footer className="guided-footer">
      <button type="button" className="guided-control" disabled={index===0} onClick={()=>choose(index-1)}><ChevronLeft size={20}/> Trước</button>
      <span aria-live="polite">{index+1} / {cards.length}</span>
      <button type="button" className="guided-control guided-next" disabled={index===cards.length-1} onClick={()=>choose(index+1)}>Tiếp <ChevronRight size={20}/></button>
    </footer>
  </dialog>;
}
