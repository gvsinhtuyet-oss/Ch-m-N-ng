import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {join} from 'node:path';
const data=JSON.parse(readFileSync('src/components/station/guidedDiscoveryData.json','utf8'));
const expected=['g1-station-1','g1-station-2','g1-station-3','g1-station-4','g1-station-5','g2-station-1','g2-station-2','g2-station-3','g2-station-4','g2-station-5','g3-station-1','g3-station-2','g3-station-3','g3-station-4','g3-station-5','g4-station-1','g4-station-2','g4-station-3','g4-station-4','g4-thu-bon-hon-kem','g5-ky-anh-me-nhu','g5-station-3','g5-station-4','g5-lua-ma-chau','g5-station-5'];
const all=Object.values(data).flatMap(s=>s.cards);
test('25 stations, curated cards and no duplicate or empty text',()=>{
 assert.deepEqual(Object.keys(data).sort(),expected.sort());
 assert.equal(Object.values(data).every(s=>s.cards.length>=4),true);
 assert.equal(new Set(all.map(c=>c.id)).size,all.length);
 for(const c of all){assert.ok(c.title&&c.lead.length>=45&&c.prompt.length>=10);assert.ok(!c.sourceUrl||c.sourceUrl.startsWith('https://'));}
 assert.equal(data['g3-station-1'].cards.length,25);
 assert.ok(data['g3-station-1'].cards.some(c=>c.title==='Bãi Rạng (Sơn Trà)'));
 assert.ok(data['g3-station-1'].cards.some(c=>c.title==='Biển Rạng (vùng Núi Thành)'));
});
test('Only local, credited media and source records, every byte matches approved inventory',()=>{
 let tested=0;
 for(const c of all){
  if(!c.photo&&!c.contextPhoto)continue;
  const p=c.photo||c.contextPhoto;
  if(c.contextPhoto){assert.ok(!c.photo);assert.ok(p.caption.startsWith("Ảnh liên hệ: "));}assert.ok(p.src.startsWith('/learning/')||p.src.startsWith('/images/real-photos/'));
  assert.ok(p.caption&&p.author&&p.license&&p.sourceUrl.startsWith('https://')&&p.licenseUrl.startsWith('https://'));
  assert.ok(p.review&&p.changes&&/^[0-9a-f]{64}$/.test(p.sha256));
  const rel=p.src.slice(1);
  const file=existsSync(join('public',rel))?join('public',rel):join(process.env.GUIDED_BASE_PUBLIC||'public',rel);
  assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),p.sha256,p.src);
  tested++;
 }
 assert.equal(tested,159);
});
test('Real stage uses one compact discovery trigger, no voice controls or student writes',()=>{
 const stage=readFileSync('src/components/station/HoiAnStage1Exploration.tsx','utf8');
 assert.equal((stage.match(/<GuidedDiscovery /g)||[]).length,1);
 assert.ok(!stage.includes('<StationExtra '));
 assert.ok(stage.includes('<NarrationButton'));
 const ui=readFileSync('src/components/station/GuidedDiscovery.tsx','utf8');
 assert.ok(!/speakNarration|progressService|firebase|setInterval|setTimeout/.test(ui));
 assert.equal((ui.match(/<dialog /g)||[]).length,1);
 assert.ok(ui.includes('Chưa có ảnh riêng đủ hồ sơ sử dụng'));
});
test('Review-only references remain separate; complete 25-station teaching preview',()=>{
 const report=JSON.parse(readFileSync('content-review/guided-discovery-inventory.json','utf8'));
 let refs=0,open=0;
 for(const c of all){
   if(c.photo)open++;
   if(!c.referencePhoto)continue;
   refs++; const p=c.referencePhoto;
   assert.equal(c.photo,null);
   assert.equal(p.licenseUrl,null);
   assert.ok(p.review.includes('Chưa xác nhận')&&p.license.includes('Chưa xác nhận'));
   assert.ok(p.src.startsWith('/learning/')||p.src.startsWith('/images/real-photos/'));
   assert.ok(!p.src.startsWith('/learning/discovery/guided/'));
   const rel=p.src.slice(1);
   const file=existsSync(join('public',rel))?join('public',rel):join(process.env.GUIDED_BASE_PUBLIC||'public',rel);
   assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),p.sha256);
 }
 assert.equal(open,report.cardsWithPhoto);assert.equal(refs,report.reviewOnlyCards);
 assert.equal(all.filter(c=>c.photo||c.referencePhoto||c.contextPhoto).length,159);
 assert.equal(report.cardsWithAnyPreviewPhoto,159);
 assert.equal(report.cardsWithoutAnyPreviewPhoto,0);
 assert.equal(report.cardsWithAnyReleasePhoto,159);
 assert.equal(report.cardsWithContextPhoto,all.filter(c=>c.contextPhoto).length);
 assert.ok(Object.values(data).every(s=>s.cards.some(c=>c.photo||c.referencePhoto||c.contextPhoto)));
 assert.ok(Object.values(data).every(s=>s.cards.some(c=>c.id===s.featuredCardId&&(c.photo||c.referencePhoto||c.contextPhoto))));
 assert.equal(report.stationsWithAnyPreviewPhoto,25);
 const ui=readFileSync('src/components/station/GuidedDiscovery.tsx','utf8');
 assert.ok(ui.includes("import.meta.env.VITE_GUIDED_REVIEW_IMAGES==='1'"));
 assert.ok(ui.includes('referenceMode?card.referencePhoto:null'));
 assert.ok(ui.includes('Ảnh tư liệu — đang xác nhận quyền sử dụng'));
});

test('Every item in both launch modes requires an image; contextual photos stay clearly marked',()=>{
 for(const c of all){assert.ok(c.photo||c.contextPhoto,c.id);assert.ok(c.photo||c.referencePhoto||c.contextPhoto,c.id);}
 assert.ok(readFileSync('src/components/station/GuidedDiscovery.tsx','utf8').includes('Ảnh liên hệ · đọc chú thích'));
});

test('Compact classroom text is at most 33 words without erasing the complete lead',()=>{
  const items=Object.values(data).flatMap(s=>s.cards);
  assert.equal(items.length,159);
  for(const c of items){
    assert.ok(c.lead.length>=45,c.id);
    const brief=c.brief||c.lead;
    assert.ok(brief.trim().split(/\s+/).length<=33,c.id);
  }
  assert.ok(items.filter(c=>c.brief).length>=60);
});
