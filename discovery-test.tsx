import {existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ALL_25_STATIONS as stations} from './src/data/allStations';
import {themes, connections, discoveryAnswer, norm} from './src/components/station/discovery';
import {DiscoveryPanel} from './src/components/station/SeaExtra';
import {childSafetyResponse} from './src/services/DanangAssistantRetrievalService';
import {maskStudentPrivateQuestion} from './src/components/common/DanangAssistantChat';
assert.equal(stations.length,25);
assert.deepEqual(Object.keys(themes).sort(),stations.map(s=>s.id).sort());
for(const {id} of stations) {
 const [question,answer,task] = themes[id];
 for(const q of [question,norm(question)]) {
   assert.equal(discoveryAnswer(id,q),answer,id);
   assert.equal(childSafetyResponse(q),null,q);
   assert.equal(maskStudentPrivateQuestion(q),q);
 }
 assert.equal(discoveryAnswer(id,'Em kể gì?'),task);
 assert.equal(discoveryAnswer(id,'không rõ'),undefined);
 const cards=connections(id,stations);
 assert.equal(new Set(cards.map(c=>c.ref)).size,3);
 for(const c of cards) assert.ok(c.image && existsSync('public'+c.image) && c.label && c.keyFactVi && !c.ref.startsWith(id+':'),c.ref);
 const html=renderToStaticMarkup(<DiscoveryPanel id={id} close={()=>{}}/>);
 assert.ok(html.includes(id==='g3-station-1'?'Nam Ô':question),id);
}
console.log('25 station panels, 50 prompts, 25 tasks, 75 linked facts passed');
