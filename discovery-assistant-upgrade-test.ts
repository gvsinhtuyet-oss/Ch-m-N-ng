import test from 'node:test';
import assert from 'node:assert/strict';
import {ALL_25_STATIONS} from './src/data/allStations';
import {questionsFor} from './src/components/station/knowledge';
import {galleryReferences} from './src/components/station/galleryKnowledge';
import {answerDiscoveryKnowledge,buildDiscoveryCommunicationGuide} from './src/services/DiscoveryAssistant';
import {retrieveDanangAssistantAnswer as ask} from './src/services/DanangAssistantRetrievalService';
import {readFileSync} from 'node:fs';

test('bridge covers 250 reviewed station cards and blocks every exact question in student challenge mode',()=>{
 let count=0;
 for(const station of ALL_25_STATIONS){
  for(const card of questionsFor(station.id)){
   const response=answerDiscoveryKnowledge(card.q,{station,audience:'student',stage:1});
   assert.equal(response?.answer,card.a,station.id+' '+card.q);
   assert.ok(response?.sources?.length);
   assert.equal(response?.relatedStationId,station.id);
   assert.equal(answerDiscoveryKnowledge(card.q,{station,audience:'student',stage:2}),null);
   const blocked=ask(card.q,{station,audience:'student',stage:2});
   assert.equal(blocked.layer,'help',card.q);assert.equal(blocked.sources,undefined,card.q);assert.equal(blocked.practice,undefined,card.q);
   count++;
  }
 }
 assert.equal(count,250);
});

test('all 20 expansion objects return exact reading sources and support local follow-ups without fabricated facts',()=>{
 for(const [name,[summary,label,url]] of Object.entries(galleryReferences)){
  const q=name+' là gì?';
  const result=answerDiscoveryKnowledge(q,{audience:'student',grade:2});
  assert.equal(result?.answer,summary,name);assert.deepEqual(result?.sources,[{label,url}]);
  const actual=ask(q,{audience:'student',grade:2});
  assert.ok(actual.found&&actual.sources?.length,name);
  assert.equal(actual.sources?.[0]?.url,url,name);
  const next=answerDiscoveryKnowledge('Kể em nghe thêm đi!',{previousTopic:name,grade:2});
  assert.match(next?.answer||'',/chưa có căn cứ/);assert.ok(next?.answer.includes(summary));
  const practice=answerDiscoveryKnowledge('Hỏi em một câu để kiểm tra về '+name,{grade:2});
  assert.ok(practice?.practice);assert.equal(practice?.practice?.answer,summary);assert.doesNotMatch(practice?.answer||'',/Đáp án:/);
  assert.equal(answerDiscoveryKnowledge('Tạo 3 câu hỏi kèm đáp án về '+name,{audience:'teacher'})?.answer.match(/\*\*Câu \d/g)?.length,3);
  assert.match(answerDiscoveryKnowledge('Gợi ý hoạt động 5 phút về '+name,{audience:'teacher'})?.answer||'',/2 phút: Đọc thẻ/);
  assert.equal(ask(q,{stage:2,audience:'student',grade:2}).layer,'help');
 }
 assert.equal(Object.keys(galleryReferences).length,20);
 assert.equal(answerDiscoveryKnowledge('Suối Hoa có bao nhiêu khách năm nay?',{}),null);
 assert.equal(answerDiscoveryKnowledge('Kể em nghe về Sao Hỏa',{previousTopic:'Suối Hoa'}),null);
});

test('all 25 stations offer oral and written guided self-assessment without storing drafts or grading',()=>{
 for(const station of ALL_25_STATIONS){
  const context={station,hotspot:station.hotspots[0],audience:'student' as const,stage:1};
  const spoken=buildDiscoveryCommunicationGuide('Luyện nói về bài đang học',context);
  const written=buildDiscoveryCommunicationGuide('Luyện viết về bài đang học',context);
  assert.ok(spoken?.found&&spoken.sources?.length,station.id);assert.equal(spoken.practice,undefined);
  assert.match(spoken.answer,/Tự kiểm tra/);assert.match(spoken.answer,/không thu âm/);
  assert.match(spoken.answer,/ngắt nghỉ/);assert.doesNotMatch(spoken.answer,/chữ hoa|dấu câu|dấu chấm/);
  if(station.grade<=2)assert.match(written?.answer||'',/chữ hoa/);
  assert.ok(written?.found&&written.practice,station.id);
  assert.match(written.answer,new RegExp('Lớp '+station.grade));
  assert.match(written.practice.explanation,/không phải bài văn mẫu/);assert.ok(written.practice.answer);
  assert.equal(written.practice.options,undefined);
  assert.equal(buildDiscoveryCommunicationGuide('Luyện viết về bài đang học',{...context,stage:2}),null);
 }
 assert.equal(ALL_25_STATIONS.length,25);
 for(const grade of [1,2,3,4,5]){
  const guide=ask('Luyện viết về Hội An',{grade,audience:'student'});
  assert.ok(guide.practice?.id.startsWith('discovery-guide-'),String(grade));
  assert.match(guide.answer,new RegExp('Lớp '+grade));assert.ok(guide.sources?.[0].url?.includes('unesco.org'));
 }
 const unknown=ask('Luyện viết về Sao Hỏa',{previousTopic:'Hội An',station:ALL_25_STATIONS[0]});
 assert.equal(unknown.found,false);assert.equal(unknown.practice,undefined);assert.doesNotMatch(unknown.answer,/Hội An/);
 const after=ask('Luyện viết về chủ đề vừa hỏi',{previousTopic:'Suối Hoa',grade:2,audience:'student'});
 assert.equal(after.practice?.answer,galleryReferences['Suối Hoa'][0]);
 const teacher=ask('Gợi ý luyện nói về Hội An cho lớp 2',{grade:5,audience:'teacher'});
 assert.match(teacher.answer,/Lớp 2/);assert.equal(teacher.practice,undefined);assert.match(teacher.answer,/Mời học sinh/);
 assert.equal(ask('Luyện viết về Hội An',{stage:2,audience:'student'}).layer,'help');
});

test('chat consumes central stage guard, resets on stage change and masks private text before retrieval',()=>{
 const source=readFileSync(new URL('./src/components/common/DanangAssistantChat.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(source,/discoveryAnswer\(/);
 assert.match(source,/currentGrade, stage\]\)/);
 assert.match(source,/if\(!isTeacher&&shownQuestion!==question\)/);
 assert.match(source,/!isAdmin && stage!==2 && !writingActive/);
});
