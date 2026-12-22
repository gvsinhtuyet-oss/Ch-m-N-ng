// Đợt 3: cầu nối giữa Kho tri thức Đợt 2 và trợ lý. Chỉ trả lời từ dữ liệu có sẵn,
// không dùng câu hỏi/đáp án chặng Thử thách làm tư liệu, không gọi AI hoặc cơ sở dữ liệu.
import {galleryReferences} from '../components/station/galleryKnowledge';
import {questionsFor,sourceLabel,sources} from '../components/station/knowledge';
import {discoveryAnswer,norm} from '../components/station/discovery';
import knowledge from '../data/assistantKnowledge.json';
import {learningExplanation} from './AssistantLearningEngine';
import type {AssistantRetrievalContext,AssistantRetrievalResult} from './DanangAssistantRetrievalService';

type Source = {label:string;url?:string};
type Hit = Pick<AssistantRetrievalResult,'answer'|'topic'|'sources'|'followUp'|'practice'|'found'|'confidence'|'layer'|'task'|'relatedStationTitle'|'relatedStationId'>;
const normalized=(text:string)=>norm(text)
  .replace(/^(?:cho em hoi |co oi |ban oi |tro ly oi )/,'')
  .replace(/ (?:a|nhi|nhe|vay|the)$/,'')
  .replace(/^tai sao /,'vi sao ').replace(/\bko\b/g,'khong');
const title=(text:string)=>text.replace(/^\d+[.)]\s*/,'').trim();
const entries=Object.entries(galleryReferences);
const galleryName=(name:string)=>entries.find(([key])=>normalized(key)===normalized(name))?.[0];
const sourceList=(ref:string):Source[]=>{
  const tokens=ref.split(',').map(token=>token.trim());
  const lines=tokens.filter(token=>!sources[token]);
  return [
    ...(lines.length?[{label:sourceLabel(lines.join(','))}]:[]),
    ...tokens.filter(token=>sources[token]).map(token=>({label:sourceLabel(token),url:sources[token]})),
  ];
};
const guard=(context:AssistantRetrievalContext)=>context.audience!=='teacher'&&context.stage===2;
const hit=(answer:string,topic:string,refs:Source[],extra:Partial<Hit>={}):Hit=>({
  answer,topic,sources:refs,found:true,confidence:'high',layer:'common',...extra,
});
const galleryHit=(key:string):Hit=>{
  const [answer,label,url]=galleryReferences[key];
  return hit(answer,key,[{label,url}],{followUp:'Em hãy chọn một điều vừa đọc và kể lại bằng lời của mình. Nếu cần biết thêm chi tiết, hãy cùng thầy cô đối chiếu nguồn.'});
};

// Match a whole question or an exact named object, not a substring of an unrelated question.
export function answerDiscoveryKnowledge(query:string,context:AssistantRetrievalContext={}):Hit|null {
  if(guard(context))return null;
  const q=normalized(query);
  if(!q)return null;
  const station=context.station;
  const card=station&&questionsFor(station.id).find(item=>normalized(item.q)===q);
  if(station&&card)return hit(card.a,station.titleVi,sourceList(card.ref),{layer:'station',relatedStationId:station.id,relatedStationTitle:station.titleVi});
  // Teacher prompts for the new reading objects: only use the source-backed fact,
  // never manufacture multiple-choice distractors or reserved assessment questions.
  if(context.audience==='teacher'){
    const task=q.match(/^(?:tao|soan|dat|goi y) (\d+|mot|hai|ba|bon|nam) cau hoi(?: trac nghiem)?(?: kem dap an)? ve (.+)$/);
    const activity=q.match(/^(?:goi y|thiet ke|to chuc) hoat dong (\d+) phut ve (.+)$/);
    const explicit=(task?.[2]||activity?.[2]||'').replace(/ (?:cho (?:hoc sinh )?)?(?:lop|khoi) [1-5]$/,'');
    const object=galleryName(explicit);
    if(object&&task){
      const tokens:Record<string,number>={mot:1,hai:2,ba:3,bon:4,nam:5};
      const count=tokens[task[1]]||Number(task[1]);
      if(count<1||count>5)return hit('Kho hỗ trợ 1 đến 5 câu hỏi mỗi lượt. Thầy cô chọn số câu trong khoảng này nhé.',object,galleryHit(object).sources||[],{confidence:'low'});
      const ref=galleryHit(object);
      const rows=[
        ['Em nêu một thông tin về '+object+'.',ref.answer],
        ['Em dựa vào đâu để kiểm tra thông tin này?',galleryReferences[object][1]],
        ['Em giải thích thông tin vừa học bằng lời của mình thế nào?','Nêu lại đúng ý trong tư liệu, không tự thêm dữ kiện.'],
        ['Chi tiết nào khiến em muốn tìm hiểu thêm?','Nêu một chi tiết đã đọc và một câu hỏi muốn đối chiếu.'],
        ['Em giới thiệu điều đã học với bạn bằng cách nào?','Nêu tên, một chi tiết có căn cứ và nguồn.'],
      ];
      return {...ref,task:'questions',followUp:undefined,answer:(/trac nghiem/.test(q)?'Chưa có bộ trắc nghiệm được đối chiếu cho thẻ này; dưới đây là câu tự luận.\n\n':'')+rows.slice(0,count).map(([question,answer],i)=>`**Câu ${i+1}. ${question}**\nGợi ý đáp án: ${answer}`).join('\n\n')};
    }
    if(object&&activity){
      const minutes=Number(activity[1]);const ref=galleryHit(object);
      if(minutes<3||minutes>20)return {...ref,confidence:'low',answer:'Khung hoạt động hỗ trợ 3 đến 20 phút. Thầy cô chọn thời lượng trong khoảng này.'};
      const first=minutes===3?.5:1;
      return {...ref,task:'activity',followUp:undefined,answer:`**Hoạt động ${minutes} phút · ${object}**\n${first} phút: Nêu tên, dự đoán điều muốn biết.\n${minutes-first-2} phút: Đọc thẻ kiến thức, chọn một chi tiết có căn cứ.\n1 phút: Học sinh chia sẻ bằng lời của mình.\n1 phút: Giáo viên đối chiếu một ý với nguồn.\n**Dữ kiện kiểm tra:** ${ref.answer}\nKhông cần ảnh riêng nếu chưa có tư liệu ảnh được xác minh.`};
    }
  }
  const target=q.replace(/^(?:(?:em muon |toi muon |hay )?(?:biet ve|tim hieu ve|tim hieu|gioi thieu ve|gioi thieu|ke em nghe ve|ke ve|giai thich|noi de hieu hon ve|noi don gian ve|cho vi du ve|hoi em mot cau de kiem tra ve|hoi em cau tiep theo ve|do em mot cau ve) )/,'')
    .replace(/ (?:la gi|co gi dac biet|co gi hay|co gi thu vi|thi sao|o dau)$/,'');
  let name=galleryName(target);
  if(!name&&/^(?:ke em nghe them di|noi tiep di|con gi nua|noi de hieu hon|cho vi du|hoi em mot cau de kiem tra|hoi em cau tiep theo)$/.test(q))
    name=galleryName(context.previousTopic||'');
  if(name){
    const result=galleryHit(name);
    if(/^(?:hoi em|do em)/.test(q)){
      const sequence=Math.max(0,Math.floor(context.practiceIndex||0))%2;
      const question=sequence===0?'Em hãy nêu một điều em biết về '+name+'.':'Em dựa vào nguồn nào để kiểm tra điều em biết về '+name+'?';
      return {...result,answer:'Em thử trả lời rồi tự đối chiếu với nguồn nhé!',task:'practice',followUp:undefined,
        practice:{id:'discovery-reading-'+normalized(name)+'-'+sequence,topicId:'discovery-reading-'+normalized(name),topic:name,question,
          answer:sequence===0?result.answer:galleryReferences[name][1],explanation:'Đối chiếu với thẻ kiến thức và trang nguồn; không tự thêm dữ kiện. Phần luyện này không chấm điểm tự động.',hint:'Em nhớ lại tên, một chi tiết và nguồn đã đọc.',sequence}};
    }
    if(/ o dau$/.test(q))return {...result,answer:'Tư liệu hiện có cho biết: '+result.answer+' Mình chưa xác nhận địa chỉ cụ thể hoặc đường đi; em nhờ người lớn đối chiếu nguồn nhé.'};
    if(/^cho vi du/.test(q))return {...result,answer:'Ví dụ cách vận dụng: Em có thể làm một thẻ giới thiệu '+name+', ghi tên, một thông tin trong tư liệu và nguồn đọc. '+result.answer};
    if(/^(?:ke em nghe them di|noi tiep di|con gi nua)$/.test(q))return {...result,answer:'Mình hiện có thông tin đã đối chiếu sau: '+result.answer+' Mình chưa có căn cứ để kể thêm dữ kiện khác.'};
    return result;
  }
  if(station&&context.audience!=='teacher'&&!context.pendingTask){
    const legacy=discoveryAnswer(station.id,query);
    if(legacy)return hit(legacy,station.titleVi,[{label:'Nội dung biên soạn trong Khám phá thêm · '+station.titleVi}],{layer:'station',relatedStationId:station.id,relatedStationTitle:station.titleVi});
  }
  return null;
}

const guideQuery=(query:string)=>normalized(query).match(/^(?:goi y (?:cho em |cho hoc sinh |cach )*|giup em |em muon )?(?:luyen )?(noi|viet|ke)(?: (?:ve|chu de) (.+))?$/);
export function isDiscoveryGuideRequest(query:string):boolean {
  return Boolean(guideQuery(query));
}
const gradeFor=(query:string,context:AssistantRetrievalContext)=>{
  const explicitly=context.audience==='teacher'?Number(normalized(query).match(/\b(?:lop|khoi) ([1-5])$/)?.[1]):0;
  return explicitly||context.station?.grade||context.grade||3;
};
const guideTarget=(name:string,context:AssistantRetrievalContext,grade:number):{topic:string;fact:string;sources:Source[]}|null=>{
  const station=context.station;
  const active=/^(?:bai|chu de|tram) (?:dang hoc|nay|do)$/.test(name);
  const previous=name==='chu de vua hoi';
  const subject=previous?normalized(context.previousTopic||''):name;
  if(subject&&!active&&!previous){
    // explicit subject, only exact matches. Never silently substitute the current station.
    const object=galleryName(subject);
    if(object){const [fact,label,url]=galleryReferences[object];return {topic:object,fact,sources:[{label,url}]};}
    const card=knowledge.find(item=>[item.term,...item.aliases].some(alias=>normalized(alias)===subject));
    if(card)return {topic:card.term,fact:learningExplanation(card.id,grade),sources:[card.source]};
  }
  if(previous&&subject){
    const object=galleryName(subject);
    if(object){const [fact,label,url]=galleryReferences[object];return {topic:object,fact,sources:[{label,url}]};}
    const card=knowledge.find(item=>[item.term,...item.aliases].some(alias=>normalized(alias)===subject));
    if(card)return {topic:card.term,fact:learningExplanation(card.id,grade),sources:[card.source]};
  }
  if(!station)return null;
  const point=context.hotspot&&station.hotspots.some(p=>p.id===context.hotspot?.id)?context.hotspot:null;
  const stationMatch=subject===normalized(station.titleVi);
  const pointMatch=point&&subject===normalized(title(point.titleVi));
  if(!active&&!stationMatch&&!pointMatch&&subject)return null;
  const factPoint=(stationMatch?station.hotspots[0]:point||station.hotspots[0]);
  const fact=factPoint?.keyFactVi?.trim()||'';
  if(!fact)return null;
  return {topic:title(factPoint?.titleVi||station.titleVi),fact,sources:[{label:'Học liệu đang dùng · '+station.titleVi}]};
};

export function buildDiscoveryCommunicationGuide(query:string,context:AssistantRetrievalContext={}):Hit|null {
  if(guard(context))return null;
  const match=guideQuery(query);
  if(!match)return null;
  const mode=match[1]==='viet'?'viết':'nói';
  const teacher=context.audience==='teacher';
  const grade=Math.max(1,Math.min(5,gradeFor(query,context)));
  const name=(match[2]||'').replace(/ (?:cho (?:hoc sinh )?)?(?:lop|khoi) [1-5]$/,'');
  const material=guideTarget(name,context,grade);
  if(!material)return {answer:teacher?'Thầy cô hãy chọn một trạm hoặc nêu đúng tên chủ đề đã có trong kho. Em chưa có căn cứ để gợi ý theo chủ đề này.':'Em chọn một trạm hoặc nói đúng tên điều muốn kể nhé. Mình chưa biết chắc nội dung này.',found:false,confidence:'low',layer:'unknown'};
  const {topic,fact,sources:refs}=material;
  const count=['1–2 câu','2–3 câu','3–4 câu','4–5 câu','5–6 câu'][grade-1];
  const speaking=mode==='nói';
  const steps=[
    ['Nêu tên điều em vừa khám phá.',speaking?'Nói một điều em thấy hoặc đọc được.':'Viết một điều em thấy hoặc đọc được.',speaking?'Nói lại thật rõ, đủ ý và ngắt nghỉ giữa các câu.':'Đọc lại câu, nhớ chữ hoa đầu câu và dấu chấm.'],
    ['Giới thiệu tên chủ đề.',speaking?'Chọn một chi tiết đúng và nói điều em thích hoặc nhớ.':'Chọn một chi tiết đúng và viết điều em thích hoặc nhớ.',speaking?'Nói lại, kiểm tra câu đủ ý, nói rõ ràng và ngắt nghỉ phù hợp.':'Tự đọc lại, kiểm tra câu đủ ý, chữ hoa và dấu câu.'],
    ['Nêu chủ đề và một chi tiết từ tư liệu.','Giải thích chi tiết đó bằng lời của mình.','Nêu điều em học được; kiểm tra ý nào có căn cứ.'],
    ['Mở đầu bằng tên chủ đề và điều muốn giới thiệu.','Chọn chi tiết từ học liệu và giải thích ý nghĩa của chi tiết.','Kết lại bằng cảm nhận hoặc việc em có thể làm; phân biệt dữ kiện với suy nghĩ.'],
    ['Nêu chủ đề và mục đích giới thiệu.','Dùng chi tiết có căn cứ, giải thích mối liên hệ hoặc ý nghĩa.','Kết lại bằng nhận xét/việc làm; kiểm tra nguồn, trình tự ý và từ ngữ.'],
  ][grade-1];
  const checklist=(grade<=2?'Đã nêu tên? Có một chi tiết đúng? Câu rõ ý?':grade===3?'Có ý chính, chi tiết có căn cứ và cảm nhận?':'Có ý chính, chi tiết có căn cứ, lời giải thích và phân biệt cảm nhận với sự thật?')+(speaking?' Nói rõ ràng, ngắt nghỉ phù hợp?':' Đã đọc lại bài viết?');
  const goal=teacher?'Mời học sinh tự '+mode+' '+count+', đối chiếu với tư liệu; không đọc hộ đoạn mẫu.':'Em thử '+mode+' '+count+' bằng lời của mình nhé.';
  const result=hit(`**Luyện ${mode} · Lớp ${grade} · ${topic}**\n${goal}\n\n**3 bước:**\n${steps.map((step,i)=>(i+1)+'. '+step).join('\n')}\n\n**Tự kiểm tra:** ${checklist}`,topic,refs);
  if(teacher||mode==='nói')return {...result,answer:result.answer+'\n\n**Chi tiết đối chiếu trong học liệu:** '+fact+(mode==='nói'?'\nLuyện nói thành tiếng với bạn hoặc người thân; trợ lý không thu âm giọng nói.':'')};
  return {...result,practice:{id:'discovery-guide-write-'+normalized(topic),topicId:'discovery-guide-'+normalized(topic),topic,
    question:'Em viết thử đoạn '+count+' về '+topic+' nhé.',answer:fact,explanation:'Đây là chi tiết tham khảo, không phải bài văn mẫu. '+checklist+' Em có thể nhờ thầy cô nhận xét thêm.',hint:steps[0]+' '+steps[1]}};
}
