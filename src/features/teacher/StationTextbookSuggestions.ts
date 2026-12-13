import extraStationTextbookSuggestions from './extraStationTextbookSuggestions.json';
import type { Station } from '../../types';
import type { GddpRecord } from '../../services/GddpService';
import { makeQuickIntegration, type QuickResource } from '../../services/QuickLessonPlanService';
import { normalizeSearch } from './TeacherIntegrationPlanner';

const vietnamese = 'https://sachdientu.nxbgd.vn/thu-vien-so/doc-sach/shs-tieng-viet-2-tap-2.4505230156';
const science = 'https://sachdientu.nxbgd.vn/thu-vien-so/doc-sach/shs-tu-nhien-va-xa-hoi.4502758495';

export interface Suggestion {
  grade: number;
  stationId: string;
  hotspotId: string;
  subject: string;
  lesson: string;
  source: string;
  placement: 'Khởi động' | 'Vận dụng';
  reason: string;
  task: string;
  outcome: string;
}

export const stationTextbookSuggestions: ReadonlyArray<Suggestion> = [
  {
    grade: 2, stationId: 'g2-station-1', hotspotId: 'g2s1-lang-chieu',
    subject: 'Tự nhiên và Xã hội', lesson: 'Bài 2: Nghề nghiệp của người lớn trong gia đình', source: science,
    placement: 'Vận dụng', reason: 'Nghề dệt chiếu là ví dụ gần gũi để học sinh nói về công việc và ích lợi của một nghề.',
    task: 'Quan sát ảnh làng nghề. Trao đổi theo cặp rồi nói người thợ làm công việc gì và sản phẩm dùng để làm gì.',
    outcome: 'Nêu được nghề dệt chiếu và một công dụng của chiếc chiếu.',
  },
  {
    grade: 2, stationId: 'g2-station-1', hotspotId: 'g2s1-gian-det',
    subject: 'Tự nhiên và Xã hội', lesson: 'Bài 2: Nghề nghiệp của người lớn trong gia đình', source: science,
    placement: 'Vận dụng', reason: 'Hình ảnh giàn dệt giúp học sinh nhận ra công cụ của người lao động và liên hệ với sản phẩm.',
    task: 'Chỉ vào giàn dệt trên ảnh rồi nói một câu theo mẫu “Người thợ dùng … để …”.',
    outcome: 'Nói được giàn dệt được dùng để dệt chiếu.',
  },
  {
    grade: 2, stationId: 'g2-station-2', hotspotId: 'g2s2-cu-lao',
    subject: 'Tiếng Việt', lesson: 'Bài 5: Giọt nước và biển lớn', source: vietnamese,
    placement: 'Vận dụng', reason: 'Tư liệu về vùng biển quanh đảo tạo ngữ cảnh để học sinh tập nói một câu miêu tả.',
    task: 'Quan sát ảnh Cù Lao Chàm. Chọn một chi tiết về biển hoặc đảo rồi nói một câu cho bạn nghe.',
    outcome: 'Nói được một câu rõ ý về chi tiết thực sự quan sát thấy trong ảnh.',
  },
  {
    grade: 2, stationId: 'g2-station-2', hotspotId: 'g2s2-bao-ve',
    subject: 'Tiếng Việt', lesson: 'Bài 15: Những con sao biển', source: vietnamese,
    placement: 'Vận dụng', reason: 'Hành động quan tâm đến sinh vật biển trong bài đọc có thể mở rộng sang việc giữ gìn môi trường biển.',
    task: 'Xem điểm khám phá. Nói với bạn một việc em có thể làm khi đi biển và giải thích vì sao việc đó có ích.',
    outcome: 'Nêu được một việc phù hợp, chẳng hạn bỏ rác đúng nơi, và giải thích được lợi ích.',
  },
  {
    grade: 2, stationId: 'g2-station-2', hotspotId: 'g2s2-son-tra',
    subject: 'Tiếng Việt', lesson: 'Bài 26: Trên các miền đất nước', source: vietnamese,
    placement: 'Vận dụng', reason: 'Sơn Trà là ví dụ địa phương để học sinh luyện giới thiệu một cảnh đẹp của đất nước.',
    task: 'Xem ảnh Sơn Trà. Nói tên địa điểm và một chi tiết em nhìn thấy trong ảnh.',
    outcome: 'Nói được tên Sơn Trà và nêu đúng một chi tiết theo ảnh.',
  },
  {
    grade: 2, stationId: 'g2-station-3', hotspotId: 'g2s3-thoai',
    subject: 'Tiếng Việt', lesson: 'Bài 23: Bóp nát quả cam', source: vietnamese,
    placement: 'Vận dụng', reason: 'Sau bài đọc, học sinh có thể liên hệ với một nhân vật có công được giới thiệu trong học liệu địa phương.',
    task: 'Quan sát ảnh, nghe giới thiệu và nói một câu về việc Nguyễn Văn Thoại đã làm cho quê hương theo tư liệu.',
    outcome: 'Nêu đúng một việc làm của Nguyễn Văn Thoại theo tư liệu đã xem.',
  },
  {
    grade: 2, stationId: 'g2-station-3', hotspotId: 'g2s3-nha-tho',
    subject: 'Tiếng Việt', lesson: 'Bài 25: Đất nước chúng mình', source: vietnamese,
    placement: 'Vận dụng', reason: 'Một di tích ở địa phương là ngữ liệu để học sinh luyện giới thiệu một nét đẹp của đất nước.',
    task: 'Nhìn ảnh di tích, nói tên địa điểm và nêu một chi tiết em muốn giới thiệu với bạn.',
    outcome: 'Gọi đúng tên địa điểm theo tư liệu và nêu được một chi tiết phù hợp.',
  },
  {
    grade: 2, stationId: 'g2-station-4', hotspotId: 'hoi-an-pho-co',
    subject: 'Tiếng Việt', lesson: 'Bài 25: Đất nước chúng mình', source: vietnamese,
    placement: 'Vận dụng', reason: 'Ảnh phố cổ Hội An giúp học sinh luyện giới thiệu một địa điểm qua chi tiết quan sát được.',
    task: 'Quan sát ảnh phố cổ. Tập giới thiệu bằng hai câu, một câu nói tên nơi đó và một câu nêu chi tiết em chú ý.',
    outcome: 'Giới thiệu được Hội An và một chi tiết rõ ràng trong tư liệu.',
  },
  {
    grade: 2, stationId: 'g2-station-5', hotspotId: 'g2s5-phan-hoi',
    subject: 'Tiếng Việt', lesson: 'Bài 4: Tết đến rồi', source: vietnamese,
    placement: 'Vận dụng', reason: 'Sau khi học về ngày Tết, học sinh mở rộng vốn từ khi kể về một hoạt động cộng đồng trong lễ hội địa phương.',
    task: 'Xem ảnh phần hội, gọi tên một hoạt động và nói một câu về điều mọi người đang làm.',
    outcome: 'Kể được một hoạt động trong ảnh bằng một câu rõ ý.',
  },
  ...extraStationTextbookSuggestions.map(item=>({...item,placement:'Vận dụng' as const})),
];

export const words = (value: string) => normalizeSearch(value).replace(/[^a-z0-9]+/g, ' ').trim();
export const subjectKey = (value: string) => {
  const key = words(value);
  if (/^(tn\s*xh|tn va xh|tu nhien (va )?xa hoi)$/.test(key)) return 'tu nhien va xa hoi';
  if (/^(ls ?dl|lich su (va )?dia (li|ly))$/.test(key)) return 'lich su va dia li';
  if (/^(hdtn|hoat dong trai nghiem)$/.test(key)) return 'hoat dong trai nghiem';
  if (key==='kh') return 'khoa hoc';
  return key === 'tv' ? 'tieng viet' : key;
};
export const lessonTitle = (value: string) => words(value)
  .replace(/^(?:(?:bai|tuan)\s+)?\d+(?:\s+|$)/, '').replace(/^doc\s+/, '').replace(/\s+tiet\s+\d+$/, '').trim();
export const lessonNumber = (value: string) => Number(words(value).match(/^(?:(?:bai|tuan)\s+)?(\d+)(?:\s|$)/)?.[1] || 0);

export function matchingStationLessonRows(suggestion: Suggestion, records: GddpRecord[]) {
  return records.filter(row => row.grade === suggestion.grade && subjectKey(row.subject) === subjectKey(suggestion.subject)
    && lessonTitle(row.lesson) === lessonTitle(suggestion.lesson)
    && (!lessonNumber(row.lesson) || lessonNumber(row.lesson) === lessonNumber(suggestion.lesson)));
}

export function suggestionsForStation(station: Station, hotspotId: string, records: GddpRecord[]) {
  return stationTextbookSuggestions.flatMap(suggestion => {
    if (suggestion.grade !== station.grade || suggestion.stationId !== station.id || (hotspotId && suggestion.hotspotId !== hotspotId)) return [];
    const hotspot = station.hotspots.find(point => point.id === suggestion.hotspotId);
    if (!hotspot?.image?.trim() || !hotspot.narrationVi?.trim()) return [];
    return [{ suggestion, resource: { station, hotspot, reason: 'Gợi ý theo học liệu' },
      matches: matchingStationLessonRows(suggestion, records) }];
  }).sort((a,b) => Number(b.matches.length > 0) - Number(a.matches.length > 0)).slice(0,3);
}

export function makeStationLessonDraft(suggestion: Suggestion, station: Station, id: string): GddpRecord {
  return {
    id, grade: station.grade, subject: suggestion.subject, lesson: suggestion.lesson, week: '',
    integrationType: 'Liên hệ', activity: suggestion.placement, content: station.titleVi,
    teachingSuggestion: suggestion.task + '\nSản phẩm quan sát: ' + suggestion.outcome,
    resourceLinks: [{ stationId: station.id, hotspotId: suggestion.hotspotId }],
  };
}

export function prepareStationIntegration(record: GddpRecord, resource?: QuickResource) {
  const base = makeQuickIntegration(record, resource);
  const suggestion = stationTextbookSuggestions.find(item => item.stationId === resource?.station.id
    && item.hotspotId === resource.hotspot.id && matchingStationLessonRows(item, [record]).length === 1);
  if (!suggestion) return base;
  const competencies: Record<string,string> = {
    'Tiếng Việt':'Năng lực ngôn ngữ',
    'Tự nhiên và Xã hội':'Năng lực tìm hiểu môi trường tự nhiên và xã hội',
    'Lịch sử và Địa lí':'Năng lực lịch sử và địa lí',
    'Khoa học':'Năng lực khoa học tự nhiên',
    'Hoạt động trải nghiệm':'Năng lực thích ứng với cuộc sống',
  };
  return {
    ...base,
    competency: competencies[suggestion.subject] + '. ' + suggestion.outcome,
    teacher: 'Giới thiệu tư liệu ở điểm khám phá và giao nhiệm vụ. Mời học sinh chia sẻ, sau đó nhận xét câu trả lời theo tư liệu.',
    student: suggestion.task,
    assessment: suggestion.outcome,
    source: base.source + '\nSGK đối chiếu: ' + suggestion.source,
  };
}
