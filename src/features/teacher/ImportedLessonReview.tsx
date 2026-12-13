import { useState } from 'react';
import type { GddpRecord } from '../../services/GddpService';
import type { Station } from '../../types';
import { reviewImportedLesson, reviewImportedResources } from './ImportedTextbookReview';

type ResourceLink = NonNullable<GddpRecord['resourceLinks']>[number];

export function ImportedLessonReview({ record, stations, selected, onSelect }: {
  record: GddpRecord;
  stations: Station[];
  selected?: ResourceLink;
  onSelect: (link?: ResourceLink) => void;
}) {
  const [chosenLesson, setChosenLesson] = useState('');
  const [theme, setTheme] = useState('');
  const review = reviewImportedLesson(record);
  const lesson = review.status === 'matched' ? review.lessons[0] : review.lessons.find(item => item.id === chosenLesson);
  const suggestions = reviewImportedResources(record, stations, lesson);
  const themes = [...new Set(suggestions.map(item => item.theme))];
  const visible = theme ? suggestions.filter(item => item.theme === theme) : suggestions;
  const status = review.status === 'matched' ? 'Đối chiếu được bài SGK'
    : review.status === 'choose' ? 'Cần chọn bài SGK' : 'Chưa có bài trong danh mục đối chiếu';

  return <details className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
    <summary className="cursor-pointer font-semibold text-slate-800">
      {status} · {selected ? 'Đã chọn học liệu' : suggestions.length ? suggestions.length + ' gợi ý học liệu' : 'Chưa có học liệu phù hợp'}
    </summary>
    <div className="mt-2 space-y-2">
      {review.status === 'choose' && <label className="block text-xs font-semibold text-slate-800">
        Chọn bài SGK muốn đối chiếu
        <select value={chosenLesson} className="mt-1 min-h-10 w-full rounded-lg border bg-white px-2"
          onChange={event => { setChosenLesson(event.target.value); setTheme(''); onSelect(); }}>
          <option value="">Chọn bài sau khi kiểm tra tệp</option>
          {review.lessons.map(item => <option key={item.id} value={item.id}>{item.lesson}</option>)}
        </select>
      </label>}
      {lesson && <p className="text-xs">
        <a className="font-semibold text-sky-800 underline" href={lesson.source} target="_blank" rel="noreferrer">
          {lesson.lesson} · Mở SGK
        </a>
      </p>}
      {themes.length>1&&<label className="block text-xs font-semibold">
        Muốn tích hợp theo hướng nào?
        <select value={theme} className="mt-1 min-h-10 w-full rounded-lg border bg-white px-2"
          onChange={event=>{setTheme(event.target.value);onSelect();}}>
          <option value="">Xem mọi hướng phù hợp</option>
          {themes.map(item=><option key={item}>{item}</option>)}
        </select>
      </label>}
      {visible.map(item => {
        const checked = selected?.stationId===item.station.id && selected.hotspotId===item.hotspot.id;
        return <label key={item.key} className="flex items-start gap-2 rounded-lg border bg-white p-2">
          <input type="checkbox" checked={checked} className="mt-1 h-4 w-4 shrink-0"
            onChange={event=>onSelect(event.target.checked ? {stationId:item.station.id,hotspotId:item.hotspot.id} : undefined)} />
          <span className="min-w-0 break-words">
            <strong>{item.hotspot.titleVi}</strong>
            <span className="block text-xs text-slate-600">{item.reason}</span>
            {item.task && <span className="block text-xs text-slate-600">{item.task}</span>}
          </span>
        </label>;
      })}
      {!visible.length&&<p className="text-xs text-amber-900">
        {review.status==='choose'&&!lesson?'Chọn bài SGK để xem gợi ý.':
          'Chưa tìm được điểm đủ khớp. Thầy cô vẫn có thể nhập bài và tự chọn học liệu trong Dạy bài này → Soạn nâng cao.'}
      </p>}
      {!!visible.length&&<p className="text-xs text-slate-600">Tích chọn một điểm muốn gắn khi dùng bảng đã xem.</p>}
    </div>
  </details>;
}
