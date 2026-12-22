import {shelves,pictures,photoNotes,streamRefs,streamSources} from './quickNames';
import {galleryReferences,galleryPhotoCredits} from './galleryKnowledge';
import {questionsFor,sourceLabel,sources} from './knowledge';
import React, {useEffect, useRef, useState} from 'react';
import {ALL_25_STATIONS} from '../../data/allStations';
import {LearningImage} from '../LearningImage';
import {LessonOverlay} from '../common/LessonOverlay';
import {audioService} from '../../services/AudioService';
import {connections, places, themes} from './discovery';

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

export function DiscoveryPanel({id, close}:{id:string; close:()=>void}) {
  const modal = useRef<HTMLDialogElement>(null);
  const [active,select] = useState(-1);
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
  const tiles = [topics[id] || 'Tên và ảnh','Em có biết?','Vì sao nhỉ?','Em kể nhé!'];
  const positions=['8% 38.4%','92% 38.4%','8% 65.2%','92% 65.2%'];
  const beach = beaches[active];
  const page = active-beaches.length;
  const stop = () => {audioService.stopNarration(); setReading(false); notify('');};
  const go=(i:number)=>{
    stop();select(i);reveal(false);
    modal.current?.scrollTo(0,0);
    modal.current?.focus({preventScroll:true});
  };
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
    className="cdn-extra" style={{position:'fixed',inset:0,zIndex:99999,boxSizing:'border-box',margin:'auto',width:'92vw',maxWidth:540,maxHeight:'85vh',padding:0,border:0,borderRadius:20,color:'#123e54',background:'#f4fcff',overflow:'auto',overscrollBehavior:'contain'}}>
    <style>{`
      dialog.cdn-extra::backdrop{background:#11364440}
      dialog.cdn-extra{background:#fffbf1!important;box-shadow:0 8px 38px #102f4740;font-size:clamp(16px,1.4vw,22px)}
      @media(min-width:960px){dialog.cdn-extra{margin:auto 3vw auto auto!important;width:min(42vw,630px)!important;max-width:none!important}}
      .cdn-extra button{cursor:pointer}
      .cdn-extra .cdn-tile{transition:transform .16s}
      .cdn-extra .cdn-tile:is(:hover,:focus-visible){transform:translateY(-3px);outline:3px solid #008185}
      .cdn-extra .cdn-tile:active{transform:scale(.97)}
      @media(prefers-reduced-motion:reduce){.cdn-extra .cdn-tile{transition:none;transform:none!important}}
    `}</style>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',position:'sticky',top:0,zIndex:1,padding:'4px 12px',background:'linear-gradient(105deg,#07576c,#00837e)',color:'white'}}>
      {active<0?<strong>🧭 Khám phá thêm</strong>:<button type="button" style={{minHeight:44,fontWeight:800}} onClick={()=>go(-1)}>‹ Quay lại</button>}
      <button type="button" style={{minHeight:44,minWidth:48}} onClick={close}>Đóng ✕</button>
    </div>
    <div style={{padding:12,lineHeight:1.45,overflowWrap:'anywhere'}}>
      {active<0 ? <>
        <strong style={{display:'block',textAlign:'center',marginBottom:10,fontSize:'1.1em'}}>Em muốn khám phá gì?</strong>
        <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:10}}>
          {tiles.map((label,i)=>{
            const image=i===0 && id!=='g1-station-3' && related.find(p=>p.image)?.image;
            return <button type="button" className="cdn-tile" key={label} onClick={()=>go(beaches.length+[4,1,0,2][i])}
              style={{background:['#dbf9df','#fff3bd','#eee2ff','#ffe1d1'][i],color:'#091f40',border:'2px solid white',borderRadius:20,boxShadow:'0 3px 6px #5f452733',fontWeight:800,padding:'6px 4px 10px',lineHeight:1.2}}>
              {image?<LearningImage src={image} alt="" honestFallback style={{width:'100%',height:'clamp(70px,16vh,168px)',objectFit:'cover',borderRadius:15,marginBottom:6}}/>:
                <span aria-hidden="true" style={{display:'block',margin:'0 auto 5px',width:'min(100%,24vh)',aspectRatio:'390/260',background:'url(/discovery-menu.webp) '+positions[i]+' / 233.59% auto no-repeat',borderRadius:16}}/>}
              {label}
            </button>
          })}
        </div>
      </> : <>
      <strong style={{display:'block',fontSize:'1.15em'}}>{page===4||beach?tiles[0]:page===1?tiles[1]:page===2?tiles[3]:tiles[2]}</strong>
      {(page===4||beach) && beaches.length>0 && <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
        {['Tên và ảnh',...beaches.map(p=>p[0])].map((label,i)=><button type="button" key={label} style={{padding:8,minHeight:44,background:(i===0?page===4:active===i-1)?'#ffdd84':'white',borderRadius:12}} onClick={()=>go(i?i-1:beaches.length+4)}>{label}</button>)}
      </div>}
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
          pick={name=>{setPhoto(name);read(name);}} speak={read}/>}
        {page===3 && card && <QuestionCard card={card} index={index} total={deck.length} choose={next=>{
          audioService.stopNarration(); setReading(false); notify(''); choose(next);
        }}/>}
        {page===0 && <><strong>{question}</strong><p>{explanation}</p></>}
        {page===1 && related.map(p=><article key={p.ref} style={{background:'white',padding:12,borderRadius:14,marginBottom:12}}>
          <strong>{p.label}</strong>
          {p.image && <LearningImage src={p.image} alt={p.label} loading="lazy" honestFallback style={{width:'100%',height:180,objectFit:'contain'}}/>}
          <p>{p.keyFactVi}</p>
        </article>)}
        {page===2 && <><strong>{task}</strong><p>{id.startsWith('g1-')?'Em có thể nói cho bạn nghe hoặc vẽ nhé!':'Em hãy chia sẻ với bạn rồi lắng nghe xem bạn có ý tưởng nào khác nhé!'}</p></>}
      </section>
      {(page===0||page===3||page===1) && <button type="button" style={{marginTop:12,minHeight:46,background:'#075e75',color:'white',padding:'8px 14px',borderRadius:14}} onClick={()=>go(beaches.length+(page===3?0:3))}>{page===3?'‹ Vì sao nhỉ?':'10 câu hỏi ›'}</button>}
      </>}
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

export const online:Record<string,{url:string;source:string;author:string;license:string}>={
  "Cầu Rồng": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b8/Dragon_Bridge_Da_Nang_2.jpg/960px-Dragon_Bridge_Da_Nang_2.jpg",
    "source": "https://commons.wikimedia.org/wiki/File%3ADragon_Bridge_Da_Nang_2.jpg",
    "author": "Christophe95",
    "license": "https://creativecommons.org/licenses/by-sa/4.0"
  },
  "Chợ Hàn": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/Han_Market_Da_Nang.JPG/960px-Han_Market_Da_Nang.JPG",
    "source": "https://commons.wikimedia.org/wiki/File%3AHan_Market_Da_Nang.JPG",
    "author": "Dragfyre",
    "license": "https://creativecommons.org/licenses/by-sa/3.0"
  },
  "Suối khoáng nóng Núi Thần Tài": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f8/CVKSN_N%C3%BAi_Th%E1%BA%A7n_T%C3%A0i.jpg/960px-CVKSN_N%C3%BAi_Th%E1%BA%A7n_T%C3%A0i.jpg",
    "source": "https://commons.wikimedia.org/wiki/File%3ACVKSN_N%C3%BAi_Th%E1%BA%A7n_T%C3%A0i.jpg",
    "author": "Linhvvn",
    "license": "https://creativecommons.org/licenses/by-sa/4.0"
  },
  "Cửa Đại": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/6/64/Cua_Dai_Beach_01.jpg",
    "source": "https://commons.wikimedia.org/wiki/File%3ACua_Dai_Beach_01.jpg",
    "author": "Dragfyre",
    "license": "https://creativecommons.org/licenses/by-sa/3.0"
  },
  "Chợ Cồn": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/0/08/Con_Market_1.jpg",
    "source": "https://commons.wikimedia.org/wiki/File%3ACon_Market_1.jpg",
    "author": "Christophe95",
    "license": "https://creativecommons.org/licenses/by-sa/4.0"
  },
  "Tam Thanh": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/0/09/B%C3%A3i_bi%E1%BB%83n_Tam_Thanh.jpg",
    "source": "https://commons.wikimedia.org/wiki/File%3AB%C3%A3i_bi%E1%BB%83n_Tam_Thanh.jpg",
    "author": "Darklight786",
    "license": "https://creativecommons.org/licenses/by-sa/4.0"
  },
  "Cầu Trần Thị Lý": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Tran_Thi_Ly_Bridge.jpg/960px-Tran_Thi_Ly_Bridge.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Tran_Thi_Ly_Bridge.jpg",
    "author": "Christophe95",
    "license": "https://creativecommons.org/licenses/by-sa/4.0"
  },
  "Bánh tét": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/Banh_Tet.jpg/960px-Banh_Tet.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Banh_Tet.jpg",
    "author": "Ron Diggity",
    "license": "https://creativecommons.org/licenses/by/2.0"
  },
  "An Bàng": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/b/b0/2024-11-23_An_Bang_Beach_in_Hoi_An_in_November.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:2024-11-23_An_Bang_Beach_in_Hoi_An_in_November.jpg",
    "author": "Alexkom000",
    "license": "https://creativecommons.org/licenses/by/4.0"
  },
  "Bài chòi": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9d/B%C3%A0i_ch%C3%B2i_H%E1%BB%99i_An.JPG/960px-B%C3%A0i_ch%C3%B2i_H%E1%BB%99i_An.JPG",
    "source": "https://commons.wikimedia.org/wiki/File:B%C3%A0i_ch%C3%B2i_H%E1%BB%99i_An.JPG",
    "author": "LÊ TẤN LỘC",
    "license": "https://creativecommons.org/licenses/by-sa/3.0"
  },
  "Thác Tiên": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5e/Thac-tien-tai-khu-du-lich-cong-troi-dong-giang.jpg/960px-Thac-tien-tai-khu-du-lich-cong-troi-dong-giang.jpg",
    "source": "https://commons.wikimedia.org/wiki/File%3AThac-tien-tai-khu-du-lich-cong-troi-dong-giang.jpg",
    "author": "Congtroidonggiang",
    "license": "https://creativecommons.org/licenses/by-sa/4.0"
  },
  "Thác Trứng Rồng": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d2/Thac-trung-rong-t%E1%BA%A1i-kdl-cong-troi-dong-giang.jpg/960px-Thac-trung-rong-t%E1%BA%A1i-kdl-cong-troi-dong-giang.jpg",
    "source": "https://commons.wikimedia.org/wiki/File%3AThac-trung-rong-t%E1%BA%A1i-kdl-cong-troi-dong-giang.jpg",
    "author": "Congtroidonggiang",
    "license": "https://creativecommons.org/licenses/by-sa/4.0"
  },
  "Bảo tàng Đà Nẵng": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/2/2b/B%E1%BA%A3o_t%C3%A0ng_%C4%90%C3%A0_N%E1%BA%B5ng.jpeg",
    "source": "https://commons.wikimedia.org/wiki/File:B%E1%BA%A3o_t%C3%A0ng_%C4%90%C3%A0_N%E1%BA%B5ng.jpeg",
    "author": "Linhcandng",
    "license": "https://creativecommons.org/licenses/by-sa/3.0"
  },
  "Non Nước": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/Non_nuoc_Basket_boats.jpg/960px-Non_nuoc_Basket_boats.jpg",
    "source": "https://commons.wikimedia.org/wiki/File%3ANon_nuoc_Basket_boats.jpg",
    "author": "Vyacheslav Argenberg",
    "license": "https://creativecommons.org/licenses/by/2.0"
  },
  "Đèo Hải Vân": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/4/4e/Hai_Van_pass.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Hai_Van_pass.jpg",
    "author": "terence",
    "license": "https://creativecommons.org/licenses/by/2.0"
  },
  "Âm Phủ": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/7/78/Thuy_Son_Am_Phu_Cave_2.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Thuy_Son_Am_Phu_Cave_2.jpg",
    "author": "Christophe95",
    "license": "https://creativecommons.org/licenses/by-sa/4.0"
  },
  "Sông Hàn": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4f/Han_River.jpg/960px-Han_River.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Han_River.jpg",
    "author": "Pthhieubilly",
    "license": "https://creativecommons.org/licenses/by-sa/3.0"
  },
  "Sông Cổ Cò": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/29/C%E1%BA%A7u_C%E1%BB%95_C%C3%B2.jpg/960px-C%E1%BA%A7u_C%E1%BB%95_C%C3%B2.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:C%E1%BA%A7u_C%E1%BB%95_C%C3%B2.jpg",
    "author": "Lê Huỳnh Bộ",
    "license": "https://creativecommons.org/licenses/by-sa/4.0"
  }
};
const onlineNotes:Record<string,string>={
  "Sông Cổ Cò": "Cầu Cổ Cò bắc qua sông Cổ Cò",
  "Bảo tàng Đà Nẵng": "Ảnh tư liệu Bảo tàng Đà Nẵng năm 2018, trước khi chuyển địa điểm",
  "Thác Tiên": "Thác Tiên tại Cổng Trời Đông Giang",
  "Thác Trứng Rồng": "Thác Trứng Rồng tại Cổng Trời Đông Giang",
  "Non Nước": "Thuyền thúng trên bãi biển Non Nước",
  "Bài chòi": "Bài chòi ở Hội An",
  "Suối khoáng nóng Núi Thần Tài": "Công viên suối khoáng nóng Núi Thần Tài",
  "An Bàng": "Bãi biển An Bàng tháng 11/2024"
};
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
export function QuickGallery({id,group,photo,switchGroup,pick,speak}:{
  id:string;group:number;photo:string;switchGroup:(i:number)=>void;pick:(name:string)=>void;speak?:(text:string)=>void
}) {
  const groups=shelves[id];
  const external=online[photo];
  const pageUrl=sourcePages[photo];
  const reference=galleryReferences[photo];
  const credit=galleryPhotoCredits[pictures[photo]];
  const itemIndex=groups[group][1].indexOf(photo);
  const streamRef=id==='g1-station-3' && itemIndex>=0 ? streamRefs[group]?.[itemIndex] : undefined;
  const focusPhoto=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(photo) focusPhoto.current?.scrollIntoView({block:'nearest'});
  },[photo]);
  return <>
    {groups.length>1 && <div style={{display:'flex',gap:6,flexWrap:'wrap',paddingBottom:8}}>
      {groups.map(([title],i)=><button type="button" key={title} aria-pressed={i===group}
        style={{flexShrink:0,borderRadius:14,padding:'8px 12px',minHeight:44,background:i===group?'#ffdf85':'#fff'}}
        onClick={()=>switchGroup(i)}>{title}</button>)}
    </div>}
    <p style={{fontSize:14}}>Chạm vào tên để nghe đọc. {group+1}/{groups.length}</p>
    <div ref={focusPhoto} style={{scrollMarginTop:60}}>
    {reference && <article aria-label={'Kiến thức về '+photo} style={{background:'#e0f6fa',padding:12,borderRadius:16,marginBottom:8}}>
      <strong>{photo}</strong>
      <p>{reference[0]}</p>
      {speak && <button type="button" onClick={()=>speak(reference[0])}
        style={{minHeight:44,color:'#075e75',fontWeight:700}}>🔊 Nghe kiến thức</button>}
      <p style={{fontSize:14}}>Chưa có ảnh riêng được đối chiếu. Em có thể đọc tư liệu cùng thầy cô hoặc ba mẹ.</p>
      <details style={{fontSize:14}}>
        <summary style={{cursor:'pointer',padding:'10px 0'}}>Nguồn kiến thức</summary>
        <SourceLink href={reference[2]}>{reference[1]}</SourceLink>
      </details>
    </article>}
    {pageUrl && <aside style={{background:'#e0f6fa',padding:12,borderRadius:16}}>
      <strong>{photo}</strong>
      <p>Em cùng thầy cô hoặc ba mẹ đọc tư liệu tại trang nguồn nhé! Ảnh trong bài có thể là ảnh bối cảnh.</p>
      <SourceLink href={pageUrl}>Xem tư liệu tại {new URL(pageUrl).hostname}</SourceLink>
    </aside>}
    {external && <figure>
      <LearningImage key={photo} src={external.url} referrerPolicy="no-referrer" honestFallback alt={photo} style={{width:'100%',height:'27vh',objectFit:'contain'}}/>
      <figcaption style={{textAlign:'center'}}>{onlineNotes[photo]||photo} · {external.author} · <a href={external.source} target="_blank" rel="noreferrer" style={{textDecoration:'underline'}}>Wikimedia Commons</a> · <a href={external.license} target="_blank" rel="noreferrer" style={{textDecoration:'underline'}}>CC {external.license.split('/licenses/')[1].toUpperCase().replace('/',' ')}</a></figcaption>
    </figure>}
    {photo && pictures[photo] && <figure>
      <LearningImage key={photo} src={pictures[photo]} honestFallback alt={photo}
        style={{width:'100%',height:'28vh',objectFit:'contain'}}/>
      <figcaption style={{textAlign:'center',fontWeight:700,overflowWrap:'anywhere'}}>{credit?.caption||photoNotes[photo]||photo}</figcaption>
      <details style={{fontSize:14,overflowWrap:'anywhere'}}>
        <summary style={{cursor:'pointer',padding:'10px 0'}}>Nguồn ảnh</summary>
        {credit ? <>
          {credit.author && <p>Ghi công theo hồ sơ: {credit.author}</p>}
          {credit.credit && <p>{credit.credit}</p>}
          {credit.sourceUrl && <SourceLink href={credit.sourceUrl}>Trang nguồn ảnh</SourceLink>}
          {credit.license && <p>Quyền sử dụng: {credit.license}</p>}
          {credit.licenseUrl && <SourceLink href={credit.licenseUrl}>Điều khoản giấy phép</SourceLink>}
          {credit.changes && <p style={{fontSize:12}}>Xử lý ảnh: {credit.changes}</p>}
          {credit.reviewNeeded && <p>Chưa xác nhận được nguồn ảnh gốc; không dùng ảnh này làm minh chứng nguồn độc lập.</p>}
        </> : <p>{photoNotes[photo]||'Chưa có hồ sơ nguồn ảnh chi tiết.'}</p>}
      </details>
    </figure>}
    {!reference && streamRef!==undefined && <details style={{fontSize:14}}>
      <summary style={{cursor:'pointer',padding:'10px 0'}}>Nguồn tên địa danh</summary>
      {typeof streamRef==='number' && streamSources[streamRef] ?
        <SourceLink href={streamSources[streamRef]}>Tư liệu địa danh · {new URL(streamSources[streamRef]).hostname}</SourceLink> :
        <p>{sourceLabel(String(streamRef))}</p>}
    </details>}
    </div>
    {([1,2,3,4] as const).map(withImage=>{
      const items=groups[group][1].filter(name=>(pictures[name]?1:online[name]?2:sourcePages[name]?3:4)===withImage);
      if(!items.length)return null;
      return <React.Fragment key={String(withImage)}>
      <h3 style={{marginTop:12,fontWeight:800}}>{withImage===1?'Góc ảnh':withImage===2?'Chạm để xem ảnh trực tuyến':withImage===3?'Đọc tư liệu cùng người lớn':'Tìm hiểu và nghe tên'}</h3>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(126px,100%),1fr))',gap:8,marginTop:8}}>
      {items.map(name=><button type="button" key={name} aria-pressed={photo===name}
        onClick={()=>pick(name)} style={{background:photo===name?'#d4f3fa':'white',border:'1px solid #9ecdd7',minHeight:48,
          fontSize:16,lineHeight:1.3,padding:7,borderRadius:12,fontWeight:600}}>
        {pictures[name] && <LearningImage src={pictures[name]} alt="" loading="lazy" honestFallback
          style={{width:'100%',height:78,objectFit:'cover',borderRadius:8,marginBottom:5}}/>}
        {online[name]?"📷 ":""}{name}
      </button>)}
    </div>
    </React.Fragment>;})}
    {groups.length>1 && <button type="button" style={{minHeight:44,color:'#075e75',fontWeight:700}}
      onClick={()=>switchGroup((group+1)%groups.length)}>Xem nhóm tiếp theo ›</button>}
  </>;
}
