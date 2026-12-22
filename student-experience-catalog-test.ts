import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ALL_25_STATIONS} from './src/data/allStations';
import {createStudyPack} from './src/services/StationStudyPack';
import {resumeHotspotIndex,resumeStage} from './src/features/stations/stageAccess';
import type {StudentStationProgress} from './src/types';

test('all 25 unchanged stations export their exact points and resume without awarding progress',async()=>{
  assert.equal(ALL_25_STATIONS.length,25);
  assert.equal(new Set(ALL_25_STATIONS.map(s=>s.id)).size,25);
  const count=ALL_25_STATIONS.reduce((sum,s)=>sum+s.hotspots.length,0);
  console.log(`Catalog contract: 25 stations, ${count} authored points`);
  for(const station of ALL_25_STATIONS){
    assert.ok(station.hotspots.length>0,station.id);
    const prefix=station.hotspots.slice(0,-1).map(h=>h.id);
    const progress:StudentStationProgress={studentId:'synthetic',stationId:station.id,stage1Completed:false,stage2Completed:false,stage3Completed:false,stage4Completed:false,stationCompleted:false,exploredHotspotIds:prefix,rewardsCollected:[],stampReceived:false,journeyMapReceived:false,keyFragmentReceived:false,lastVisitedAt:'2026-01-01T00:00:00Z',syncStatus:'local_only'};
    assert.equal(resumeStage(station,progress),1);
    assert.equal(resumeHotspotIndex(station.hotspots,progress),station.hotspots.length-1);
    const pack=await createStudyPack(station,{origin:'https://test.invalid',includeMedia:false,recording:()=>undefined,fetcher:async()=>{throw Error('No network for text study pack');}});
    assert.equal(pack.pointCount,station.hotspots.length);
    assert.equal((pack.html.match(/<section>/g)||[]).length,station.hotspots.length);
    assert.equal(progress.stationCompleted,false);assert.deepEqual(progress.rewardsCollected,[]);
  }
});
