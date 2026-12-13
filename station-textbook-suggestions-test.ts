import {test} from 'node:test';
import assert from 'node:assert/strict';
import Zip from 'jszip';
import {type QuickPlan,quickLessonPlanDocx} from './src/services/QuickLessonPlanService';
import {reviewImportedLesson,reviewImportedResources} from './src/features/teacher/ImportedTextbookReview';
import officialBooks from './src/features/teacher/officialTextbooks.json';
import {getStationsForGrade} from './src/data/allStations';
import {makeStationLessonDraft, prepareStationIntegration, stationTextbookSuggestions, suggestionsForStation} from './src/features/teacher/StationTextbookSuggestions';

test('all 25 stations support both directions and export a Word with the curated activity',async()=>{
  for (const grade of [1,2,3,4,5]) {
    const stations=getStationsForGrade(grade);
    assert.equal(stations.length,5);
    for (const station of stations) {
      const suggestions=suggestionsForStation(station,'',[]);
      assert.ok(suggestions.length>0 && suggestions.length<=3,station.id);
      assert.deepEqual(suggestionsForStation(station,'unknown-point',[]),[]);
      for (const {suggestion,resource} of suggestions) {
        const source=new URL(suggestion.source);
        if(grade===2)assert.equal(source.hostname,'sachdientu.nxbgd.vn');
        else {
          assert.equal(source.hostname,'www.truonghocsoquocgia.vn');
          assert.ok(officialBooks.some(book=>book.grade===grade&&book.subject===suggestion.subject&&source.pathname==='/sach/'+book.slug));
        }
        const draft=makeStationLessonDraft(suggestion,station,'draft');
        const integration=prepareStationIntegration(draft,resource);
        assert.equal(draft.week,'');
        assert.equal(draft.resourceLinks?.[0].hotspotId,resource.hotspot.id);
        assert.equal(integration.student,suggestion.task);
        assert.equal(integration.assessment,suggestion.outcome);
        const row={...draft,content:'Tìm hiểu quê hương',week:'7',resourceLinks:[]};
        const matching=reviewImportedLesson(row);
        assert.equal(matching.status,'matched',draft.lesson);
        const results=reviewImportedResources(row,stations,matching.lessons[0]);
        assert.ok(results.some(item=>item.hotspot.id===resource.hotspot.id));
        assert.ok(results.every(item=>item.station.grade===grade));
        const plan:QuickPlan={resourceId:resource.hotspot.id,integration,subjectOutcomes:'',subjectTeacher:'',subjectStudent:'',
          school:'',teacher:'',className:'',book:'Kết nối tri thức với cuộc sống',date:'',minutes:35,placement:'end',adjustments:''};
        const blob=await quickLessonPlanDocx(draft,plan,false);
        const zip=await Zip.loadAsync(await blob.arrayBuffer());
        const xml=await zip.file('word/document.xml')!.async('string');
        assert.ok(xml.includes(suggestion.task));
        assert.ok(xml.includes(suggestion.outcome));
        assert.ok(xml.includes(suggestion.source));
      }
    }
  }
  assert.equal(stationTextbookSuggestions.length,29);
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
