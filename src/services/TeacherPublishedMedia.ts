// Source-linked teaching media. This layer does not alter any student station.
import {REAL_PHOTOS,realPointGallery} from '../data/realPhotos';
import {GRADE1_MEDIA} from '../data/grade1Media';
import {GRADE2_MEDIA} from '../data/grade2Media';
import {GRADE3_MEDIA} from '../data/grade3Media';
import {GRADE45_MEDIA} from '../data/grade45Media';
import {GRADE5_MEDIA} from '../data/grade5Media';
import type {Station,ExplorationHotspot} from '../types';
import {galleryPhotoCredits} from '../components/station/galleryKnowledge';

type RecordMedia = {src:string;id?:string;subject?:string;caption?:string;author?:string;date?:string;license?:string;licenseUrl?:string;sourceUrl?:string;kind?:string;rights?:string;changes?:string;document?:string;credit?:string};
export type TeachingPhoto={src:string;caption:string;author:string;date:string;license:string;licenseUrl:string;sourceUrl:string;changes:string;local:boolean};
export type MediaAudit={status:'open-local'|'source-only'|'unclassified'|'illustration'|'external-unverified';original:string;source:string;credit:string;license:string;caption:string};

const registry:RecordMedia[]=[...REAL_PHOTOS,...GRADE1_MEDIA,...GRADE2_MEDIA,...GRADE3_MEDIA,...GRADE45_MEDIA,...GRADE5_MEDIA] as RecordMedia[];
for(const [id,date] of [['huyen-khong','01/08/2024'],['am-phu','29/07/2018'],['my-son','03/04/2024'],['chua-cau','01/08/2024']]){
 const src='/learning/discovery/reviewed/'+id+'.jpg',credit=galleryPhotoCredits[src];
 if(credit)registry.push({...credit,src,id:'reviewed-'+id,date});
}
const isHttps=(url:string|undefined):url is string=>!!url&&/^https:\/\//i.test(url);
export function openLicense(value:string|undefined){
 return !!value&&/^(CC BY(?:-SA)?(?: [\d.]+)?|CC0(?: 1\.0)?|PUBLIC_DOMAIN)$/i.test(value.trim());
}
const asPhoto=(r:RecordMedia):TeachingPhoto|undefined=>{
 if(!r.src.startsWith('/')||r.kind==='illustration'||r.kind==='map'||!openLicense(r.license)||!r.author||!isHttps(r.sourceUrl))return undefined;
 return {src:r.src,caption:r.caption||r.subject||'',author:r.author,date:r.date||'Chưa ghi ngày chụp',license:r.license!,licenseUrl:r.licenseUrl||'',sourceUrl:r.sourceUrl,changes:r.changes||'Theo hồ sơ nguồn',local:true};
};
// New source candidates: rights and subjects checked at Commons file pages, but
// the network returned HTTP 429 for the browser. They are links, NOT verified
// offline image assets or active embedded photos; no claim of successful download.
export const teacherPhotoCandidates:Record<string,TeachingPhoto[]> = {
 'hoi-an-pho-co':[{src:'',caption:'Toàn cảnh sông Thu Bồn ở Hội An, ảnh năm 2020.',author:'Kuroczynski',date:'06/01/2020',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',sourceUrl:'https://commons.wikimedia.org/wiki/File:Thu_Bon_river_IMG_3966.jpg',changes:'Chưa tải tệp',local:false}],
 'hoi-an-cong-trinh':[{src:'',caption:'Chùa Cầu, Hội An; ảnh tư liệu trước đợt tu bổ gần đây.',author:'Ljuba brank',date:'23/10/2023',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',sourceUrl:'https://commons.wikimedia.org/wiki/File:16_Hoi_An_(7).jpg',changes:'Chưa tải tệp',local:false}],
 'hoi-an-hoat-dong':[{src:'',caption:'Đèn lồng đỏ tại Hội An; không đại diện toàn bộ hoạt động lễ hội.',author:'Lishuilynn',date:'17/02/2018',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',sourceUrl:'https://commons.wikimedia.org/wiki/File:Hoi_An_lanterns.jpg',changes:'Chưa tải tệp',local:false}],
 'g4-station-2-textbook-point-3':[{src:'',caption:'Chi tiết mặt đứng và hình chạm ở khu đền tháp Mỹ Sơn, không phải hiện vật tại bảo tàng.',author:'© Superbass / CC-BY-SA-4.0 (via Wikimedia Commons)',date:'03/04/2024',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',sourceUrl:'https://commons.wikimedia.org/wiki/File:2024-04-03-My_Son-3834167A3834.jpg',changes:'Chưa tải tệp',local:false}],
 'g4-thu-bon-hon-kem-textbook-point-2':[{src:'',caption:'Một đoạn sông Thu Bồn giữa Mỹ Sơn và Hội An, ảnh tư liệu năm 2018.',author:'Christophe95',date:'27/07/2018',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',sourceUrl:'https://commons.wikimedia.org/wiki/File:Thu_Bon_River_1.jpg',changes:'Chưa tải tệp',local:false}],
};
// Additional uses of already shipped open photographs; each is curated for
// the specific point, with the original caption (including its limitations).
const teachingGalleryBindings:Record<string,string[]> = {
 'hoi-an-cong-trinh':['reviewed-chua-cau'],
 'g4-station-2-textbook-point-1':['reviewed-my-son'],
 'nghs-hang-dong-chua':['reviewed-huyen-khong','reviewed-am-phu'],
 'g2s3-huynh':['huynh-thuc-khang'],
 'g3-4-point-1':['nam-o'], // village context, not a production workshop
 'g3-5-point-1':['tho-quang-2024','tho-quang-day'], // actual local shore
 'g3-5-point-4':['tho-quang-day','thung-my-khe'], // use of finished baskets
 'g5-lua-ma-chau-textbook-point-5':['ma-chau'], // product, not loom
 'g5-station-3-textbook-point-6':['hai-van','hai-van-2024','bana'],
 'g5-station-3-textbook-point-2':['hai-van-2024','hai-van'],
 'g4-thu-bon-hon-kem-textbook-point-1':['hon-kem'], // different river reach
};
export function teachingPhotoSet(station:Station,point:ExplorationHotspot):TeachingPhoto[]{
 const index=station.hotspots.findIndex(p=>p.id===point.id);
 const items=[...registry.filter(r=>r.src===point.image),...(index>=0?realPointGallery(station.id,index):[]),...registry.filter(r=>r.id&&teachingGalleryBindings[point.id]?.includes(r.id))] as RecordMedia[];
 const result:TeachingPhoto[]=[];
 for(const item of items){const p=asPhoto(item);if(p&&p.caption&&!result.some(x=>x.src===p.src))result.push(p);}
 return result;
}
export function auditPointMedia(station:Station,point:ExplorationHotspot):MediaAudit{
 const matches=registry.filter(r=>r.src===point.image);
 const good=matches.map(asPhoto).find(Boolean);
 const entry=matches[0];
 const status=good?'open-local':entry?.kind==='illustration'||entry?.kind==='map'?'illustration':entry?'source-only':point.image?.startsWith('/')?'unclassified':'external-unverified';
 return {status,original:point.image,source:good?.sourceUrl||entry?.sourceUrl||entry?.document||'',credit:good?.author||entry?.author||entry?.credit||point.mediaCredit||'',license:good?.license||entry?.license||entry?.rights||'Chưa xác minh quyền tái sử dụng',caption:good?.caption||entry?.caption||entry?.subject||point.titleVi};
}
