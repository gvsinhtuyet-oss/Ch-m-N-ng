import React from 'react';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {renderToStaticMarkup} from 'react-dom/server';
import {QuickGallery,online,sourcePages} from './src/components/station/SeaExtra';
import {shelves,streamRefs,streamSources,pictures,photoNotes} from './src/components/station/quickNames';
import {galleryReferences,galleryPhotoCredits} from './src/components/station/galleryKnowledge';
import {themes,discoveryAnswer} from './src/components/station/discovery';
assert.deepEqual(Object.keys(shelves).sort(),Object.keys(themes).sort());
const names=new Set<string>();
for(const [id,groups] of Object.entries(shelves)){
 const list=groups.flatMap(g=>g[1]);
 assert.equal(list.length,new Set(list).size,id);
 groups.forEach(([,items],group)=>{
 const html=renderToStaticMarkup(<QuickGallery id={id} group={group} photo="" pick={()=>{}} switchGroup={()=>{}}/>);
 items.forEach((item,i)=>{
   names.add(item);
   assert.ok(html.includes(item),item);
   if(id==='g1-station-3'){
     const ref=streamRefs[group][i];
     assert.ok(typeof ref==='number'?streamSources[ref]:Number(ref)>0,item);
   }
 });
 });
}
for(const [name,file] of Object.entries(pictures))assert.ok(names.has(name)&&existsSync('public'+file),name);
for(const q of ['Da Nang co nhieu suoi ko','con suoi nao nua','còn thác nào nữa','suối nước nóng nào'])assert.ok(discoveryAnswer('g1-station-3',q),q);
console.log(names.size,new Set(Object.values(pictures)).size,shelves['g1-station-3'].flatMap(g=>g[1]).length);

assert.equal(names.size,140);
assert.equal(Object.keys(pictures).length,95);
assert.equal(Object.keys(online).length,0);
for(const name of names){
 const refs=[pictures[name],online[name],sourcePages[name]].filter(Boolean);
 assert.ok(refs.length<=1,name);
 if(online[name]){
   const item=online[name];
   assert.ok(item.author && item.source.startsWith('https://commons.wikimedia.org/wiki/File') && item.license.startsWith('https://creativecommons.org/licenses/'),name);
   assert.ok(['upload.wikimedia.org','thumb.wikimedia.org'].includes(new URL(item.url).hostname),name);
 }
 if(sourcePages[name])assert.equal(new URL(sourcePages[name]).protocol,'https:');
}
for(const name of [...Object.keys(online),...Object.keys(sourcePages)])assert.ok(names.has(name),name);
assert.notEqual(pictures['Suối Mơ – Hà Nha'],pictures['Suối Mơ – Bà Nà']);

// Stage 2 provenance coverage: keep the exact 140-name inventory and never confuse a reading source with an image.
const readingOnly=[...names].filter(name=>!pictures[name]&&!online[name]&&!sourcePages[name]);
assert.deepEqual(Object.keys(galleryReferences).sort(),readingOnly.sort());
assert.equal(readingOnly.length,20);
assert.equal(Object.keys(galleryPhotoCredits).length,62);
for(const [file,credit] of Object.entries(galleryPhotoCredits)){
 assert.ok(existsSync('public'+file)&&credit.caption&&credit.manifest,file);
 if(credit.sourceUrl)assert.equal(new URL(credit.sourceUrl).protocol,'https:');
 if(credit.licenseUrl)assert.equal(new URL(credit.licenseUrl).protocol,'https:');
}
for(const [name,file] of Object.entries(pictures)){
 assert.ok(galleryPhotoCredits[file]||photoNotes[name],name);
}
assert.equal(galleryPhotoCredits['/images/real-photos/my-son.webp'].reviewNeeded,true);
assert.match(galleryPhotoCredits[pictures['Mỹ Sơn']].license!,/CC BY-SA/);
assert.match(galleryPhotoCredits['/images/real-photos/thung-thanh-pham.webp'].caption,/Trà Bồng/);
assert.match(galleryPhotoCredits[pictures['Thúng chai Thọ Quang']].caption,/Thọ Quang/);
for(const name of ['Huyền Không','Âm Phủ','Mỹ Sơn','Chùa Cầu']){
 assert.ok(pictures[name].startsWith('/learning/discovery/reviewed/'),name);
 assert.ok(galleryPhotoCredits[pictures[name]].licenseUrl,name);
}
for(const [name,ref] of Object.entries(galleryReferences)){
 assert.equal(new URL(ref[2]).protocol,'https:',name);
 assert.ok(ref[0].length>25 && ref[1].length>10,name);
 const station=Object.entries(shelves).find(([,groups])=>groups.some(g=>g[1].includes(name)))!;
 const group=station[1].findIndex(g=>g[1].includes(name));
 const markup=renderToStaticMarkup(<QuickGallery id={station[0]} group={group} photo={name} pick={()=>{}} switchGroup={()=>{}} speak={()=>{}}/>);
 assert.ok(markup.includes('Nguồn kiến thức')&&markup.includes('Chưa có ảnh riêng được đối chiếu')&&markup.includes('Nghe kiến thức'),name);
 assert.ok(markup.includes(ref[2])&&markup.includes('noopener noreferrer'),name);
}
for(const [name,file] of Object.entries(pictures)){
 const station=Object.entries(shelves).find(([,groups])=>groups.some(g=>g[1].includes(name)))!;
 const group=station[1].findIndex(g=>g[1].includes(name));
 const markup=renderToStaticMarkup(<QuickGallery id={station[0]} group={group} photo={name} pick={()=>{}} switchGroup={()=>{}}/>);
 assert.ok(markup.includes('Nguồn ảnh'),name);
 const credit=galleryPhotoCredits[file];
 if(credit?.sourceUrl) assert.ok(markup.includes(credit.sourceUrl),name);
 if(credit?.reviewNeeded) assert.ok(markup.includes('Chưa xác nhận được nguồn ảnh gốc'),name);
}
console.log('140/140 names with image/reading provenance; 20 new reading cards; 95 local photo entries with notes or manifest');
