import type {Station} from '../types';
import type {RealClassProgress} from './AuthService';
import type {ClassLearningTask} from './ClassLearningTasks';
import stationGuides from '../data/assistantStationGuides.json';

export const lessonPhases=[
  {label:'Khởi động',minutes:5},
  {label:'Khám phá',minutes:12},
  {label:'Luyện tập',minutes:8},
  {label:'Chia sẻ và vận dụng',minutes:7},
  {label:'Đánh giá cuối tiết',minutes:3},
] as const;
export const observationCriteria=[
  ['Nhận biết kiến thức địa phương','Nêu đúng ít nhất một chi tiết từ học liệu đã xem.'],
  ['Giao tiếp và hợp tác','Diễn đạt rõ ý, biết lắng nghe và chia sẻ với bạn.'],
  ['Vận dụng','Nêu một việc làm phù hợp với chủ đề; giải thích bằng lời của mình.'],
] as const;
export const observationLevels=['Chưa có minh chứng','Cần hỗ trợ','Thực hiện được','Thực hiện tốt'] as const;

export function stationLessonDraft(station:Station,pointIds:readonly string[]){
  const points=station.hotspots.filter(p=>pointIds.includes(p.id)).slice(0,2);
  if(!points.length)throw Error('Chọn ít nhất một điểm khám phá.');
  const guide=stationGuides.find(row=>row.stationId===station.id);
  const names=points.map(p=>p.titleVi.replace(/^\d+[.)]\s*/,'')).join('; ');
  const sources=[...new Set([...points.flatMap(p=>p.sources||[]),...station.sources.filter(s=>s.verified).map(s=>[s.title,s.url].filter(Boolean).join(' – '))])];
  const goals=[station.pedagogyGoals.knowGoalVi,station.pedagogyGoals.understandGoalVi,station.pedagogyGoals.behaviorGoalVi].filter(Boolean).join('\n');
  const questions=points.map(p=>'• '+p.titleVi+': '+(p.interaction?.questionVi||'Em nhận ra điều gì từ tư liệu?')).join('\n');
  const answers=points.map(p=>'• '+p.titleVi+': '+(p.interaction?.options.filter(o=>o.isCorrect).map(o=>o.textVi).join('; ')||p.keyFactVi||'Đối chiếu tư liệu đã xem.')).join('\n');
  const share=station.grade<=2?'Nói 1–2 câu hoặc vẽ một chi tiết, giải thích bằng lời.':'Viết 3–5 câu hoặc trình bày ngắn, nêu chi tiết và lý do.';
  return {
    goals, sources, names,
    phases:[
      {teacher:'Đặt câu hỏi gợi nhớ về chủ đề '+station.titleVi+'. Nêu mục tiêu và hướng dẫn quan sát.',student:'Chia sẻ điều đã biết hoặc câu hỏi muốn tìm hiểu.'},
      {teacher:'Mở Chặng 1, tìm '+names+'. Chiếu ảnh hoặc nghe thuyết minh; dừng tại từng điểm để trao đổi. Nếu thiếu mạng: dùng học liệu ngoại tuyến đã tải.',student:'Quan sát/nghe, trao đổi cặp đôi và nêu chi tiết dựa trên tư liệu.'},
      {teacher:'Tổ chức câu hỏi trên Chặng 1 hoặc chọn thử thách Chặng 2 phù hợp; không bắt buộc hoàn thành mọi chặng trong tiết.\n'+questions,student:'Giải thích lựa chọn, đối chiếu với học liệu; sửa cách hiểu nếu cần.'},
      {teacher:(guide?.teachingActivity||'Tổ chức trao đổi theo nhóm nhỏ về tư liệu đã xem.')+'\n'+(guide?.followUp||'Em có thể làm gì sau tiết học?'),student:share+' Nêu một việc em có thể làm hoặc chia sẻ với gia đình.'},
      {teacher:'Ghi nhận bằng quan sát, sản phẩm và lời trả lời. Dự kiến đối chiếu:\n'+answers,student:'Tự nêu một điều nhớ và một điều cần hỏi thêm; lắng nghe nhận xét.'},
    ],
  };
}

export interface StationLessonDoc {
  title:string;grade:number;school:string;teacher:string;className:string;date:string;goals:string;names:string;
  phases:{teacher:string;student:string}[];sources:string[];
}
export async function stationLessonWord(plan:StationLessonDoc){
  const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,AlignmentType,TableLayoutType}=await import('docx');
  const p=(value:string,bold=false)=>new Paragraph({children:[new TextRun({text:value,bold})],spacing:{after:90}});
  const paras=(value:string)=>value.split('\n').map(line=>p(line));
  const width=(size:number)=>({size,type:WidthType.DXA});
  const cell=(text:string,size:number,bold=false)=>new TableCell({width:width(size),children:bold?[p(text,true)]:paras(text)});
  const sizes=[1900,3585,3585];
  const header=new TableRow({tableHeader:true,children:['Hoạt động / phút','Hoạt động giáo viên','Hoạt động học sinh'].map((text,i)=>cell(text,sizes[i],true))});
  const rows=lessonPhases.map(({label,minutes},i)=>new TableRow({children:[cell(label+' · '+minutes+' phút',sizes[0],true),cell(plan.phases[i].teacher,sizes[1]),cell(plan.phases[i].student,sizes[2])]}));
  return Packer.toBlob(new Document({
    styles:{default:{document:{run:{font:'Times New Roman',size:24},paragraph:{spacing:{line:276}}}}},
    sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:1134,bottom:1134,left:1417,right:1417}}},children:[
      new Paragraph({alignment:AlignmentType.CENTER,children:[new TextRun({text:'KẾ HOẠCH TIẾT GIÁO DỤC ĐỊA PHƯƠNG (35 PHÚT)',bold:true,size:28})]}),
      p(plan.title,true),p('Khối '+plan.grade+' · Trường: '+(plan.school||'................')+' · Lớp: '+(plan.className||'................')),
      p('Giáo viên: '+(plan.teacher||'................')+' · Ngày: '+(plan.date||'................')),
      p('Bản giáo viên chuẩn bị từ học liệu trạm; đối chiếu kế hoạch nhà trường trước khi sử dụng. Không xác nhận tuần/bài SGK hoặc tiết đã dạy.'),
      p('I. Yêu cầu cần đạt (giáo viên rà soát theo tiết)',true),...paras(plan.goals),
      p('II. Học liệu',true),p(plan.names),p('Thiết bị/trình chiếu; học liệu tải ngoại tuyến hoặc bản in khi cần.'),
      p('III. Tiến trình 35 phút',true),new Table({layout:TableLayoutType.FIXED,width:width(9070),columnWidths:sizes,rows:[header,...rows]}),
      p('IV. Quan sát, nhận xét',true),...observationCriteria.map(([label,detail])=>p(label+': '+detail)),
      p('Điều chỉnh sau bài dạy / minh chứng thực tế: ................................................................'),
      p('Nguồn từ học liệu trạm',true),...plan.sources.map(source=>p(source)),
    ]}],
  }));
}

/** Progress is a snapshot, not evidence that a particular assignment was completed. */
export function taskProgressSummary(report:RealClassProgress,stationId:string){
  if(!Number.isInteger(report.rosterCount)||!Number.isInteger(report.linkedCount)||report.rosterCount<report.linkedCount||report.linkedCount!==report.students.length||report.linkedCount<0)throw Error('Danh sách liên kết chưa nhất quán; kiểm tra lại lớp trước khi xuất minh chứng.');
  const completed=report.students.filter(st=>st.stations.some(p=>p.stationId===stationId&&p.completed)).length;
  const started=report.students.filter(st=>st.stations.some(p=>p.stationId===stationId&&!p.completed)).length;
  return {roster:report.rosterCount,linked:report.linkedCount,completed,started,
    noStation:Math.max(0,report.linkedCount-completed-started),unlinked:Math.max(0,report.rosterCount-report.linkedCount)};
}

export async function taskEvidenceExcel(task:ClassLearningTask,stationTitle:string,report:RealClassProgress,capturedAt:string,names:boolean){
  const {default:ExcelJS}=await import('exceljs');
  const workbook=new ExcelJS.Workbook();workbook.creator='CHẠM ĐÀ NẴNG';
  const summary=taskProgressSummary(report,task.stationId);
  const sheet=workbook.addWorksheet('Minh chứng tiến độ');
  sheet.addRows([
    ['MINH CHỨNG TIẾN ĐỘ TRẠM – BẢN CHỤP DỮ LIỆU ĐỒNG BỘ'],
    ['Lớp',report.className,'Năm học',report.academicYear],
    ['Trạm',stationTitle],['Nhiệm vụ',task.title],['Hướng dẫn',task.instructions],
    ['Ngày giao',task.createdAt],['Hạn',task.dueDate||'Không đặt hạn'],['Thời điểm lấy số liệu',capturedAt],
    ['Tổng danh sách',summary.roster],['Đã liên kết',summary.linked],
    ['Đã hoàn thành trạm (kể cả trước giao)',summary.completed],['Có bản ghi chưa hoàn thành',summary.started],
    ['Đã liên kết, chưa thấy bản ghi trạm',summary.noStation],['Chưa liên kết',summary.unlinked],
    ['Giới hạn','Không chứng minh học sinh hoàn thành nhiệm vụ sau ngày giao hoặc mức độ đạt năng lực. Chưa liên kết không phải 0 điểm. Không thay cho khảo sát trước/sau.'],
    ['Nguồn','Kết quả đồng bộ từ máy chủ vào thời điểm lấy số liệu; chưa gồm dữ liệu chưa đồng bộ.'],
  ]);
  sheet.columns=[{width:44},{width:70},{width:18},{width:24}];
  const observation=workbook.addWorksheet('Phiếu quan sát');
  observation.addRow(['PHIẾU GIÁO VIÊN TỰ ĐIỀN – KHÔNG PHẢI KẾT QUẢ TỰ ĐỘNG']);
  observation.addRow(['Mức quan sát',observationLevels.join(' / ')]);
  observationCriteria.forEach(([label,detail])=>observation.addRow([label,detail]));
  observation.addRow(['STT',names?'Họ tên (hồ sơ riêng)':'Mã dòng (không định danh)','Tiến độ đồng bộ',...observationCriteria.map(c=>c[0]),'Nhận xét / hỗ trợ tiếp theo','Minh chứng quan sát']);
  report.students.forEach((st,i)=>{
    const progress=st.stations.find(p=>p.stationId===task.stationId);
    observation.addRow([i+1,names?st.name:'HS-'+String(i+1).padStart(3,'0'),!progress?'Chưa có bản ghi':progress.completed?'Hoàn thành trạm':progress.completedStages+'/4 chặng',null,null,null,null,null]);
  });
  // Unlinked students are not identified by this report; never invent names or results.
  for(let i=0;i<summary.unlinked;i++)observation.addRow([report.students.length+i+1,null,'Chưa liên kết',null,null,null,null,null]);
  observation.columns=[{width:9},{width:34},{width:27},{width:32},{width:32},{width:32},{width:45},{width:40}];
  for(const tab of [sheet,observation]){tab.eachRow(row=>row.alignment={vertical:'top',wrapText:true});tab.getRow(1).font={bold:true,color:{argb:'FF1D4ED8'},size:14};}
  observation.getRow(6).font={bold:true};observation.views=[{state:'frozen',ySplit:6}];
  for(let row=7;row<=observation.rowCount;row++)for(let col=4;col<=6;col++)observation.getCell(row,col).dataValidation={type:'list',allowBlank:true,formulae:['"'+observationLevels.join(',')+'"']};
  return new Blob([new Uint8Array(await workbook.xlsx.writeBuffer())],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
export function saveTeacherFile(blob:Blob,name:string){
  const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=name;
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
