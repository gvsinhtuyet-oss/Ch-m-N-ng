import JSZip from "jszip";
import { ALL_25_STATIONS } from "./src/data/allStations";
import { makeQuickIntegration, missingQuickPlan, quickLessonPlanDocx, type QuickPlan } from "./src/services/QuickLessonPlanService";
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {createLessonPlan,restoreLessonPlan,totalMinutes,lessonPlanBlob} from './src/services/LessonPlanService';
const record={id:'tv2-goiban',grade:2,subject:'Tiếng Việt',week:'3',lesson:'Gọi bạn',activity:'Sau khi đọc',integrationType:'Liên hệ',content:'Học sinh chia sẻ việc làm thể hiện tình bạn tại lớp học ở Đà Nẵng.',outcomes:'Nêu được một việc làm giúp đỡ bạn.',teachingSuggestion:'Trao đổi theo cặp về cách giúp đỡ bạn.'};
test('selected source only, editable draft and genuine Word archive',async()=>{
 const p=createLessonPlan(record);assert.equal(totalMinutes(p),35);assert.equal(p.lesson,'Gọi bạn');assert.ok(p.integration.includes(record.content));assert.ok(p.activities[1].teacher.includes(record.teachingSuggestion));assert.equal(p.activities.length,4);
 p.objectives='Mục tiêu đã chỉnh sửa < & >';p.activities[0].student='Học sinh chia sẻ ý kiến đã chỉnh sửa.';
 const blob=await lessonPlanBlob(p);const bytes=Buffer.from(await blob.arrayBuffer());assert.equal(bytes.subarray(0,2).toString(),'PK');assert.ok(bytes.length>5000);
 await writeFile('/tmp/cham-khbd-test.docx',bytes);
});

test('drafts restore edits and reject another lesson, grade or corrupt timings',()=>{
 const p=createLessonPlan(record);p.materials='Đồ dùng đã sửa';
 assert.equal(restoreLessonPlan(JSON.stringify(p),record).materials,p.materials);
 assert.throws(()=>restoreLessonPlan(JSON.stringify(p),{...record,lesson:'Bài khác'}));
 assert.throws(()=>restoreLessonPlan(JSON.stringify(p),{...record,grade:3}));
 assert.throws(()=>restoreLessonPlan('null',record));
 p.activities[0].minutes=NaN;assert.throws(()=>restoreLessonPlan(JSON.stringify(p),record));
});
test('all five grades retain the selected lesson and source',()=>{
 for(let grade=1;grade<=5;grade++){
  const r={...record,grade,id:`bai-${grade}`,lesson:`Bài khối ${grade}`,content:`Nội dung riêng khối ${grade}`};
  const p=createLessonPlan(r);assert.equal(p.grade,grade);assert.equal(p.lesson,r.lesson);assert.ok(p.integration.includes(r.content));assert.equal(totalMinutes(p),35);
 }
});

test('quick editor exports distinct Word files and keeps GDĐP aligned to the selected point', async () => {
  const model = {...record, id: 'gddp-2026-2-01', lesson: 'Bài 23: Bóp nát quả cam', activity: 'Khởi động (GDĐP)'};
  const station = ALL_25_STATIONS.find(item => item.id === 'g2-station-3');
  assert.ok(station);
  const hotspot = station.hotspots.find(item => item.id === 'g2s3-thoai');
  const alternative = station.hotspots.find(item => item.id === 'g2s3-huynh');
  assert.ok(hotspot && alternative);
  const integration = makeQuickIntegration(model, {station, hotspot, reason: 'Điểm học liệu của bài'});
  assert.match(integration.competency, /Thoại Ngọc Hầu/);
  assert.match(integration.quality, /Yêu nước/);
  assert.match(integration.assessment, /lập chợ/);
  const switched = makeQuickIntegration(model, {station, hotspot: alternative, reason: 'Điểm khác của bài'});
  assert.match(switched.assessment, /Yêu nước, thương dân/);
  assert.doesNotMatch(switched.teacher, /Nguyễn Văn Thoại/);

  const plan: QuickPlan = {
    resourceId: hotspot.id, integration, subjectOutcomes: '', subjectTeacher: '', subjectStudent: '',
    school: '', teacher: '', className: '2/24', book: '', date: '', minutes: 35, adjustments: '', placement: 'start',
  };
  assert.deepEqual(missingQuickPlan(plan, false), []);
  assert.equal(missingQuickPlan(plan, true).length, 3);
  await assert.rejects(quickLessonPlanDocx(model, plan, true));
  const zipContent = async (full: boolean) => {
    const blob = await quickLessonPlanDocx(model, plan, full);
    const bytes = Buffer.from(await blob.arrayBuffer());
    const zip = await JSZip.loadAsync(bytes);
    return zip.file('word/document.xml')?.async('string') ?? '';
  };
  const insert = await zipContent(false);
  assert.match(insert, /HOẠT ĐỘNG TÍCH HỢP GIÁO DỤC ĐỊA PHƯƠNG/);
  assert.match(insert, /Hoạt động GDĐP · 5 phút/);
  assert.match(insert, /Phẩm chất/);
  assert.doesNotMatch(insert, /Kiến thức, kĩ năng|Điều chỉnh sau bài dạy/);
  plan.subjectOutcomes = 'Đọc đúng và nêu được ý chính.';
  plan.subjectTeacher = 'Hướng dẫn luyện đọc và trao đổi.';
  plan.subjectStudent = 'Đọc và nói ý chính.';
  const full = await zipContent(true);
  assert.match(full, /KẾ HOẠCH BÀI DẠY/);
  assert.match(full, /Hoạt động môn học · 30 phút/);
  assert.match(full, /IV\. Điều chỉnh sau bài dạy/);
  assert.ok(full.indexOf('Hoạt động GDĐP · 5 phút') < full.indexOf('Hoạt động môn học · 30 phút'));
});
