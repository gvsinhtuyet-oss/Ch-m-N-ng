import React, {useEffect, useId, useRef, useState} from 'react';
import {Download, FileText, X} from 'lucide-react';
import {useApp} from '../../contexts/AppContext';
import type {GddpRecord} from '../../services/GddpService';
import {integrationFields, makeQuickIntegration, missingQuickPlan, quickLessonPlanDocx, type QuickIntegration, type QuickPlan, type QuickResource} from '../../services/QuickLessonPlanService';

const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50';
const secondary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50';
const inputStyle = 'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base font-normal text-slate-900';
const profileFields = {school:'Trường', teacher:'Giáo viên', className:'Lớp dạy', book:'Bộ sách'} as const;

function localValues(key: string): Record<string, unknown> {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}

interface Props { record: GddpRecord; resources: QuickResource[]; year?: string; school?: string; book?: string; prepareIntegration?: (record: GddpRecord, resource?: QuickResource) => QuickIntegration }

export function QuickLessonPlanButton(props: Props) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className={secondary} onClick={() => setOpen(true)}><FileText size={16} aria-hidden="true" />Soạn &amp; tải Word</button>
    {open && <QuickLessonPlanDialog {...props} close={() => setOpen(false)} />}
  </>;
}

function QuickLessonPlanDialog({record, resources, year, school, book, prepareIntegration=makeQuickIntegration, close}: Props & {close: () => void}) {
  const {currentUser} = useApp();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const uid = currentUser?.id || 'teacher-local';
  const profileKey = 'cham-quick-plan-profile:' + uid;
  const draftKey = 'cham-quick-plan-v1:' + JSON.stringify([uid, (year || '2026-2027').replace(/[–—]/g, '-'), record.grade, record.subject, record.lesson || record.id]);
  const [plan, setPlan] = useState<QuickPlan>(() => {
    const saved = localValues(draftKey);
    const profile = localValues(profileKey);
    const preferred = resources.find(item => item.hotspot.id === 'g2s3-thoai' && /bóp nát quả cam/i.test(record.lesson))
      || resources.find(item => !item.reason.includes('cần duyệt'));
    const savedResource = typeof saved.resourceId === 'string' ? saved.resourceId : preferred?.hotspot.id ?? '';
    const resource = resources.find(item => item.hotspot.id === savedResource);
    const defaults: QuickPlan = {
      resourceId: savedResource, integration: prepareIntegration(record, resource),
      subjectOutcomes: '', subjectTeacher: '', subjectStudent: '', subjectMaterials: '', school: school ?? '', teacher: currentUser?.name ?? '',
      className: '', book: book ?? '', date: '', minutes: 35, adjustments: '',
      placement: /^\s*(khởi động|mở đầu)/i.test(record.activity) ? 'start' : 'end',
    };
    for (const field of Object.keys(profileFields) as (keyof typeof profileFields)[]) {
      if (typeof profile[field] === 'string') defaults[field] = profile[field];
    }
    for (const field of ['subjectOutcomes', 'subjectTeacher', 'subjectStudent', 'subjectMaterials', 'date', 'adjustments'] as const) {
      if (typeof saved[field] === 'string') defaults[field] = saved[field];
    }
    if (typeof saved.minutes === 'number' && Number.isInteger(saved.minutes) && saved.minutes >= 6 && saved.minutes <= 120) defaults.minutes = saved.minutes;
    if (saved.placement === 'start' || saved.placement === 'end') defaults.placement = saved.placement;
    if (saved.resourceId === defaults.resourceId && saved.integration && typeof saved.integration === 'object') {
      const fields = saved.integration as Record<string, unknown>;
      for (const field of Object.keys(integrationFields) as (keyof typeof integrationFields)[]) {
        if (typeof fields[field] === 'string') defaults.integration[field] = fields[field];
      }
    }
    return defaults;
  });
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [full, setFull] = useState(false);
  const [preview, setPreview] = useState(true);

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    try {
      const {school, teacher, className, book, ...draft} = plan;
      localStorage.setItem(profileKey, JSON.stringify({school, teacher, className, book}));
      localStorage.setItem(draftKey, JSON.stringify(draft));
    } catch { setNotice('Thiết bị chưa lưu được bản nháp. Thầy cô có thể tải Word để giữ nội dung.'); }
  }, [plan, draftKey, profileKey]);

  function changeResource(resourceId: string) {
    const previous = prepareIntegration(record, resources.find(item => item.hotspot.id === plan.resourceId));
    if (JSON.stringify(previous) !== JSON.stringify(plan.integration)
      && !window.confirm('Đổi học liệu sẽ thay phần GDĐP đã chỉnh. Tiếp tục đổi điểm khám phá?')) return;
    const resource = resources.find(item => item.hotspot.id === resourceId);
    setPlan(current => ({...current, resourceId, integration: prepareIntegration(record, resource)}));
    setNotice('');
  }

  const missing = missingQuickPlan(plan, full);
  const field = (key: keyof QuickPlan, title: string, rows?: number) => <label className="block text-sm font-semibold text-slate-800">
    {title}
    {rows ? <textarea rows={rows} maxLength={10000} className={inputStyle} value={String(plan[key] ?? '')}
      onChange={event => setPlan({...plan, [key]: event.target.value})} />
      : <input className={inputStyle} maxLength={160} value={String(plan[key] ?? '')}
        onChange={event => setPlan({...plan, [key]: event.target.value})} />}
  </label>;

  async function download() {
    if (busy || missing.length) return;
    setBusy(true);
    setNotice('');
    try {
      const blob = await quickLessonPlanDocx(record, plan, full);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const slug = record.lesson.replace(/[^\p{L}\p{N}]+/gu, '_').slice(0, 80);
      link.href = url;
      link.download = `${full ? 'KHBD' : 'Hoat_dong_GDDP'}_Lop_${record.grade}_${slug}.docx`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      setNotice('Đã tạo file Word.');
    } catch { setNotice('Chưa tải được Word. Thầy cô thử lại nhé.'); }
    finally { setBusy(false); }
  }

  return <dialog ref={dialog} aria-labelledby={titleId} onClose={close}
    className="m-auto max-h-[92dvh] w-[min(96vw,54rem)] max-w-none overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/50">
    <div className="flex max-h-[92dvh] flex-col">
      <header className="flex shrink-0 items-start justify-between gap-2 border-b px-4 py-3 sm:px-6">
        <div><h3 id={titleId} className="font-bold">{record.lesson || 'Bài chưa đặt tên'}</h3>
          <p className="text-xs text-slate-600">{record.subject} · Khối {record.grade}{record.week ? ` · Tuần ${record.week} dự kiến` : ''}</p></div>
        <button type="button" aria-label="Đóng bản soạn" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg hover:bg-slate-100" onClick={() => dialog.current?.close()}><X size={19} /></button>
      </header>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-slate-50 p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2" aria-label="Loại bản Word">
          <button type="button" className={full ? secondary : primary} aria-pressed={!full} onClick={() => setFull(false)}>Hoạt động tích hợp</button>
          <button type="button" className={full ? primary : secondary} aria-pressed={full} onClick={() => {setFull(true); setPreview(false);}}>Kế hoạch bài dạy</button>
        </div>
        <label className="block text-sm font-semibold">Điểm khám phá · 5 phút
          <select value={plan.resourceId} className={inputStyle} onChange={event => changeResource(event.target.value)}>
            <option value="">Nhập hoạt động và nguồn thủ công</option>
            {plan.resourceId && !resources.some(item => item.hotspot.id === plan.resourceId) &&
              <option value={plan.resourceId}>Điểm đã lưu trong bản nháp</option>}
            {resources.map(({station, hotspot}) => <option key={hotspot.id} value={hotspot.id}>{station.titleVi} · {hotspot.titleVi}</option>)}
          </select>
        </label>
        {plan.resourceId && resources.find(item => item.hotspot.id === plan.resourceId)?.reason.includes('cần duyệt') &&
          <p className="text-xs text-amber-900">Thầy cô đối chiếu điểm đã chọn với bài đang dạy trước khi sử dụng.</p>}

        {full && <section className="space-y-3 rounded-xl border bg-white p-3">
          <h4 className="font-bold">Phần môn học</h4>
          {field('subjectOutcomes', 'Dán yêu cầu cần đạt của môn học', 3)}
          <details open className="space-y-2">
            <summary className="cursor-pointer text-sm font-semibold">Tiến trình tiết chính</summary>
            {field('subjectMaterials', 'Đồ dùng của môn học', 2)}
            <div className="grid gap-2 sm:grid-cols-2">{field('subjectTeacher','Hoạt động của giáo viên trong môn học', 4)}{field('subjectStudent','Hoạt động của học sinh trong môn học', 4)}</div>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="text-sm font-semibold">Tổng thời lượng (gồm 5 phút GDĐP)
                <input type="number" min={6} max={120} className={inputStyle} value={plan.minutes}
                  onChange={event => setPlan({...plan, minutes: Math.min(120, Math.max(6, Math.trunc(Number(event.target.value) || 35)))})} />
              </label>
              <label className="text-sm font-semibold">Đặt phần GDĐP
                <select className={inputStyle} value={plan.placement} onChange={event => setPlan({...plan, placement: event.target.value === 'start' ? 'start' : 'end'})}>
                  <option value="start">Trước hoạt động môn học</option><option value="end">Sau hoạt động môn học</option>
                </select>
              </label>
            </div>
          </details>
        </section>}
        <section className="space-y-3 rounded-xl border bg-white p-3">
          <div className="flex items-center justify-between gap-2"><h4 className="font-bold">Hoạt động GDĐP</h4>
            <button type="button" className={secondary} onClick={() => setPreview(value => !value)}>{preview ? 'Chỉnh nhanh' : 'Xem trước'}</button></div>
          {(Object.keys(integrationFields) as (keyof typeof integrationFields)[]).map((key, index) => {
            const label = integrationFields[key];
            const value = plan.integration[key];
            const body = preview ? <div><h5 className="text-sm font-semibold">{label}</h5><p className="whitespace-pre-wrap text-sm text-slate-700">{value || 'Chưa nhập'}</p></div>
              : <label className="block text-sm font-semibold">{label}<textarea rows={key === 'teacher' || key === 'student' ? 4 : 2}
                className={inputStyle} value={value} maxLength={6000}
                onChange={event => setPlan({...plan,integration:{...plan.integration,[key]:event.target.value}})} /></label>;
            return index < 5 ? <div key={key}>{body}</div>
              : <details key={key}><summary className="cursor-pointer text-sm font-semibold">{label}</summary>{body}</details>;
          })}
        </section>
        <details className="rounded-xl border bg-white p-3">
          <summary className="cursor-pointer font-semibold">Thông tin tiết dạy</summary>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {(Object.keys(profileFields) as (keyof typeof profileFields)[]).map(key => <React.Fragment key={key}>{field(key,profileFields[key])}</React.Fragment>)}
            {field('date','Ngày dạy')}{full && field('adjustments','Điều chỉnh sau bài dạy', 2)}
          </div>
        </details>
      </div>

      <footer className="shrink-0 space-y-2 border-t bg-white px-4 py-3">
        {missing.length > 0 && <p className="text-xs text-amber-900">Cần bổ sung {missing.join(', ')}.</p>}
        {notice && <p role="status" className="text-sm text-slate-700">{notice}</p>}
        <button type="button" onClick={() => void download()} className={primary} disabled={busy || missing.length > 0}>
          <Download size={16} aria-hidden="true" />{busy ? 'Đang tạo file…' : full ? 'Tải Word – Kế hoạch bài dạy' : 'Tải Word – Hoạt động tích hợp'}
        </button>
      </footer>
    </div>
  </dialog>;
}
