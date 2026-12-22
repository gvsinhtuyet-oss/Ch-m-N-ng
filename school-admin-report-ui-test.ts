import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import {summarizeSchool,reportRows,schoolReportExcel,schoolReportWord,type SchoolSnapshot,type ClassSnapshot} from './src/services/SchoolAdminReportService';

const s:SchoolSnapshot={year:'2026-2027',createdAt:'2026-12-22T00:00:00Z',scope:'deployment',classes:[{id:'SECRET_CLASS_1',name:'SECRET_CLASS_NAME',grade:2,teacherId:'SECRET_TEACHER',roster:4},{id:'SECRET_CLASS_2',name:'SECRET_CLASS_NAME2',grade:3,teacherId:'OTHER_TEACHER',roster:6}],
 teachers:[{id:'SECRET_TEACHER',name:'SECRET_TEACHER_NAME',active:true}],logs:[{classId:'SECRET_CLASS_1',grade:2,stationId:'g2-station-4',date:'2026-12-01',method:'Dạy trực tiếp trên lớp'}],
 plans:[{teacherId:'SECRET_TEACHER',grade:2,status:'accepted'},{teacherId:'OTHER_TEACHER',grade:3,status:'pending'}],excluded:{classes:1,logs:1,plans:0,unassignedYearLogs:1,unassignedYearPlans:0}};
const d:ClassSnapshot={year:s.year,classId:s.classes[0].id,grade:2,createdAt:s.createdAt,roster:4,issued:3,linked:2,learning:1,invalid:1,excludedTasks:0,stations:[{stationId:'g2-station-4',started:1,completed:1,openTasks:1,closedTasks:0}]};
const f={grade:2,teacherId:'SECRET_TEACHER'};
test('grade/teacher filters compute denominators and plan statuses consistently',()=>{
 const a=summarizeSchool(s,f);
 assert.equal(a.classes.length,1);assert.equal(a.roster,4);assert.equal(a.classesLogged,1);assert.equal(a.stations,1);assert.equal(a.accepted,1);assert.equal(a.pending,0);assert.equal(a.byStation.length,5);
 assert.equal(summarizeSchool(s,{grade:5,teacherId:''}).roster,0);
});
test('anonymous export filters, snapshot dates and caveats; mismatched detail rejected',()=>{
 const rows=reportRows(s,f,d);const json=JSON.stringify(rows);
 assert.equal(rows.length,5);assert.ok(!json.includes('SECRET'));assert.ok(json.includes('GMT+7'));assert.ok(json.includes('chưa có mã trường'));assert.ok(json.includes('khảo sát trước/sau'));
 assert.throws(()=>reportRows(s,{grade:3,teacherId:''},d));
});
test('Excel workbook opens, totals and absence of private identifiers',async()=>{
 const bytes=await schoolReportExcel(s,f,d);const wb=new ExcelJS.Workbook();await wb.xlsx.load(bytes as any);
 assert.equal(wb.worksheets.length,5);assert.equal(wb.getWorksheet('Theo khối')?.getCell('C2').value,4);
 const zip=await JSZip.loadAsync(bytes);const strings=await zip.file('xl/sharedStrings.xml')?.async('string');assert.ok(strings&&!strings.includes('SECRET')&&strings.includes('khảo sát trước/sau'));
});
test('editable Word package opens, contains real report tables and source caveats',async()=>{
 const blob=await schoolReportWord(s,f,d);const zip=await JSZip.loadAsync(await blob.arrayBuffer());
 const xml=await zip.file('word/document.xml')?.async('string');assert.ok(xml?.includes('BÁO CÁO QUẢN LÝ'));assert.ok(xml?.includes('<w:tbl'));assert.ok(xml?.includes('khảo sát trước/sau'));assert.ok(!xml?.includes('SECRET'));
});
