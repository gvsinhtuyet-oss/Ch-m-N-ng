import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getStationsForGrade} from './src/data/allStations';
import {makeStationLessonDraft, prepareStationIntegration, stationTextbookSuggestions, suggestionsForStation} from './src/features/teacher/StationTextbookSuggestions';

test('each grade 2 station has usable suggestions with an official textbook source',()=>{
  const stations=getStationsForGrade(2);
  assert.equal(stations.length,5);
  for (const station of stations) {
    const suggestions=suggestionsForStation(station,'',[]);
    assert.ok(suggestions.length>0 && suggestions.length<=3,station.id);
    assert.deepEqual(suggestionsForStation(station,'unknown-point',[]),[]);
    for (const {suggestion,resource} of suggestions) {
      assert.equal(new URL(suggestion.source).hostname,'sachdientu.nxbgd.vn');
      const draft=makeStationLessonDraft(suggestion,station,'draft');
      const integration=prepareStationIntegration(draft,resource);
      assert.equal(draft.week,'');
      assert.equal(draft.resourceLinks?.[0].hotspotId,resource.hotspot.id);
      assert.equal(integration.student,suggestion.task);
      assert.equal(integration.assessment,suggestion.outcome);
      assert.ok(integration.source.includes(suggestion.source));
    }
  }
  assert.equal(stationTextbookSuggestions.length,9);
  assert.deepEqual(suggestionsForStation(getStationsForGrade(1)[0],'',[]),[]);
});

test('recognizes an imported plan by grade, subject and normalized lesson title',()=>{
  const station=getStationsForGrade(2).find(item=>item.id==='g2-station-1')!;
  const [item]=suggestionsForStation(station,'g2s1-lang-chieu',[]);
  const imported={...makeStationLessonDraft(item.suggestion,station,'imported'),subject:'TNXH',week:'7',
    lesson:'Bài 02. Nghề nghiệp của người lớn trong gia đình',activity:'Khởi động',resourceLinks:[]};
  const matches=suggestionsForStation(station,'g2s1-lang-chieu',[{...imported,id:'wrong-grade',grade:1},imported]);
  assert.deepEqual(matches[0].matches,[imported]);
  assert.equal(matches[0].matches[0].week,'7');
  assert.equal(matches[0].matches[0].activity,'Khởi động');
});
