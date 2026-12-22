import test from 'node:test';
import assert from 'node:assert/strict';
import {ALL_25_STATIONS} from './src/data/allStations';
import {TASK_STATIONS_BY_GRADE} from './class-learning-tasks.mjs';
import {lessonPhases,stationLessonDraft,stationLessonWord,taskProgressSummary,taskEvidenceExcel} from './src/services/TeacherStationLessonService';
import {previewPlanImport} from './src/services/TeacherWorkspaceService';
import JSZip from 'jszip';
import ExcelJS from 'exceljs';
test('all 25 real stations match the backend allowlist; plans total 35 minutes and mention actual points',()=>{
 assert.equal(ALL_25_STATIONS.length,25);assert.equal(lessonPhases.reduce((sum,p)=>sum+p.minutes,0),35);
 for(const station of ALL_25_STATIONS){
  assert.ok(TASK_STATIONS_BY_GRADE[station.grade as keyof typeof TASK_STATIONS_BY_GRADE].includes(station.id),station.id);
  const ids=station.hotspots.slice(0,2).map(p=>p.id);
  const draft=stationLessonDraft(station,ids);
  assert.equal(draft.phases.length,5);assert.ok(draft.goals.trim());assert.ok(draft.sources.length);
  assert.ok(draft.names.includes(station.hotspots[0].titleVi.replace(/^\d+[.)]\s*/,'')));
  assert.throws(()=>stationLessonDraft(station,['invented']));
 }
});
test('real editable DOCX export includes a 35 minute Hội An plan, source and observation criteria',async()=>{
 const station=ALL_25_STATIONS.find(s=>s.id==='g2-station-4')!;
 const draft=stationLessonDraft(station,[station.hotspots[0].id]);
 const doc=await stationLessonWord({...draft,title:station.titleVi,grade:station.grade,school:'',teacher:'',className:'',date:''});
 const archive=await JSZip.loadAsync(await doc.arrayBuffer());const xml=await archive.file('word/document.xml')!.async('string');
 for(const text of ['35 PHÚT','Hội An','12 phút','Nhận biết kiến thức địa phương']) {
  assert.ok(xml.includes(text),text);
 }
 assert.ok(xml.includes('Nguồn từ học liệu trạm'));assert.ok(xml.includes('w:tbl'));
});
test('evidence spreadsheet preserves unknowns and excludes names by default; blank observation is not an outcome',async()=>{
 const report={className:'2/24 (kiểm thử)',academicYear:'2026-2027',rosterCount:4,linkedCount:3,students:[
  {name:'Tên thử A',stations:[{stationId:'g2-station-4',completed:true,stamp:true,completedStages:4,lastVisitedAt:null}],completedStations:1,totalStamps:1},
  {name:'Tên thử B',stations:[{stationId:'g2-station-4',completed:false,stamp:false,completedStages:2,lastVisitedAt:null}],completedStations:0,totalStamps:0},
  {name:'Tên thử C',stations:[],completedStations:0,totalStamps:0},
 ]};
 assert.deepEqual(taskProgressSummary(report,'g2-station-4'),{roster:4,linked:3,completed:1,started:1,noStation:1,unlinked:1});
 assert.throws(()=>taskProgressSummary({...report,linkedCount:5},'g2-station-4'));
 const task={id:'slot-1',title:'Kiểm thử',stationId:'g2-station-4',instructions:'Quan sát',createdAt:'2026-12-22',dueDate:'',closedAt:null};
 const blob=await taskEvidenceExcel(task,'Hội An',report,'2026-12-22T00:00:00Z',false);
 const book=new ExcelJS.Workbook();await book.xlsx.load(await blob.arrayBuffer());
 const obs=book.getWorksheet('Phiếu quan sát')!;
 assert.equal(obs.getCell('B7').value,'HS-001');assert.equal(obs.getCell('D7').value,null);assert.equal(obs.getCell('C10').value,'Chưa liên kết');
 assert.ok(!JSON.stringify(book.worksheets.map(w=>w.getSheetValues())).includes('Tên thử'));
});
test('5 MB limit rejects oversized files before reading bytes or invoking PDF worker',async()=>{
 await assert.rejects(()=>previewPlanImport(new File([new Uint8Array(5*1024*1024+1)],'large.pdf'),2),/5 MB/);
 await assert.rejects(()=>previewPlanImport(new File([],'empty.pdf'),2),/trống/);
});
