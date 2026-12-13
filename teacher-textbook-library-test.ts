import {test} from 'node:test';
import assert from 'node:assert/strict';
import books from './src/features/teacher/officialTextbooks.json';

test('official grade catalog: unique links and complete volume pairs',()=>{
  assert.equal(books.length,58);
  assert.equal(new Set(books.map(book=>book.slug)).size,58);
  assert.deepEqual([1,2,3,4,5].map(grade=>books.filter(book=>book.grade===grade).length),[10,10,12,13,13]);
  for (const grade of [1,2,3,4,5]) {
    const catalog = books.filter(book=>book.grade===grade);
    for (const subject of ['Tiếng Việt','Toán']) {
      assert.deepEqual(catalog.filter(book=>book.subject===subject).map(book=>book.volume),[1,2]);
    }
    for (const book of catalog) assert.match(book.slug,new RegExp('^[a-z-]+-'+grade+'(?:-tap-(?:mot|hai))?-tn$'));
    assert.equal(catalog.some(book=>book.subject==='Lịch sử và Địa lí'),grade>=4);
  }
});
