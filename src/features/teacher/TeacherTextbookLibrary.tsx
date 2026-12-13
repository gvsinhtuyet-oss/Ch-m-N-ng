import { useState } from 'react';
import officialTextbooks from './officialTextbooks.json';
import { normalizeSearch } from './TeacherIntegrationPlanner';

const bookLibrary = 'https://www.truonghocsoquocgia.vn/sach';
const publisherNotice = 'https://nxbgd.vn/bai-viet/nha-xuat-ban-giao-duc-viet-nam-thong-bao-ve-viec-su-dung-sach-giao-khoa-nam-hoc-2026-2027';
const searchText = (value: string) => normalizeSearch(value.replace(/[,.]/g, ' '));
const sourceLink = 'min-h-11 inline-flex items-center rounded-lg border border-sky-200 bg-white px-3 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-50';

export function TeacherTextbookLibrary({grade}: {grade: number}) {
  const [query, setQuery] = useState('');
  const books = officialTextbooks.filter(book=>book.grade===grade);
  const search = searchText(query);
  const terms = search.split(/\s+/).filter(Boolean);
  const visible = books.filter(book=>{
    const title = searchText(book.title);
    return terms.every(term=>title.includes(term));
  });
  return <section aria-labelledby="teacher-textbook-library-title" className="space-y-3 rounded-2xl border border-sky-200 bg-sky-50 p-4">
    <div className="space-y-1">
      <h3 id="teacher-textbook-library-title" className="text-lg font-black text-sky-950">Nguồn SGK lớp {grade}</h3>
      <p className="text-sm text-slate-700">Kết nối tri thức với cuộc sống · {books.length} cuốn trong danh mục của nhà xuất bản.</p>
    </div>
    <div className="flex flex-wrap gap-2">
      <a className={sourceLink} href={bookLibrary+'?lop='+grade} target="_blank" rel="noreferrer">Mở trọn danh mục lớp {grade}</a>
      <a className={sourceLink} href={publisherNotice} target="_blank" rel="noreferrer">Thông tin SGK năm học 2026–2027</a>
    </div>
    {(grade===4||grade===5)&&<p className="text-xs text-slate-700">
      Khi tra cứu Lịch sử và Địa lí lớp {grade}, đối chiếu bản chỉnh sửa trong thông báo của nhà xuất bản.
    </p>}
    <label className="block text-sm font-semibold text-slate-800">Tìm sách trong khối
      <input type="search" className="mt-1 min-h-11 w-full rounded-lg border bg-white px-3"
        value={query} onChange={event=>setQuery(event.target.value)} placeholder="Ví dụ: Tiếng Việt, tập hai" />
    </label>
    {visible.length>0?<ul className="grid gap-2 sm:grid-cols-2" aria-label={'Danh mục SGK lớp '+grade}>
      {visible.map(book=><li key={book.slug}>
        <a className={sourceLink+' w-full'} href={bookLibrary+'/'+book.slug} target="_blank" rel="noreferrer">{book.title}</a>
      </li>)}
    </ul>:<p role="status" className="text-sm text-slate-600">Chưa tìm thấy tên sách phù hợp trong khối này.</p>}
  </section>;
}
