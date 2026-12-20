import React from 'react';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {renderToStaticMarkup} from 'react-dom/server';
import {QuickGallery} from './src/components/station/SeaExtra';
import {shelves,streamRefs,streamSources,pictures} from './src/components/station/quickNames';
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
