import {existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ALL_25_STATIONS as stations} from './src/data/allStations';
import {themes, connections, discoveryAnswer, norm} from './src/components/station/discovery';
import {shelves} from './src/components/station/quickNames';
import {DiscoveryPanel, QuestionCard, moveIndex, discoveryTabs, relatedGroupIndexes, firstDiscoveryGroup} from './src/components/station/SeaExtra';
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
 assert.deepEqual(discoveryTabs.map(t=>t.label),['Quan sát','Tìm hiểu','Vận dụng']);
 assert.ok(html.includes('aria-label="Các mục học liệu"') && html.includes('Quan sát') && html.includes('Tìm hiểu') && html.includes('Vận dụng'),id);
 assert.ok(!html.includes('discovery-menu.webp')&&!html.includes('cdn-tile'),id);
 const primary=firstDiscoveryGroup(id);
 assert.ok(primary>=0&&primary<shelves[id].length&&!relatedGroupIndexes[id]?.includes(primary),id);
 for(const index of relatedGroupIndexes[id]||[])assert.ok(index>=0&&index<shelves[id].length,id);
}
console.log('25 station panels, 50 prompts, 25 tasks, 75 linked facts passed');
import {questionsFor,sourceLabel,sources} from './src/components/station/knowledge';
import data from './src/components/station/knowledge.json';
assert.equal(Object.keys(data.cards).length,250);
const unique=new Set<string>();
for(const {id} of stations) {
  const deck=questionsFor(id);
  assert.equal(deck.length,10,id);
  assert.equal(new Set(deck.map(c=>norm(c.q))).size,10,id);
  assert.equal(moveIndex(0,-1,deck.length),9);
  assert.equal(moveIndex(9,1,deck.length),0);
  for(const [index,{q,a,ref}] of deck.entries()){
    const html=renderToStaticMarkup(<QuestionCard card={deck[index]} index={index} total={deck.length} choose={()=>{}}/>);
    assert.ok(html.includes(q) && html.includes(a) && html.includes(sourceLabel(ref)),q);
    assert.ok(html.includes('Câu trước') && html.includes('Câu tiếp'));
    for(const code of ref.split(',').filter(code=>sources[code])) assert.ok(html.includes('href="'+sources[code]+'"')&&html.includes('noopener noreferrer'),code);
    assert.equal(moveIndex(moveIndex(index,1,10),-1,10),index);
    unique.add(norm(q));
    assert.ok(a.trim().length>20 && sourceLabel(ref).length>0);
    for (const token of ref.split(',')) {
      assert.ok(sources[token]?.startsWith('https://danangfantasticity.com/') || (+token>0 && +token<=4607),ref);
    }
    for(const input of [q,norm(q),'Cô ơi '+norm(q)+' ạ']) {
      assert.equal(maskStudentPrivateQuestion(input),input);
      assert.equal(childSafetyResponse(input),null,input);
      assert.equal(discoveryAnswer(id,input),a,id+' '+input);
    }
    assert.equal(discoveryAnswer(id,'Mật khẩu của em '+q),undefined);
  }
}
assert.equal(unique.size,250);
assert.deepEqual(questionsFor('unknown'),[]);
console.log('250 unique, 250 placements, 750 supported questions, 250 negative tests');
