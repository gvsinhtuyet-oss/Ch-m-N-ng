import {test} from 'node:test';import assert from 'node:assert/strict';
import {recordsFromRows} from './src/services/TeacherWorkspaceService';
test('Vietnamese headers map independently of column order',()=>{const rows=recordsFromRows([['Tiêu đề'],['Tuần','Tên bài học','Môn học','Địa chỉ tích hợp','Nội dung tích hợp','Mức độ'],['3','Bài hiện hành','Tiếng Việt','Luyện tập','Hội An','Liên hệ']],2);assert.equal(rows[0].lesson,'Bài hiện hành');assert.equal(rows[0].activity,'Luyện tập');assert.equal(rows[0].content,'Hội An');assert.deepEqual(rows[0].resourceLinks,[]);});
test('ambiguous/incomplete rows require teacher correction',()=>{assert.throws(()=>recordsFromRows([['Tên bài','Nội dung']],2));assert.throws(()=>recordsFromRows([['Tên bài','Môn học','Nội dung'],['Bài','','Hội An']],2));});

import {readPlanTable, type PdfText} from './src/services/teacherPlanPdfTable';

function pdfLine(y:number, cells:[number,string][]):PdfText[] {
 return cells.map(([x,text])=>({x,y,text,width:text.length*4.4,height:9}));
}
test('PDF table reads wrapped cells, repeated headers and warns for image-only pages',()=>{
 const header=pdfLine(730,[[28,'STT'],[65,'Môn học'],[145,'Tuần'],[190,'Tên bài'],[315,'Nội dung GDĐP']]);
 const parsed=readPlanTable([
  [...header,
   ...pdfLine(710,[[28,'1'],[65,'Tiếng Việt'],[145,'5'],[190,'Bài thứ nhất'],[315,'Tìm hiểu lễ hội']]),
   ...pdfLine(699,[[315,'ở làng em']]),
   ...pdfLine(678,[[28,'2'],[145,'6'],[190,'Bài tiếp theo'],[315,'Giữ gìn di tích']])],
  [...header,...pdfLine(710,[[28,'3'],[65,'TNXH'],[145,'7'],[190,'Bài khác'],[315,'Một di tích ở Đà Nẵng']])],
  [],
 ]);
 const records=recordsFromRows(parsed.rows,2);
 assert.equal(records.length,3);
 assert.equal(records[0].content,'Tìm hiểu lễ hội ở làng em');
 assert.equal(records[1].subject,'Tiếng Việt');
 assert.equal(records[2].week,'7');
 assert.deepEqual(parsed.skippedPages,[3]);
});
