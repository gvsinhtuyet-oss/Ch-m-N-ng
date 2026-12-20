import assert from 'node:assert/strict';
import {seaAnswer} from './src/components/station/discovery';
for(const name of ['Nam Ô','Mân Thái','Non Nước','Mỹ An','Phạm Văn Đồng']){
 assert.ok(seaAnswer(name+' có gì thú vị?'));
}
assert.match(seaAnswer('Da Nang co nhieu bien ko') || '',/Nam Ô/);
assert.match(seaAnswer('bien nao co da dep') || '',/Cu Đê/);
assert.match(seaAnswer('bien nao co cho ca') || '',/Mân Thái/);
assert.match(seaAnswer('em di bien An Bang roi') || '',/Em nhớ/);
assert.equal(seaAnswer('nam o co ca map khong'),undefined);
assert.equal(seaAnswer('em di bien bi duoi nuoc'),undefined);
console.log('11 checks passed');
