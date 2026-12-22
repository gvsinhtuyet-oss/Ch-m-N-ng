import React,{useState} from 'react';
import {schoolAdminReport,summarizeSchool,reportNotes,stationLabel,schoolReportExcel,schoolReportWord,type SchoolSnapshot,type ClassSnapshot} from '../../services/SchoolAdminReportService';

const button='min-h-11 rounded-xl px-4 py-2 font-semibold text-sm border border-indigo-200 text-indigo-900 bg-indigo-50 disabled:opacity-50';
const select='min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm';
const panel='rounded-2xl border border-slate-200 bg-white p-4 space-y-3 sm:p-6';
const number=(n:number)=>n.toLocaleString('vi-VN');
function Metric({label,value}:{label:string;value:number}){return <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3"><p className="text-xs text-slate-600">{label}</p><p className="mt-1 text-2xl font-black text-indigo-900">{number(value)}</p></div>;}
function Table({headers,rows}:{headers:string[];rows:(string|number)[][]}){return <div className="max-w-full overflow-x-auto"><table className="w-full text-sm text-left"><thead className="bg-slate-100"><tr>{headers.map(h=><th key={h} scope="col" className="p-2 min-w-20">{h}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i} className="border-b border-slate-100">{r.map((v,j)=><td key={j} className="p-2">{typeof v==='number'?number(v):v}</td>)}</tr>)}</tbody></table></div>;}
function download(blob:Blob,name:string){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
export function SchoolReportDashboard(){
 const [year,setYear]=useState('2026-2027');
 const [s,setS]=useState<SchoolSnapshot|null>(null);
 const [grade,setGrade]=useState(0),[teacherId,setTeacherId]=useState(''),[classId,setClassId]=useState('');
 const [detail,setDetail]=useState<ClassSnapshot|null>(null);
 const [busy,setBusy]=useState(''),[error,setError]=useState('');
 const f={grade,teacherId},a=s?summarizeSchool(s,f):null;
 const clearDetail=()=>{setClassId('');setDetail(null);setError('');};
 async function load(){
  setBusy('school');setError('');setS(null);setGrade(0);setTeacherId('');clearDetail();
  try{setS(await schoolAdminReport.school(year));}catch(e){setError(e instanceof Error?e.message:'Không tải được báo cáo.');}finally{setBusy('');}
 }
 async function loadClass(){
  if(!s||!classId)return;setBusy('class');setError('');setDetail(null);
  try{setDetail(await schoolAdminReport.classroom(s.year,classId));}catch(e){setError(e instanceof Error?e.message:'Không tải được tiến độ.');}finally{setBusy('');}
 }
 async function exportFile(format:'xlsx'|'docx'){
  if(!s)return;setBusy('export');setError('');
  try{const blob=format==='xlsx'?new Blob([(await schoolReportExcel(s,f,detail)).buffer as ArrayBuffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}):await schoolReportWord(s,f,detail);
    download(blob,'cham-da-nang-bao-cao-'+s.year+'.'+format);
  }catch(e){setError(e instanceof Error?e.message:'Không xuất được báo cáo.');}finally{setBusy('');}
 }
 return <section aria-label="Báo cáo nhà trường" className="min-w-0 space-y-4">
  <div className={panel}>
   <h2 className="text-xl font-black text-slate-900">Báo cáo nhà trường</h2>
   <p className="text-sm text-slate-600">Tổng hợp nhật ký triển khai, kế hoạch đã gửi duyệt và tiến độ đồng bộ theo năm học. Phạm vi hệ thống; chưa có mã trường được xác minh.</p>
   <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
    <label className="text-sm font-semibold">Năm học<select aria-label="Năm học báo cáo" disabled={!!busy} className={select} value={year} onChange={e=>{setYear(e.target.value);setS(null);clearDetail();}}>{Array.from({length:8},(_,i)=>2022+i).map(y=><option key={y}>{y+'-'+(y+1)}</option>)}</select></label>
    <button className={button} disabled={!!busy} onClick={()=>void load()}>{busy==='school'?'Đang tải báo cáo…':s?'Tải lại báo cáo':'Tải báo cáo'}</button>
   </div>
   <p className="text-xs text-slate-500">Chỉ đọc khi bấm tải; bộ lọc dùng dữ liệu đã tải. Nếu vượt giới hạn đọc an toàn hoặc kho dữ liệu lỗi, báo cáo không hiển thị số liệu một phần.</p>
   {error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
   {!s&&!busy&&!error&&<p className="text-sm text-slate-500">Chọn năm học và tải báo cáo để xem số liệu thực tế.</p>}
  </div>
  {s&&a&&<>
   <div className={panel}>
    <p className="text-xs text-slate-500">Bản chụp dữ liệu: {new Date(s.createdAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})} · GMT+7 · {s.year}</p>
    <div className="grid gap-3 sm:grid-cols-2">
     <label className="text-sm font-semibold">Khối<select aria-label="Lọc khối báo cáo" disabled={!!busy} className={select} value={grade} onChange={e=>{setGrade(Number(e.target.value));clearDetail();}}><option value={0}>Tất cả khối</option>{[1,2,3,4,5].map(g=><option key={g} value={g}>Khối {g}</option>)}</select></label>
     <label className="text-sm font-semibold">Giáo viên<select aria-label="Lọc giáo viên báo cáo" disabled={!!busy} className={select} value={teacherId} onChange={e=>{setTeacherId(e.target.value);clearDetail();}}><option value="">Tất cả giáo viên</option>{s.teachers.map(t=><option key={t.id} value={t.id}>{t.name}{t.active?'':' (không hoạt động / không xác định)'}</option>)}</select></label>
    </div>
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
     <Metric label="Lớp trong danh sách" value={a.classes.length}/><Metric label="Vị trí trong danh sách HS" value={a.roster}/><Metric label="Tài khoản phụ trách lớp" value={a.teachers}/><Metric label="Lớp có nhật ký" value={a.classesLogged}/><Metric label="Lượt nhật ký tự ghi nhận" value={a.logs.length}/><Metric label="Trạm có nhật ký" value={a.stations}/>
    </div>
    <h3 className="font-bold text-slate-900">Triển khai theo khối</h3>
    <Table headers={['Khối','Lớp','Vị trí HS','Lượt nhật ký','Trạm có nhật ký']} rows={a.groups.map(g=>[g.grade,g.classes,g.roster,g.logs,g.stations])}/>
    <h3 className="font-bold text-slate-900">Triển khai theo trạm</h3>
    <div className="max-h-80 overflow-auto"><Table headers={['Khối','Trạm','Lượt nhật ký','Lớp có nhật ký']} rows={a.byStation.map(r=>[r.grade,r.name,r.logs,r.classes])}/></div>
    <p className="text-xs text-slate-600">Nhật ký là lượt giáo viên tự ghi nhận. Cột 0 chỉ phản ánh chưa có bản ghi hợp lệ trong phạm vi lọc.</p>
   </div>
   <div className={panel}>
     <h3 className="font-bold text-slate-900">Kế hoạch gửi quản trị viên</h3>
     <div className="grid grid-cols-2 gap-2 lg:grid-cols-4"><Metric label="Lượt nộp" value={a.plans.length}/><Metric label="Chờ duyệt" value={a.pending}/><Metric label="Đã chấp nhận" value={a.accepted}/><Metric label="Chưa chấp nhận" value={a.rejected}/></div>
     <p className="text-xs text-slate-600">Tính lượt gửi theo năm, khối và giáo viên, không gắn với một lớp cụ thể; không tính bản nháp và không xác nhận tiết đã dạy.</p>
   </div>
   <div className={panel}>
    <h3 className="font-bold text-slate-900">Tiến độ và nhiệm vụ của một lớp</h3>
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
     <label className="min-w-0 flex-1 text-sm font-semibold">Lớp báo cáo<select aria-label="Lớp báo cáo" className={select} value={classId} disabled={!!busy} onChange={e=>{setClassId(e.target.value);setDetail(null);setError('');}}><option value="">Chọn lớp</option>{a.classes.map(c=><option key={c.id} value={c.id}>{c.name} · Khối {c.grade} · {s.teachers.find(t=>t.id===c.teacherId)?.name||'Chưa xác định'}</option>)}</select></label>
     <button className={button} disabled={!classId||!!busy} onClick={()=>void loadClass()}>{busy==='class'?'Đang tải tiến độ…':'Tải tiến độ lớp'}</button>
    </div>
    {detail&&<>
     <p className="text-xs text-slate-500">Bản chụp tiến độ: {new Date(detail.createdAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})} · GMT+7</p>
     <div className="grid grid-cols-2 gap-2 lg:grid-cols-3"><Metric label="Vị trí danh sách" value={detail.roster}/><Metric label="Có mã quản lý" value={detail.issued}/><Metric label="Hồ sơ khớp" value={detail.linked}/><Metric label="Có dấu vết học" value={detail.learning}/><Metric label="Chưa có hồ sơ khớp" value={detail.roster-detail.linked}/><Metric label="Liên kết không hợp lệ" value={detail.invalid}/></div>
     <Table headers={['Trạm','Có dấu vết học','Hoàn thành','Nhiệm vụ mở','Nhiệm vụ đóng']} rows={detail.stations.map(r=>[stationLabel(r.stationId),r.started,r.completed,r.openTasks,r.closedTasks])}/>
     {detail.excludedTasks>0&&<p className="text-sm text-amber-800">{detail.excludedTasks} nhiệm vụ không khớp khối, không đưa vào thống kê.</p>}
    </>}
    <p className="text-xs text-slate-600">Chỉ đọc tối đa 100 vị trí của lớp được chọn. Không quét hồ sơ cũ chưa được giáo viên tiếp nhận. Tiến độ tích lũy không chứng minh học sinh hoàn thành một nhiệm vụ cụ thể.</p>
   </div>
   <div className={panel}>
    <h3 className="font-bold text-slate-900">Xuất minh chứng SKKN</h3>
    <div className="flex flex-wrap gap-2"><button className={button} disabled={!!busy} onClick={()=>void exportFile('xlsx')}>Xuất Excel</button><button className={button} disabled={!!busy} onClick={()=>void exportFile('docx')}>Xuất Word</button></div>
    <p className="text-sm text-slate-600">Bản xuất theo bộ lọc hiện tại{detail?', kèm tiến độ một lớp đã chọn':''}, ẩn danh, ghi rõ nguồn và thời điểm.</p>
    <p className="text-sm text-amber-800">Toàn hệ thống: {s.excluded.classes+s.excluded.logs+s.excluded.plans} hồ sơ không đủ điều kiện trong năm; {s.excluded.unassignedYearLogs+s.excluded.unassignedYearPlans} nhật ký/kế hoạch chưa xác định năm.</p>
    <ul className="list-disc pl-5 space-y-1 text-sm text-slate-600">{reportNotes.map(n=><li key={n}>{n}</li>)}</ul>
    <h4 className="text-sm font-bold">Minh chứng cần bổ sung ngoài ứng dụng</h4>
    <ul className="list-disc pl-5 text-sm text-slate-600"><li>Phiếu khảo sát trước/sau và dữ liệu gốc của lớp thực nghiệm.</li><li>Ảnh tiết dạy, sản phẩm học sinh có sự đồng ý phù hợp.</li><li>Xác nhận thực tế của từng trường/lớp đã triển khai.</li></ul>
   </div>
  </>}
 </section>
}
