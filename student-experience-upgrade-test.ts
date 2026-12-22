import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {Station,StudentStationProgress,ExplorationHotspot} from './src/types/index.ts';
import {resumeStage,resumeHotspotIndex,recommendJourney,missingEarnedReward} from './src/features/stations/stageAccess.ts';
import {createStudyPack} from './src/services/StationStudyPack.ts';

const point=(id:string,extra:Partial<ExplorationHotspot>={}):ExplorationHotspot=>({id,stationId:'test-station',titleVi:`Điểm ${id}`,image:'/learning/grade2/media/approved.webp',narrationVi:'Lời thuyết minh đã duyệt.',keyFactVi:'Điều cần nhớ.',sources:['Nguồn thử nghiệm'],...extra});
const station={id:'test-station',grade:2,number:2,titleVi:'Trạm thử <script>',subtitleVi:'Học liệu thử nghiệm',officialCurriculumReference:'Nguồn chương trình',sources:[{title:'Nguồn giáo dục',organization:'Đơn vị',verified:true}],hotspots:[point('a'),point('b'),point('c')],rewards:[{id:'r1',stage:1},{id:'r2',stage:2},{id:'r3',stage:3}]} as unknown as Station;
const progress=(extra:Partial<StudentStationProgress>={}):StudentStationProgress=>({studentId:'synthetic-only',stationId:station.id,stage1Completed:false,stage2Completed:false,stage3Completed:false,stage4Completed:false,stationCompleted:false,exploredHotspotIds:[],rewardsCollected:[],stampReceived:false,journeyMapReceived:false,keyFragmentReceived:false,lastVisitedAt:'2026-01-01T00:00:00Z',syncStatus:'local_only',...extra});

test('resume chooses only earned stages; completed review begins at stage 1; interrupted rewards recover',()=>{
  const p=progress();assert.equal(resumeStage(station,p),1);
  assert.equal(resumeStage(station,progress({stage2Completed:true})),1);
  assert.equal(resumeStage(station,progress({stage1Completed:true})),1);
  assert.equal(missingEarnedReward(station,progress({stage1Completed:true}),1),true);
  assert.equal(resumeStage(station,progress({stage1Completed:true,rewardsCollected:['r1']})),2);
  const p2=progress({stage1Completed:true,stage2Completed:true,rewardsCollected:['r1','r2']});
  assert.equal(resumeStage(station,p2),3);
  assert.equal(resumeStage(station,{...p2,stage3Completed:true}),3);
  assert.equal(resumeStage(station,{...p2,stage3Completed:true,rewardsCollected:['r1','r2','r3']}),4);
  assert.equal(resumeStage(station,{...p2,stampReceived:true}),1);
  assert.equal(p.stage1Completed,false);assert.deepEqual(p.rewardsCollected,[]);
});

test('resume first unanswered point without skipping or completing anything; teacher review starts at first point',()=>{
  const p=progress({exploredHotspotIds:['a','c','unknown']});
  assert.equal(resumeHotspotIndex(station.hotspots,p),1);
  assert.equal(resumeHotspotIndex(station.hotspots,p,true),0);
  assert.equal(resumeHotspotIndex(station.hotspots,{...p,stage1Completed:true}),0);
  assert.equal(resumeHotspotIndex(station.hotspots,progress({exploredHotspotIds:['a','b','c']})),2);
  assert.deepEqual(p.exploredHotspotIds,['a','c','unknown']);
});

test('recommendation resumes latest unfinished station, excludes completed/stamped stations and respects grade list',()=>{
  const entry=(number:number,p:StudentStationProgress)=>({station:{number},progress:p});
  const rows=[entry(1,progress({stampReceived:true})),entry(2,progress({startedAt:'2026-01-01',lastVisitedAt:'2026-01-01'})),entry(4,progress({startedAt:'2026-01-02',lastVisitedAt:'2026-01-02'})),entry(3,progress())];
  assert.equal(recommendJourney(rows)?.station.number,4);
  assert.equal(recommendJourney([rows[0],rows[3]])?.station.number,3);
  assert.equal(recommendJourney([rows[0]]),undefined);
  assert.equal(rows[2].progress.stage1Completed,false);
});

test('text-only handout includes the points and sources, escapes edited text and never fetches or exposes correct answers',async()=>{
  const modified={...station,hotspots:[point('a',{narrationVi:'<img src="https://untrusted.example/track"> & chữ',interaction:{id:'q',type:'single-choice',questionVi:'SECRET QUESTION',options:[{id:'1',textVi:'SECRET ANSWER',isCorrect:true}],explanationVi:'SECRET KEY'}})]};
  let calls=0;
  const pack=await createStudyPack(modified,{origin:'https://app.example',includeMedia:false,recording:()=>{throw Error('must not read recordings');},fetcher:async()=>{calls++;throw Error('must not fetch');}});
  assert.equal(calls,0);assert.equal(pack.pointCount,1);assert.equal(pack.photoCount,0);assert.equal(pack.audioCount,0);
  assert.match(pack.html,/&lt;img src=&quot;https:\/\/untrusted\.example\/track&quot;&gt; &amp; chữ/);
  assert.doesNotMatch(pack.html,/<script>|SECRET QUESTION|SECRET ANSWER|SECRET KEY|<img src="https:/);
  assert.match(pack.html,/Content-Security-Policy/);assert.match(pack.html,/Nguồn giáo dục/);
  assert.match(pack.filename,/\.html$/);
});

test('only same-origin allowed media with credits and exact provided recordings are embedded; failed assets are never fabricated',async()=>{
  const data={...station,hotspots:[point('a',{mediaRights:'ALLOWED',mediaCredit:'Tác giả · giấy phép'}),point('b',{mediaRights:'LINK_ONLY',mediaCredit:'Chỉ liên kết'}),point('c',{mediaRights:'OWNED_BY_SCHOOL',mediaCredit:'Của trường',image:'/api/teacher/proposals'}),point('d',{mediaRights:'ALLOWED',mediaCredit:'Ảnh khác mạng',image:'https://third-party.example/abc.webp'}),point('e',{mediaRights:'ALLOWED',image:'/learning/grade2/media/unknown.webp'})]};
  const requests:string[]=[];const ticks:number[]=[];
  const pack=await createStudyPack(data,{origin:'https://app.example',includeMedia:true,recording:p=>p.id==='a'?'/audio/stage1/grade2/g2-a.abcdef.mp3':p.id==='b'?'/audio/stage1/grade2/g2-b.abcdef.mp3':undefined,onProgress:done=>ticks.push(done),fetcher:async(input,init)=>{
    requests.push(String(input));assert.equal(init?.credentials,'omit');assert.equal(init?.redirect,'error');
    if(String(input).includes('g2-b'))return new Response('not audio',{headers:{'Content-Type':'text/html'}});
    const mime=String(input).endsWith('.mp3')?'audio/mpeg':'image/webp';return new Response(new Uint8Array([1,2,3]),{headers:{'Content-Type':mime}});
  }});
  assert.equal(pack.photoCount,1);assert.equal(pack.audioCount,1);assert.equal(requests.length,3);assert.deepEqual(ticks,[1,2,3,4,5]);
  assert.match(pack.html,/data:image\/webp;base64,AQID/);assert.match(pack.html,/data:audio\/mpeg;base64,AQID/);assert.match(pack.html,/Tác giả · giấy phép/);
  assert.ok(requests.every(path=>path.startsWith('https://app.example/')));assert.ok(requests.every(path=>!path.includes('/api/')));
});

test('oversized and failed media gracefully retain reading content; abort cancels generation',async()=>{
  const data={...station,hotspots:[point('a',{mediaRights:'ALLOWED',mediaCredit:'OK'})]};
  const pack=await createStudyPack(data,{origin:'https://app.example',includeMedia:true,recording:()=>'/audio/stage1/grade2/test.mp3',fetcher:async(input)=>String(input).endsWith('.mp3')?Promise.reject(Error('offline')):new Response(new Uint8Array(2*1024*1024+1),{headers:{'Content-Type':'image/webp'}})});
  assert.equal(pack.photoCount,0);assert.equal(pack.audioCount,0);assert.match(pack.html,/Lời thuyết minh đã duyệt/);
  const controller=new AbortController();controller.abort();
  await assert.rejects(createStudyPack(data,{origin:'https://app.example',includeMedia:false,recording:()=>undefined,signal:controller.signal}),/hủy/);
});
