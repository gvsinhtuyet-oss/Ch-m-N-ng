import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {GddpRecord} from './src/services/GddpService';
import {getStationsForGrade} from './src/data/allStations';
import {reviewImportedLesson,reviewImportedResources} from './src/features/teacher/ImportedTextbookReview';

const stations=getStationsForGrade(2);
const record=(overrides: Partial<GddpRecord>={}):GddpRecord=>({
  id:'sample', grade:2, subject:'TV', week:'31', lesson:'Bai 23. Doc: Bop nat qua cam',
  content:'Tìm hiểu quê hương', integrationType:'Liên hệ', activity:'Mở đầu', resourceLinks:[], ...overrides,
});

test('normalizes a clear title without changing imported fields or confirming a link',()=>{
  const row=record();
  const before=structuredClone(row);
  const review=reviewImportedLesson(row);
  assert.equal(review.status,'matched');
  assert.equal(review.lessons[0].lesson,'Bài 23: Bóp nát quả cam');
  const resources=reviewImportedResources(row,stations,review.lessons[0]);
  assert.equal(resources[0].hotspot.id,'g2s3-thoai');
  assert.ok(resources[0].task.includes('Nguyễn Văn Thoại'));
  assert.deepEqual(row,before);
});

test('partial titles and conflicting numbers need a teacher selection',()=>{
  const partial=record({lesson:'Bài về đất nước'});
  const review=reviewImportedLesson(partial);
  assert.equal(review.status,'choose');
  assert.equal(review.lessons.length,2);
  assert.deepEqual(reviewImportedResources(partial,stations),[]);
  const chosen=review.lessons.find(item=>item.lesson.startsWith('Bài 25'))!;
  const resources=reviewImportedResources(partial,stations,chosen);
  assert.ok(new Set(resources.map(item=>item.theme)).size===2);
  assert.equal(reviewImportedLesson(record({lesson:'Bài 26: Bóp nát quả cam'})).status,'choose');
  assert.equal(reviewImportedLesson(record({lesson:'Bài 23'})).status,'choose');
});

test('unmatched topics do not inherit links and specific names still work without a textbook match',()=>{
  const unrelated=record({content:'Tìm hiểu Sáu điệu múa của tỉnh khác'});
  assert.deepEqual(reviewImportedResources(unrelated,stations,reviewImportedLesson(unrelated).lessons[0]),[]);
  const explicit=record({lesson:'Bài chưa có trong mẫu',content:'Tim hieu Nguyen Van Thoai'});
  assert.equal(reviewImportedLesson(explicit).status,'missing');
  assert.equal(reviewImportedResources(explicit,stations)[0].hotspot.id,'g2s3-thoai');
  const selective=record({content:'Tìm hiểu di sản Hội An'});
  assert.deepEqual(reviewImportedResources(selective,stations,reviewImportedLesson(selective).lessons[0])
    .map(item=>item.station.id),['g2-station-4']);
  assert.equal(reviewImportedLesson(record({grade:3})).status,'missing');
  assert.equal(reviewImportedLesson(record({subject:'Toán'})).status,'missing');
});

test('same trạm can contain a different topic and a different figure',()=>{
  const explicit=record({content:'Tìm hiểu Huỳnh Thúc Kháng'});
  const links=reviewImportedResources(explicit,stations,reviewImportedLesson(explicit).lessons[0]);
  assert.ok(links.every(item=>item.hotspot.id!=='g2s3-thoai'));
  const science=record({subject:'TN&XH',lesson:'Nghề nghiệp của người lớn trong gia đình'});
  assert.equal(reviewImportedLesson(science).status,'matched');
});
