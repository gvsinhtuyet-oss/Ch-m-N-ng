import React, {useRef, useState} from 'react';

const places = [
 ['Nam Ô','Ở Nam Ô, sông Cu Đê đổ ra biển. Bên bờ có ghềnh đá. Người dân nơi đây còn làm nước mắm. Em thử kể một món ăn nhà mình dùng với nước mắm nhé!','Sông nào gặp biển ở Nam Ô?','Sông Cu Đê'],
 ['Mân Thái','Ở Mân Thái, khi trời vừa sáng, thuyền về bờ, người mua và người bán gặp nhau ở chợ cá. Nếu đứng bên bờ biển lúc ấy, em nghĩ mình sẽ nghe thấy những âm thanh gì?','Chợ cá trong câu chuyện họp vào lúc nào?','Lúc bình minh'],
 ['Non Nước','Tên Non Nước vừa gợi nhớ một bãi biển vừa gợi nhớ làng nghề dưới chân núi Ngũ Hành Sơn. Những người thợ nơi đây khéo léo làm ra các sản phẩm từ đá.','Người thợ làng Non Nước dùng vật liệu gì?','Đá'],
 ['Mỹ An','Mỹ An là một bãi biển công cộng trên đường Võ Nguyên Giáp. Em hãy tưởng tượng mình cùng bạn đi dạo trên bãi cát. Em sẽ làm gì để giữ bờ biển sạch đẹp?','Nếu mang đồ ăn đến biển, em sẽ làm gì với vỏ bánh?','Bỏ vào thùng rác hoặc mang về.'],
 ['Phạm Văn Đồng','Bãi biển Phạm Văn Đồng nằm trên đường Võ Nguyên Giáp, cùng tên đường với bãi biển Mỹ An. Khi hẹn nhau đi biển, em cần nói rõ tên bãi biển để mọi người dễ tìm.','Chỉ nói tên đường đã đủ biết em đang kể về bãi biển nào chưa?','Chưa, vì nhiều bãi biển cùng nằm trên một con đường.']
];
const norm = (s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
export function seaAnswer(input:string){
 const q=norm(input);
 if (/^(em (da )?(di|den)|em thich|em da tung den) (bai )?bien (my khe|an bang|man thai|my an|nam o|non nuoc|pham van dong|cua dai)( roi)?$/.test(q))
   return 'Em nhớ nhất điều gì ở bãi biển ấy? Em thử kể bằng một câu bắt đầu với “Em nhớ nhất…” nhé!';
 if (/^(da nang (con )?co (nhung |nhieu |cac )?(bai )?bien( nao| khong| ko| nua)*|con (nhung )?(bai )?bien nao( nua)?( o da nang)?|ke ten cac bai bien o da nang)$/.test(q))
   return 'Ngoài Mỹ Khê, em có thể tìm hiểu biển Nam Ô, Mân Thái, Non Nước, Mỹ An và Phạm Văn Đồng. Em muốn nghe về nơi nào?';
 if (/^(bai )?bien nao co (ghenh )?da( dep)?$/.test(q)) return places[0][1];
 if (/^(o dau co cho ca|bien nao co cho ca)( binh minh)?$/.test(q)) return places[1][1];
 return places.find(([name])=>new RegExp('^(em muon (biet ve |tim hieu |kham pha )?|gioi thieu |ke ve )?(bai )?(bien )?'+norm(name)+'( co gi( hay| thu vi| dep)?| thi sao)?$').test(q))?.[1];
}
export function SeaExtra(){
 const modal=useRef<HTMLDialogElement>(null);
 const [index,select]=useState(0);
 const [show,reveal]=useState(false);
 const [name,story,question,answer]=places[index];
 return <>
 <button type="button" className="rounded-xl bg-cyan-100 px-3 py-2 text-sm font-bold text-cyan-950" onClick={()=>modal.current?.showModal ? modal.current.showModal() : modal.current?.setAttribute("open","")}>🌊 Khám phá thêm 5 bãi biển</button>
 <dialog ref={modal} aria-label="Biển quê em" style={{margin:'auto',width:'min(92vw,32rem)',maxHeight:'85vh',overflow:'auto',padding:18,borderRadius:20,color:'#16405a',background:'#f4fcff'}} className="backdrop:bg-slate-900/50">
 <div className="flex items-center justify-between"><strong>Biển quê em</strong><button type="button" style={{padding:10}} onClick={()=>modal.current?.close ? modal.current.close() : modal.current?.removeAttribute("open")}>Đóng ✕</button></div>
 <div style={{display:'flex',overflowX:'auto',gap:6,padding:'10px 0'}}>{places.map(([label],i)=><button type="button" key={label} aria-pressed={i===index} style={{whiteSpace:'nowrap',padding:'10px 14px',borderRadius:24,background:i===index?'#075e75':'#d4f3fa',color:i===index?'white':'#16405a'}} onClick={()=>{select(i);reveal(false)}}>{label}</button>)}</div>
 <section aria-live="polite" style={{lineHeight:1.6}}>
 <strong>{name}</strong><p>{story}</p>
 <div style={{background:'#fff2cc',padding:12,borderRadius:14,margin:'12px 0'}}><b>Thử tài</b><p>{question}</p>
 {show?<p>💡 {answer}</p>:<button type="button" style={{padding:'8px 0',textDecoration:'underline'}} onClick={()=>reveal(true)}>Xem gợi ý</button>}</div>
 <small>Em có thể đóng cửa sổ này và hỏi Trợ lý “{name} có gì thú vị?”</small>
 </section></dialog></>
}
