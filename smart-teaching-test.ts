import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync,readFileSync} from 'node:fs';
import {ALL_25_STATIONS} from './src/data/allStations';
import {makeSmartProgram,storedTeachingChoice,SMART_PROGRAM_VERSION} from './src/services/TeacherSmartProgram';
import {auditPointMedia,openLicense,teachingPhotoSet,teacherPhotoCandidates} from './src/services/TeacherPublishedMedia';
import {stage1Narration} from './src/components/station/stage1Narration';
const catalog=ALL_25_STATIONS;
const allIds=catalog.map(s=>s.id);
const p=(ids:string[],grade=4,mode:'quick'|'theme'|'full'='theme')=>makeSmartProgram(catalog,ids,grade,mode);
const points=(program:ReturnType<typeof p>)=>program.slides.filter(x=>x.kind==='point');
const original=JSON.stringify(catalog);
test('25 unique stations in 5 grades, 121 unique discovery points',()=>{
 assert.equal(new Set(allIds).size,25);assert.equal(new Set(catalog.flatMap(s=>s.hotspots.map(h=>h.id))).size,121);
 for(const g of [1,2,3,4,5])assert.equal(catalog.filter(s=>s.grade===g).length,5);
});
test('Single Hội An grade 2 includes actual approved station content and question',()=>{
 const program=p(['g2-station-4'],2,'full');assert.equal(points(program).length,6);
 assert.ok(points(program).every(x=>x.originalGrade===2&&x.point?.narrationVi));
 assert.ok(program.locations.some(x=>x.name.includes('Hội An')));
 assert.equal(program.linkedTopic,null);
});
test('Teacher grade 4 picks Hội An grade 2 and Mỹ Sơn grade 4; no filtering by grade',()=>{
 const program=p(['g2-station-4','g4-station-2'],4,'quick');
 assert.equal(program.grade,4);assert.deepEqual(points(program).map(x=>x.originalGrade),[2,4]);
 assert.equal(program.linkedTopic,'two-world-heritages');
 assert.deepEqual(program.locations.map(x=>x.name),['Phố cổ Hội An','Khu đền tháp Mỹ Sơn']);
 assert.ok(program.slides.find(x=>x.kind==='connection')?.body.includes('Bảo tàng'));
});
test('Three linked stations reorder Mỹ Sơn → Thu Bồn → Hội An and verified sources',()=>{
 const program=p(['g2-station-4','g4-thu-bon-hon-kem','g4-station-2']);
 assert.deepEqual(program.stationIds,['g4-station-2','g4-thu-bon-hon-kem','g2-station-4']);
 assert.equal(program.linkedTopic,'thu-bon-two-heritages');const c=program.slides.find(x=>x.kind==='connection')!;
 assert.ok(c.body.includes('không phải một quần thể'));assert.equal(c.sources.length,3);
});
test('Unrelated selection stays an exploration journey without fictional connection',()=>{
 const program=p(['g1-station-2','g5-station-5']);assert.equal(program.linkedTopic,null);
 assert.ok(!program.slides.some(x=>x.kind==='connection'));assert.deepEqual(program.stationIds,['g1-station-2','g5-station-5']);
});
test('Craft station has existing actual lesson and observation/quiz content',()=>{
 const program=p(['g3-station-4'],3,'full');assert.equal(points(program).length,4);
 assert.ok(program.slides[0].prompt.includes('nguyên liệu'));assert.ok(points(program).some(x=>x.title.includes('nước mắm')));
});
test('No silently dropping selected stations when short time is insufficient',()=>{
 const program=p(allIds,5,'quick');assert.equal(new Set(points(program).map(x=>x.stationId)).size,25);assert.ok(program.warning);assert.ok(program.suggestedMinutes>3);
});
test('Every station can generate an entire single-station lesson without rewriting originals',()=>{
 for(const s of catalog){const program=p([s.id],s.grade,'full');
 assert.deepEqual(points(program).map(x=>x.point?.id),s.hotspots.map(h=>h.id));
 assert.ok(points(program).every(x=>x.options?.some(o=>o.isCorrect)||x.answer));
 assert.equal(program.slides.at(-1)?.kind,'summary');}
 assert.equal(JSON.stringify(catalog),original);
});
test('Snapshot is detached from original content for a teaching session',()=>{
 const program=p(['g2-station-4'],4,'full');
 const content=points(program)[0];assert.notEqual(content.station,catalog.find(s=>s.id==='g2-station-4'));
 content.point!.titleVi='fixture only';assert.equal(JSON.stringify(catalog),original);
});
test('Versioned stored choice restores class, cross-grade IDs and mode; rejects stale/invalid',()=>{
 const raw=JSON.stringify({version:SMART_PROGRAM_VERSION,grade:4,ids:['g2-station-4','bogus','g4-station-2','g2-station-4'],mode:'quick'});
 assert.deepEqual(storedTeachingChoice(raw,catalog),{grade:4,ids:['g2-station-4','g4-station-2'],mode:'quick'});
 assert.equal(storedTeachingChoice(raw.replace(SMART_PROGRAM_VERSION,'old'),catalog),null);
 assert.equal(storedTeachingChoice('{bad',catalog),null);
 assert.throws(()=>p(['unknown']));assert.throws(()=>p([],4));assert.throws(()=>p(allIds,8));
});
test('Image policy preserves original URLs and only embeds local images with open licenses',()=>{
 let total=0;for(const s of catalog)for(const h of s.hotspots){
  const audit=auditPointMedia(s,h);assert.equal(audit.original,h.image);assert.ok(audit.status);
  for(const photo of teachingPhotoSet(s,h)){assert.ok(photo.local&&photo.src.startsWith('/')&&openLicense(photo.license));assert.ok(photo.sourceUrl.startsWith('https://')&&photo.author&&photo.caption);assert.ok(existsSync('public'+photo.src),photo.src);total++;}
 }assert.ok(total>0);assert.equal(JSON.stringify(catalog),original);
 assert.equal(openLicense('Publisher copyright; no open licence stated'),false);
});
test('New source candidates have explicit rights and are not advertised as available files',()=>{
 for(const [id,items] of Object.entries(teacherPhotoCandidates)){assert.ok(catalog.some(s=>s.hotspots.some(h=>h.id===id)));for(const row of items){assert.ok(openLicense(row.license)&&row.author&&row.sourceUrl);assert.equal(row.local,false);assert.equal(row.src,'');}}
});
test('Recorded narration matched against exact current point; any changed text has no stale recording',()=>{
 let matched=0;for(const s of catalog)for(const h of s.hotspots){const src=stage1Narration(s,h,'vi');if(src){assert.ok(existsSync('public'+src),src);matched++;}assert.equal(stage1Narration(s,{...h,narrationVi:h.narrationVi+' X'},'vi'),undefined);}assert.ok(matched>0);
});
test('Teacher integration renders in existing dashboard without backend or progress service writes',()=>{
 const ui=readFileSync('src/features/teacher/TeacherSmartClassroom.tsx','utf8');const dash=readFileSync('src/features/teacher/TeacherDashboard.tsx','utf8');
 assert.match(dash,/<TeacherSmartClassroom/);assert.match(dash,/<GddpTeacherLookup/);
 assert.doesNotMatch(ui,/fetch\(|progressService|authService|studentSyncService|Firestore/);
 assert.match(ui,/InteractiveGeoMap/);assert.match(ui,/playRecordedNarration/);assert.match(ui,/DẠY NGAY/);
});

test('Reviewed caves and heritage photos are available in the teacher gallery without changing originals',()=>{
 for(const [id,files] of [['hoi-an-cong-trinh',['chua-cau']],['g4-station-2-textbook-point-1',['my-son']],['nghs-hang-dong-chua',['huyen-khong','am-phu']]] as const){
  const s=catalog.find(s=>s.hotspots.some(h=>h.id===id))!;
  const h=s.hotspots.find(h=>h.id===id)!;
  const photos=teachingPhotoSet(s,h);
  for(const file of files)assert.ok(photos.some(p=>p.src==='/learning/discovery/reviewed/'+file+'.jpg'),file);
 }
 assert.equal(JSON.stringify(catalog),original);
});
