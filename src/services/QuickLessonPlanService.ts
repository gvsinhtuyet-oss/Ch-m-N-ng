import type { GddpRecord } from './GddpService';
import type { ExplorationHotspot, Station } from '../types';

export interface QuickResource { station: Station; hotspot: ExplorationHotspot; reason: string }
export interface QuickIntegration {
  competency: string;
  quality: string;
  teacher: string;
  student: string;
  assessment: string;
  materials: string;
  source: string;
}
export interface QuickPlan {
  resourceId: string;
  integration: QuickIntegration;
  subjectOutcomes: string;
  subjectTeacher: string;
  subjectStudent: string;
  subjectMaterials?: string;
  school: string;
  teacher: string;
  className: string;
  book: string;
  date: string;
  minutes: number;
  placement: 'start' | 'end';
  adjustments: string;
}
export const integrationFields = {
  competency: 'Năng lực',
  quality: 'Phẩm chất',
  teacher: 'Hoạt động của giáo viên',
  student: 'Hoạt động của học sinh',
  assessment: 'Dự kiến trả lời và đánh giá',
  materials: 'Đồ dùng, học liệu',
  source: 'Nguồn học liệu',
} satisfies Record<keyof QuickIntegration, string>;

export function makeQuickIntegration(record: GddpRecord, resource?: QuickResource): QuickIntegration {
  const hotspot = resource?.hotspot;
  if (!hotspot) return {
    competency: '', quality: '', teacher: record.teachingSuggestion ?? '', student: '', assessment: '', materials: '', source: '',
  };

  const name = hotspot.titleVi.replace(/^\d+[.)]\s*/, '');
  const contentQuestion = hotspot.interaction?.questionVi?.trim() || 'Em biết thêm điều gì qua tư liệu vừa xem?';
  const expected = hotspot.interaction?.options?.filter(option => option.isCorrect).map(option => option.textVi).join(', ')
    || hotspot.keyFactVi?.trim() || '';
  const source = `CHẠM ĐÀ NẴNG · Khối ${record.grade} · ${resource.station.titleVi} · ${name}.`;
  if (record.grade === 2 && /bóp nát quả cam/i.test(record.lesson) && hotspot.id === 'g2s3-thoai') {
    return {
      competency: 'Năng lực ngôn ngữ: Qua quan sát hình ảnh và nghe giới thiệu, nhận biết Nguyễn Văn Thoại còn được gọi là Thoại Ngọc Hầu. Nói một câu rõ ý về một việc ông đã làm cho quê hương An Hải.\nNăng lực giao tiếp và hợp tác: Lắng nghe bạn và chia sẻ một điều mình biết thêm khi trao đổi theo cặp.',
      quality: 'Yêu nước: Nói một lời thể hiện lòng biết ơn người có công với quê hương.',
      teacher: '1 phút – Kết nối. “Ở Đà Nẵng, chúng mình cũng có những người có công với quê hương. Cô cùng các em tìm hiểu về Nguyễn Văn Thoại nhé.”\n2 phút – Chiếu ảnh, giới thiệu ngắn rồi hỏi: “Ông còn được gọi là gì? Em biết thêm việc gì ông đã làm cho quê hương An Hải?”\n2 phút – Mời 1–2 em chia sẻ. Gợi câu “Em biết thêm rằng ông Nguyễn Văn Thoại…”. Mời lớp nói một lời thể hiện lòng biết ơn.',
      student: '1 phút – Nghe lời dẫn và quan sát ảnh.\n2 phút – Xem tư liệu, trao đổi theo cặp về tên gọi và một việc làm của ông.\n2 phút – Nói một câu rõ ý và bày tỏ lòng biết ơn.',
      assessment: 'Dự kiến: Thoại Ngọc Hầu. Ông đã hỗ trợ lập chợ hoặc xây dựng đình, chùa cho làng An Hải. Ghi nhận em nêu đúng một việc theo tư liệu và biết lắng nghe bạn.\nLiên hệ GDĐP sau lời dẫn từ bài đọc. Giới thiệu Nguyễn Văn Thoại bằng tư liệu địa phương riêng.',
      materials: 'Một ảnh hoặc đoạn thuyết minh về Nguyễn Văn Thoại. Có thể chuẩn bị ảnh in khi dạy thiếu mạng.',
      source,
    };
  }
  return {
    competency: 'Năng lực ngôn ngữ: Nói một câu rõ ý về một chi tiết trong tư liệu vừa xem.\nNăng lực giao tiếp và hợp tác: Lắng nghe và chia sẻ với bạn khi trao đổi theo cặp.',
    quality: 'Yêu nước: Bày tỏ sự trân trọng đối với một nét đẹp của quê hương được giới thiệu trong tư liệu.',
    teacher: `1 phút – Giới thiệu điểm “${name}”.\n2 phút – Cho học sinh xem hình hoặc nghe tư liệu, rồi trao đổi theo cặp. Hỏi: “${contentQuestion}”\n2 phút – Mời học sinh chia sẻ và nói điều em trân trọng qua tư liệu. Gợi câu mở đầu “Em biết thêm rằng…”.`,
    student: 'Quan sát hoặc nghe tư liệu. Trao đổi theo cặp, nói một chi tiết đã khám phá và chia sẻ điều em trân trọng.',
    assessment: expected ? `Dự kiến: ${expected}\nGhi nhận học sinh nêu ý đúng theo tư liệu, nói rõ ràng và lắng nghe bạn.` : '',
    materials: `Ảnh hoặc lời thuyết minh tại điểm “${name}”.`,
    source,
  };
}

export function missingQuickPlan(plan: QuickPlan, full: boolean) {
  const required: [string, string][] = [
    [plan.integration.competency, 'năng lực GDĐP'], [plan.integration.quality, 'phẩm chất GDĐP'],
    [plan.integration.teacher, 'hoạt động của giáo viên'], [plan.integration.student, 'hoạt động của học sinh'],
    [plan.integration.assessment, 'gợi ý đánh giá'], [plan.integration.source, 'nguồn học liệu'],
  ];
  if (full) required.push(
    [plan.subjectOutcomes, 'yêu cầu cần đạt của môn học'],
    [plan.subjectTeacher, 'hoạt động môn học của giáo viên'],
    [plan.subjectStudent, 'hoạt động môn học của học sinh'],
  );
  return required.filter(([text]) => !text.trim()).map(([, label]) => label);
}

export async function quickLessonPlanDocx(record: GddpRecord, plan: QuickPlan, full: boolean) {
  if (missingQuickPlan(plan, full).length) throw new Error('Bản soạn còn nội dung cần bổ sung.');
  const {Document, Packer, Paragraph, Table, TableRow, TableCell, TextRun, WidthType, AlignmentType, TableLayoutType} = await import('docx');
  const lines = (text: string) => text.split('\n').filter(line => line.trim()).map(line => new Paragraph({text: line, spacing: {after: full ? 65 : 45}}));
  const bold = (text: string) => new Paragraph({children: [new TextRun({text, bold: true})], keepNext: true, spacing: {before: full ? 90 : 55, after: full ? 65 : 40}});
  const columnWidth = {size: 4535, type: WidthType.DXA};
  const table = (teacher: string, student: string) => new Table({
    width: {size: 9070, type: WidthType.DXA}, layout: TableLayoutType.FIXED, columnWidths: [4535, 4535],
    rows: [
      new TableRow({tableHeader: true, children: ['Hoạt động của giáo viên', 'Hoạt động của học sinh'].map(text => new TableCell({width: columnWidth, children: [bold(text)]}))}),
      new TableRow({children: [teacher, student].map(text => new TableCell({width: columnWidth, children: lines(text)}))}),
    ],
  });
  const integration = plan.integration;
  const teaching = [
    bold('Hoạt động GDĐP · 5 phút'), ...lines(!full && record.activity ? 'Vị trí dự kiến: ' + record.activity.replace(/\s*\n\s*/g, ' / ') : ''),
    table(integration.teacher, integration.student),
    bold('Dự kiến trả lời và đánh giá'), ...lines(integration.assessment),
  ];
  const subject = [bold(`Hoạt động môn học · ${plan.minutes - 5} phút`), table(plan.subjectTeacher, plan.subjectStudent)];
  return Packer.toBlob(new Document({
    styles: {default: {document: {run: {font: 'Times New Roman', size: full ? 26 : 24}, paragraph: {spacing: {line: full ? 265 : 245}}}}},
    sections: [{properties: {page: {size: {width: 11906, height: 16838}, margin: {top: 1134, bottom: 1134, left: 1701, right: 1134}}},
      children: [
        new Paragraph({alignment: AlignmentType.CENTER, children: [new TextRun({text: full ? 'KẾ HOẠCH BÀI DẠY' : 'HOẠT ĐỘNG TÍCH HỢP GIÁO DỤC ĐỊA PHƯƠNG', bold: true, size: 28})], spacing: {after: 140}}),
        bold(record.lesson),
        ...lines([`Môn ${record.subject} · Khối ${record.grade}`, plan.className && `Lớp ${plan.className}`, record.week && `Tuần dự kiến ${record.week}`].filter(Boolean).join(' · ')),
        ...lines([plan.school, plan.teacher && `GV ${plan.teacher}`, plan.book, plan.date].filter(Boolean).join(' · ')),
        ...(full ? lines(`Tổng thời lượng tiết dạy: ${plan.minutes} phút (đã tính 5 phút tích hợp)`) : []),
        bold('I. Yêu cầu cần đạt'),
        ...(full ? [...lines(plan.subjectOutcomes), bold('Phần tích hợp GDĐP')] : []),
        bold('Năng lực'), ...lines(integration.competency),
        bold('Phẩm chất'), ...lines(integration.quality),
        bold('II. Đồ dùng dạy học'), ...lines([full ? plan.subjectMaterials : '', integration.materials].filter(Boolean).join('\n')),
        bold('III. Hoạt động dạy học'),
        ...(!full ? teaching : plan.placement === 'start' ? [...teaching, ...subject] : [...subject, ...teaching]),
        ...(full ? [bold('IV. Điều chỉnh sau bài dạy'), ...lines(plan.adjustments || '........................................................................................')] : []),
        bold('Nguồn học liệu'), ...lines(integration.source),
      ]}],
  }));
}
