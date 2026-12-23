import type {Station,ExplorationHotspot} from '../types';
import {teachingPhotoSet,teacherPhotoCandidates,type TeachingPhoto} from './TeacherPublishedMedia';
import {GEO_LESSON_POINTS} from '../features/stations/explorationResources';

export const SMART_PROGRAM_VERSION='2026-12-23-preview-v1';
export type TeachingMode='quick'|'theme'|'full';
export type GeoLocation={name:string;lat:number;lon:number;description?:string;accuracy:'approximate'|'verified';stationId:string};
export type ProgramSlide={id:string;kind:'opening'|'point'|'connection'|'summary';title:string;body:string;prompt:string;answer?:string;stationId?:string;stationTitle?:string;originalGrade?:number;point?:ExplorationHotspot;station?:Station;photos:TeachingPhoto[];sourceCandidates:TeachingPhoto[];sources:string[];options?:{id:string;textVi:string;isCorrect:boolean}[]};
export type TeachingProgram={version:string;grade:number;stationIds:string[];mode:TeachingMode;minutes:number;suggestedMinutes:number;warning:string;title:string;slides:ProgramSlide[];locations:GeoLocation[];linkedTopic:string|null};
const HERITAGE='g2-station-4',MYSON='g4-station-2',RIVER='g4-thu-bon-hon-kem';
const UNESCO_HOI='https://whc.unesco.org/en/list/948/', UNESCO_MY='https://whc.unesco.org/en/list/949/', MYSON_RIVER='https://mysonsanctuary.com.vn/gioi-thieu/lich-su-van-hoa.html';
export const linkedTopics=[
 {id:'thu-bon-two-heritages',title:'Một dòng sông – hai di sản thế giới',ordered:[MYSON,RIVER,HERITAGE],sources:[UNESCO_HOI,UNESCO_MY,MYSON_RIVER],intro:'Chỉ vị trí Mỹ Sơn, sông Thu Bồn và Hội An. Tìm hiểu từng điểm, rồi so sánh.',connection:'Mỹ Sơn là nơi lưu dấu kiến trúc, tín ngưỡng Chăm Pa. Suối từ thung lũng Mỹ Sơn nối với sông Thu Bồn; Hội An là đô thị thương cảng cổ gần cửa sông. Hai di sản được UNESCO ghi danh riêng biệt, không phải một quần thể và không phải một di sản tiếp nối trực tiếp di sản kia. Bảo tàng Điêu khắc Chăm Đà Nẵng là một địa điểm khác với Mỹ Sơn.',question:'Dòng sông giúp em nhận ra mối liên hệ về không gian nào giữa hai địa danh? Mỗi di sản có giá trị riêng gì?'},
 {id:'two-world-heritages',title:'Hai di sản văn hóa vật thể trên quê hương Đà Nẵng',ordered:[HERITAGE,MYSON],sources:[UNESCO_HOI,UNESCO_MY],intro:'Chỉ lần lượt vị trí Đô thị cổ Hội An và Thánh địa Mỹ Sơn. Em đã đến nơi nào?',connection:'Hai di sản có những giá trị riêng: Hội An lưu giữ dấu ấn của đô thị thương cảng và giao lưu văn hóa; Mỹ Sơn lưu giữ đền tháp, kiến trúc và nghệ thuật Chăm Pa. Cả hai được UNESCO ghi danh năm 1999. Bảo tàng Điêu khắc Chăm là địa điểm riêng.',question:'Em ấn tượng chi tiết gì ở từng di sản? Chúng ta có thể làm gì để gìn giữ di sản?'},
] as const;

const clean=(s:string)=>s.replace(/^\d+[.)]\s*/,'').trim();
const empty=(id:string,kind:ProgramSlide['kind'],title:string,body:string,prompt:string,sources:string[]=[]):ProgramSlide=>({id,kind,title,body,prompt,photos:[],sourceCandidates:[],sources});
const stationPrompt=(station:Station,grade:number)=>{
 if(station.themeId==='IV'||/nghề|làng lụa|nước mắm|chiếu|đúc đồng/i.test(station.titleVi))return grade<=2?'Em nhận ra sản phẩm nào? Người thợ làm gì?':'Quan sát nguyên liệu, thao tác và sản phẩm. Vì sao cần giữ nghề?';
 if(station.themeId==='II'||/di sản|di tích|tượng|lịch sử/i.test(station.titleVi))return grade<=2?'Con thấy chi tiết nào đặc biệt?':'Quan sát dấu tích, vật liệu hoặc hình dáng. Chi tiết nào giúp em hiểu giá trị lịch sử?';
 if(station.themeId==='I')return 'Em quan sát thấy những cảnh vật gì? Em có thể làm gì để giữ môi trường sạch đẹp?';
 return 'Em nhận ra hoạt động nào? Hãy kể một điều em muốn tìm hiểu thêm.';
};
export function makeSmartProgram(stations:readonly Station[],stationIds:readonly string[],grade:number,mode:TeachingMode):TeachingProgram{
 if(!Number.isInteger(grade)||grade<1||grade>5)throw Error('Chọn khối lớp 1–5.');
 const requested=[...new Set(stationIds)];
 if(!requested.length||requested.length>25)throw Error('Chọn từ 1 đến 25 trạm.');
 const selected=requested.map(id=>{const s=stations.find(row=>row.id===id);if(!s)throw Error('Trạm không còn trong kho: '+id);return structuredClone(s);});
 if(selected.some(s=>!s.hotspots.length))throw Error('Có trạm chưa có học liệu khám phá.');
 const topic=linkedTopics.find(t=>t.ordered.length===selected.length&&t.ordered.every(id=>requested.includes(id)));
 const ordered=topic?topic.ordered.map(id=>selected.find(s=>s.id===id)!):selected;
 const minutes=mode==='quick'?3:mode==='theme'?15:35;
 const suggestedMinutes=Math.max(minutes,ordered.length+2);
 const warning=suggestedMinutes>minutes?'Có '+ordered.length+' trạm; đề xuất ít nhất '+suggestedMinutes+' phút để giữ đủ trạm đã chọn. Không tự bỏ trạm.':'';
 const title=topic?.title||(ordered.length===1?ordered[0].titleVi:'Hành trình '+ordered.length+' điểm đến');
 const locations:GeoLocation[]=ordered.flatMap(s=>(GEO_LESSON_POINTS[s.id]||[]).filter(p=>!(topic&&s.id===MYSON&&p.name.includes('Bảo tàng'))).map(p=>({...p,stationId:s.id})));
 const opening=empty('opening','opening',title,topic?.intro||(ordered.length===1?'Hôm nay cùng khám phá: '+title+'.':'Mỗi trạm có nội dung riêng; cùng khám phá lần lượt các điểm đến.'),topic?'Em nhận ra địa danh nào?':stationPrompt(ordered[0],grade),topic?[...topic.sources]:[]);
 const slides:ProgramSlide[]=[opening];
 const pointBudget=mode==='quick'?1:mode==='theme'?Math.max(1,Math.floor((minutes-3)/ordered.length)):Math.max(1,Math.floor((minutes-7)/ordered.length));
 for(const station of ordered){
  // The module uses the existing points in their approved order. In short
  // modes, allocate enough time for each selected station rather than skipping
  // any selection; the complete lesson includes all points when time allows.
  const points=[...station.hotspots];
  const available=mode==='quick'?points.slice(0,1):points.slice(0,Math.min(points.length,pointBudget));
  for(const point of available){
   const photos=teachingPhotoSet(station,point);
   const interaction=point.interaction;
   slides.push({id:station.id+':'+point.id,kind:'point',title:clean(point.titleVi),stationTitle:station.titleVi,stationId:station.id,originalGrade:station.grade,point,station,body:mode==='quick'?(point.keyFactVi||point.narrationVi):point.narrationVi,prompt:interaction?.questionVi||stationPrompt(station,grade),answer:interaction?.options.filter(o=>o.isCorrect).map(o=>o.textVi).join('; ')||point.keyFactVi,options:interaction?.options,photos,sourceCandidates:teacherPhotoCandidates[point.id]||[],sources:point.sources||[]});
  }
 }
 if(topic)slides.push(empty('connection','connection','Kết nối hiểu biết',topic.connection,topic.question,[...topic.sources]));
 const summary=empty('summary','summary','Cùng chia sẻ',ordered.map(s=>s.titleVi).join(' · '),grade<=2?'Nói một điều em nhớ và một việc em có thể làm để yêu quê hương.':'Nêu một chi tiết đã học, giải thích ý nghĩa và đề xuất một việc làm phù hợp.');
 if(mode==='full')summary.body+='\nSản phẩm: '+(grade<=2?'Tranh hoặc lời kể ngắn.':'Phiếu quan sát hoặc 3–5 câu trình bày.')+'\nĐánh giá: nêu đúng chi tiết; biết lắng nghe, giải thích và đề xuất việc làm.';
 slides.push(summary);
 return {version:SMART_PROGRAM_VERSION,grade,stationIds:ordered.map(s=>s.id),mode,minutes,suggestedMinutes,warning,title,slides,locations,linkedTopic:topic?.id||null};
}
export function storedTeachingChoice(raw:string|null,catalog:readonly Station[]):{grade:number;ids:string[];mode:TeachingMode}|null{
 try{const x=JSON.parse(raw||'null');if(!x||x.version!==SMART_PROGRAM_VERSION||!Number.isInteger(x.grade)||x.grade<1||x.grade>5||!['quick','theme','full'].includes(x.mode)||!Array.isArray(x.ids))return null;const valid=new Set(catalog.map(s=>s.id));return {grade:x.grade,mode:x.mode,ids:[...new Set<string>(x.ids.filter((id:unknown):id is string=>typeof id==='string'&&valid.has(id)))].slice(0,25)};}catch{return null;}
}
