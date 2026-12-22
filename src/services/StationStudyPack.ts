import type { Station, ExplorationHotspot } from '../types';

// No learner records, answers, browser storage, API endpoints or external fetches.
// The exported HTML is an independent read/listen handout, not an offline game.
const MAX_MEDIA_BYTES=8*1024*1024;
const MAX_FILE_BYTES=2*1024*1024;
const escapeHtml=(text:unknown)=>String(text??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const imagePath=/^\/(?:learning\/|images\/real-photos\/)[a-zA-Z0-9_./-]+\.(?:webp|png|jpe?g|avif)$/i;
const audioPath=/^\/audio\/stage1\/grade[1-5]\/[a-z0-9.-]+\.mp3$/i;
const safePath=(path:string,pattern:RegExp)=>pattern.test(path)&&!path.split('/').some(part=>part==='..'||part==='.')&&!path.includes('//');
type MediaType='image'|'audio';

export interface StudyPack {
  html:string;
  filename:string;
  pointCount:number;
  photoCount:number;
  audioCount:number;
}

type Options={includeMedia:boolean;origin:string;recording:(point:ExplorationHotspot)=>string|undefined;fetcher?:typeof fetch;signal?:AbortSignal;onProgress?:(done:number,total:number)=>void};

async function readMedia(path:string,type:MediaType,options:Options,remaining:number):Promise<{url:string;size:number}|undefined>{
  if(!safePath(path,type==='image'?imagePath:audioPath)||remaining<=0||options.signal?.aborted)return;
  const limit=Math.min(MAX_FILE_BYTES,remaining);
  const controller=new AbortController();
  const abort=()=>controller.abort();
  options.signal?.addEventListener('abort',abort,{once:true});
  const timer=setTimeout(abort,5000);
  let reader:ReadableStreamDefaultReader<Uint8Array>|undefined;
  try{
    const origin=new URL(options.origin).origin;
    const url=new URL(path,origin);
    if(url.origin!==origin)return;
    const response=await (options.fetcher||fetch)(url.href,{credentials:'omit',redirect:'error',signal:controller.signal});
    const mime=(response.headers.get('content-type')||'').split(';')[0].toLowerCase();
    const validMime=type==='image'?['image/webp','image/png','image/jpeg','image/avif'].includes(mime):mime==='audio/mpeg';
    if(!response.ok||!response.body||!validMime||Number(response.headers.get('content-length'))>limit){await response.body?.cancel().catch(()=>{});return;}
    reader=response.body.getReader();
    const chunks:Uint8Array[]=[];let size=0;
    while(true){const result=await reader.read();if(result.done)break;size+=result.value.byteLength;if(size>limit){await reader.cancel();return;}chunks.push(result.value);}
    if(!size||controller.signal.aborted)return;
    const bytes=new Uint8Array(size);let offset=0;
    for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
    let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return {url:`data:${mime};base64,${btoa(binary)}`,size};
  }catch{return undefined;}finally{reader?.releaseLock();clearTimeout(timer);options.signal?.removeEventListener('abort',abort);}
}

export async function createStudyPack(station:Station,options:Options):Promise<StudyPack>{
  let remaining=MAX_MEDIA_BYTES,photoCount=0,audioCount=0;
  const sections:string[]=[];
  for(const [index,point] of station.hotspots.entries()){
    if(options.signal?.aborted)throw new Error('Đã hủy tạo học liệu.');
    // Only explicitly redistributable photos with their attribution may be embedded.
    const photoAllowed=['ALLOWED','OWNED_BY_SCHOOL'].includes(point.mediaRights||'')&&Boolean(point.mediaCredit?.trim());
    const recording=options.includeMedia?options.recording(point):undefined;
    const photo=options.includeMedia&&photoAllowed?await readMedia(point.image,'image',options,remaining):undefined;
    if(photo){remaining-=photo.size;photoCount++;}
    const audio=recording?await readMedia(recording,'audio',options,remaining):undefined;
    if(audio){remaining-=audio.size;audioCount++;}
    if(options.signal?.aborted)throw new Error('Đã hủy tạo học liệu.');
    sections.push(`<section><h2>${escapeHtml(point.titleVi)}</h2>${point.subtitleVi?`<p class="sub">${escapeHtml(point.subtitleVi)}</p>`:''}${photo?`<figure><img src="${photo.url}" alt="${escapeHtml(point.titleVi)}"><figcaption>${escapeHtml(point.mediaCredit)}</figcaption></figure>`:point.image?'<p class="note">Ảnh không kèm trong tệp; em có thể xem tại ứng dụng khi có mạng.</p>':''}<p>${escapeHtml(point.narrationVi)}</p>${point.keyFactVi?`<aside><strong>Điều cần nhớ:</strong> ${escapeHtml(point.keyFactVi)}</aside>`:''}${audio?`<p class="audio-label">Nghe thuyết minh</p><audio controls preload="none" src="${audio.url}">Thiết bị chưa hỗ trợ nghe tệp này.</audio>`:''}${point.sources?.length?`<p class="note sources">Nguồn điểm khám phá: ${point.sources.map(escapeHtml).join(' · ')}</p>`:''}</section>`);
    options.onProgress?.(index+1,station.hotspots.length);
  }
  const title=escapeHtml(station.titleVi);
  const sources=station.sources.map(source=>`<li>${escapeHtml(source.title)} – ${escapeHtml(source.organization)}${source.url?` · ${escapeHtml(source.url)}`:''}${source.verified?'':' (chưa xác minh)'}</li>`).join('');
  const html=`<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; media-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${title} – CHẠM ĐÀ NẴNG</title><style>body{margin:0;background:#fff8eb;color:#173145;font:17px/1.7 system-ui,sans-serif}main{max-width:760px;margin:auto;padding:18px}header,section,footer{background:white;padding:18px;margin-bottom:16px;border:1px solid #f1d8ab;border-radius:18px;overflow-wrap:anywhere}h1,h2{line-height:1.3;margin:.35em 0;color:#075985}h1{font-size:1.7rem}h2{font-size:1.25rem}p{margin:.7em 0}aside{background:#fff4d5;border-left:4px solid #d97706;padding:12px;border-radius:8px}.sub{font-weight:600;color:#a34a12}.note,figcaption{font-size:.82rem;color:#526475}figure{margin:14px 0}img{max-width:100%;max-height:360px;object-fit:contain;border-radius:10px}audio{width:100%;max-width:100%}li{margin:.5em 0}@media print{body{background:white;font:12pt/1.5 serif}main{padding:0}header,section,footer{border:none;padding:8px;break-inside:avoid}audio,.audio-label{display:none}}</style></head><body><main><header><strong>CHẠM ĐÀ NẴNG · Khối ${escapeHtml(station.grade)}</strong><h1>${title}</h1><p>${escapeHtml(station.subtitleVi)}</p><p><strong>${station.hotspots.length} điểm khám phá · ${photoCount} ảnh · ${audioCount} thuyết minh</strong></p><p class="note">Học liệu đọc và nghe ngoại tuyến; không thay thế trò chơi, không cấp thưởng và không ghi tiến độ. Có thể in hoặc mở bằng trình duyệt.</p></header>${sections.join('')}<footer><h2>Nguồn học liệu</h2><p>${escapeHtml(station.officialCurriculumReference)}</p>${sources?`<ul>${sources}</ul>`:''}<p class="note">Thông tin nguồn được giữ theo trạm. Ảnh chưa rõ quyền sử dụng hoặc chỉ cho phép liên kết không được nhúng.</p></footer></main></body></html>`;
  return {html,filename:`cham-da-nang-khoi-${station.grade}-${station.id.replace(/[^a-zA-Z0-9_-]/g,'-')}-hoc-lieu.html`,pointCount:station.hotspots.length,photoCount,audioCount};
}
