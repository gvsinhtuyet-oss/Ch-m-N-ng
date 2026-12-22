import { OFFICIAL_25_CATALOG } from '../data/curriculumCatalog';
import { fetchWithTimeout } from './NetworkService';

export type ReportClass={id:string;name:string;grade:number;teacherId:string;roster:number};
export type SchoolSnapshot={
  year:string;createdAt:string;scope:'deployment';classes:ReportClass[];
  teachers:{id:string;name:string;active:boolean}[];
  logs:{classId:string;grade:number;stationId:string;date:string;method:string}[];
  plans:{teacherId:string;grade:number;status:'pending'|'accepted'|'rejected'}[];
  excluded:{classes:number;logs:number;plans:number;unassignedYearLogs:number;unassignedYearPlans:number};
};
export type ClassSnapshot={year:string;classId:string;grade:number;createdAt:string;roster:number;issued:number;linked:number;learning:number;invalid:number;excludedTasks:number;
 stations:{stationId:string;started:number;completed:number;openTasks:number;closedTasks:number}[]};
export const stationLabel=(id:string)=>OFFICIAL_25_CATALOG.find(s=>s.id===id)?.titleVi||id;
export const reportNotes=[
 'Phạm vi: dữ liệu của hệ thống trong năm học đã chọn; không có mã định danh trường đã xác minh. Không suy rộng thành kết quả toàn trường/thành phố.',
 'Danh sách lớp tính theo vị trí trong danh sách giáo viên lưu, không phải số học sinh duy nhất trên toàn hệ thống.',
 'Nhật ký là lượt giáo viên tự ghi nhận, không phải số tiết đã được xác nhận độc lập. Duyệt kế hoạch không đồng nghĩa đã dạy.',
 'Tiến độ lớp chỉ gồm hồ sơ đồng bộ bằng mã giáo viên cấp/tiếp nhận; không có dữ liệu không đồng nghĩa chưa học. Tiến độ tích lũy tại thời điểm lấy dữ liệu, không xác nhận hoàn thành nhiệm vụ cụ thể.',
 'Không thay thế khảo sát trước/sau, quan sát tiết dạy, sản phẩm học sinh hoặc xác nhận của nhà trường. Không kết luận tác động nhân quả từ báo cáo này.',
 'Không xuất tên, mã học sinh, tài khoản giáo viên hoặc ghi chú cá nhân. Rà soát phạm vi và xin phép trước khi sử dụng số liệu làm minh chứng.'
];
async function get<T>(path:string):Promise<T>{
 const r=await fetchWithTimeout(path,{credentials:'same-origin',cache:'no-store'},90000);
 const data=await r.json();
 if(!r.ok)throw Error(data.error||'Không tải được báo cáo.');
 return data as T;
}
export const schoolAdminReport={
 school:(year:string)=>get<SchoolSnapshot>('/api/admin/school-report?year='+encodeURIComponent(year)),
 classroom:(year:string,id:string)=>get<ClassSnapshot>('/api/admin/school-class-report?year='+encodeURIComponent(year)+'&classId='+encodeURIComponent(id)),
};
export type ReportFilters={grade:number;teacherId:string};
export function summarizeSchool(s:SchoolSnapshot,f:ReportFilters){
 const matches=(grade:number,teacherId:string)=>(!f.grade||f.grade===grade)&&(!f.teacherId||f.teacherId===teacherId);
 const classes=s.classes.filter(c=>matches(c.grade,c.teacherId));
 const ids=new Set(classes.map(c=>c.id));
 const logs=s.logs.filter(r=>ids.has(r.classId));
 const plans=s.plans.filter(p=>matches(p.grade,p.teacherId));
 const groups=[1,2,3,4,5].filter(g=>!f.grade||g===f.grade).map(g=>{
   const cs=classes.filter(c=>c.grade===g),ls=logs.filter(l=>l.grade===g),ps=plans.filter(p=>p.grade===g);
   return {grade:g,classes:cs.length,roster:cs.reduce((a,c)=>a+c.roster,0),logs:ls.length,stations:new Set(ls.map(l=>l.stationId)).size,plans:ps.length,accepted:ps.filter(p=>p.status==='accepted').length};
 });
 return {classes,logs,plans,groups,roster:classes.reduce((a,c)=>a+c.roster,0),classesLogged:new Set(logs.map(l=>l.classId)).size,
   teachers:new Set(classes.map(c=>c.teacherId)).size,stations:new Set(logs.map(l=>l.stationId)).size,
   pending:plans.filter(p=>p.status==='pending').length,accepted:plans.filter(p=>p.status==='accepted').length,rejected:plans.filter(p=>p.status==='rejected').length,
   byStation:OFFICIAL_25_CATALOG.filter(c=>!f.grade||c.grade===f.grade).map(c=>({grade:c.grade,name:c.titleVi,logs:logs.filter(l=>l.stationId===c.id).length,classes:new Set(logs.filter(l=>l.stationId===c.id).map(l=>l.classId)).size})),
 };
}
const captured=(iso:string)=>new Date(iso).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})+' (GMT+7)';
export function reportRows(s:SchoolSnapshot,f:ReportFilters,detail:ClassSnapshot|null){
 const a=summarizeSchool(s,f);
 const includesDetail=detail&&detail.year===s.year&&a.classes.some(c=>c.id===detail.classId);
 if(detail&&!includesDetail)throw Error('Chi tiết lớp chưa khớp phạm vi báo cáo.');
 const meta=[
   ['CHẠM ĐÀ NẴNG – BÁO CÁO QUẢN LÝ VÀ MINH CHỨNG SỬ DỤNG'],
   ['Năm học',s.year],['Thời điểm lấy dữ liệu',captured(s.createdAt)],
   ['Phạm vi','Hệ thống (chưa có mã trường xác minh)'],['Khối',f.grade?'Khối '+f.grade:'Tất cả'],
   ['Giáo viên',f.teacherId?'Một tài khoản được chọn (ẩn danh)':'Tất cả'],
   ['Lớp trong danh sách hiện tại',a.classes.length],['Vị trí trong danh sách',a.roster],['Tài khoản phụ trách lớp',a.teachers],
   ['Lớp có nhật ký',a.classesLogged],['Lượt nhật ký tự ghi nhận',a.logs.length],['Trạm có nhật ký',a.stations],
   ['Lượt nộp kế hoạch',a.plans.length],['Chờ duyệt',a.pending],['Đã chấp nhận',a.accepted],['Chưa chấp nhận',a.rejected],
   ['Hồ sơ không đủ điều kiện trong năm (toàn hệ thống)',s.excluded.classes+s.excluded.logs+s.excluded.plans],
   ['Nhật ký/kế hoạch chưa xác định năm (toàn hệ thống)',s.excluded.unassignedYearLogs+s.excluded.unassignedYearPlans],
 ];
 const groups=[['Khối','Lớp','Vị trí HS','Lượt nhật ký','Trạm có nhật ký','Lượt nộp KH','Đã chấp nhận'],...a.groups.map(g=>[g.grade,g.classes,g.roster,g.logs,g.stations,g.plans,g.accepted])];
 const stations=[['Khối','Trạm','Lượt nhật ký','Lớp có nhật ký'],...a.byStation.map(s=>[s.grade,s.name,s.logs,s.classes])];
 const notes=[['GIỚI HẠN VÀ HỒ SƠ CẦN BỔ SUNG'],...reportNotes.map(n=>[n]),['Cần bổ sung','Phiếu khảo sát trước/sau thực tế; bảng dữ liệu gốc và cách tính; bài làm, ảnh hoạt động có phép; xác nhận trường/lớp nếu có.']];
 const sheets:[string,(string|number)[][]][]=[['Tổng hợp',meta],['Theo khối',groups],['Theo trạm',stations],['Lưu ý minh chứng',notes]];
 if(detail&&includesDetail)sheets.push(['Tiến độ một lớp',[
   ['Chi tiết một lớp (ẩn danh)'],['Khối',detail.grade],['Thời điểm lấy dữ liệu',captured(detail.createdAt)],['Vị trí danh sách',detail.roster],['Có mã quản lý',detail.issued],
   ['Hồ sơ khớp để thống kê',detail.linked],['Có dấu vết học',detail.learning],['Vị trí chưa có hồ sơ khớp',detail.roster-detail.linked],['Liên kết không hợp lệ',detail.invalid],['Nhiệm vụ không hợp lệ',detail.excludedTasks],
   ['Trạm','Có dấu vết học','Hoàn thành','Nhiệm vụ đang mở','Nhiệm vụ đã đóng'],
   ...detail.stations.map(s=>[stationLabel(s.stationId),s.started,s.completed,s.openTasks,s.closedTasks]),
   ['Lưu ý','Tiến độ tích lũy, không phải kết quả khảo sát hoặc kết quả một nhiệm vụ cụ thể.'] 
 ]]);
 return sheets;
}
export async function schoolReportExcel(s:SchoolSnapshot,f:ReportFilters,d:ClassSnapshot|null){
 const {default:ExcelJS}=await import('exceljs');
 const w=new ExcelJS.Workbook();w.creator='CHẠM ĐÀ NẴNG';
 for(const [name,rows] of reportRows(s,f,d)){
   const sheet=w.addWorksheet(name);sheet.addRows(rows);
   sheet.columns=Array.from({length:Math.max(...rows.map(r=>r.length))},(_,i)=>({width:i===0?45:i===1?75:18}));
   sheet.eachRow((r,i)=>{r.alignment={vertical:'middle',wrapText:true};r.height=name==='Lưu ý minh chứng'?62:32;if(i===1){r.font={bold:true,color:{argb:'FFFFFFFF'}};r.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF334D7A'}};}});
 }
 return new Uint8Array(await w.xlsx.writeBuffer());
}
export async function schoolReportWord(s:SchoolSnapshot,f:ReportFilters,d:ClassSnapshot|null){
 const {Document,Packer,Paragraph,TextRun,HeadingLevel,Table,TableRow,TableCell,WidthType}=await import('docx');
 const para=(t:string,bold=false)=>new Paragraph({children:[new TextRun({text:t,bold})]});
 const table=(rows:(string|number)[][])=>new Table({width:{size:100,type:WidthType.PERCENTAGE},rows:rows.map((r,i)=>new TableRow({tableHeader:i===0,children:r.map(v=>new TableCell({children:[para(String(v),i===0)]}))}))});
 const sections=reportRows(s,f,d);
 const doc=new Document({styles:{default:{document:{run:{font:'Times New Roman',size:22},paragraph:{spacing:{after:100}}}}},
   sections:[{children:[
     new Paragraph({text:'BÁO CÁO QUẢN LÝ VÀ MINH CHỨNG SỬ DỤNG CHẠM ĐÀ NẴNG',heading:HeadingLevel.TITLE}),
     para('Bản trích xuất dữ liệu hệ thống – cần kiểm tra và bổ sung xác nhận trước khi nộp SKKN.',true),
     ...sections.flatMap(([name,rows])=>[new Paragraph({text:name,heading:HeadingLevel.HEADING_1}),
       ...(name==='Theo khối'||name==='Theo trạm'?[table(rows)]:rows.map(r=>para(r.join(' · '))))]),
     new Paragraph({text:'Xác nhận và bổ sung minh chứng',heading:HeadingLevel.HEADING_1}),
     para('Trường/lớp: ................................................................................'),para('Người rà soát, ngày: ...................................................................'),
     para('Mã hồ sơ minh chứng, nguồn đối chứng và ghi chú: ................................')
   ]}]});
 return Packer.toBlob(doc);
}
