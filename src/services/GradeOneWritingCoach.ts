interface WritingLesson {
  examples: string;
  nextQuestion: string;
  topics: string[];
}

const LESSONS: Record<string, WritingLesson> = {
  'g1-station-1': { topics: ['hàng cây', 'cây cầu', 'cổng trường', 'ngôi trường', 'đường đến trường'], examples: 'ngôi trường, hàng cây hoặc một cảnh trên đường đi học', nextQuestion: 'Em nhớ chỗ đó có hình ảnh hoặc màu sắc gì?' },
  'g1-station-2': { topics: ['kéo co', 'bịt mắt bắt dê', 'nhảy bao bố', 'lượt chơi'], examples: 'trò kéo co, bịt mắt bắt dê hoặc nhảy bao bố', nextQuestion: 'Trong trò đó, em nhớ các bạn làm gì?' },
  'g1-station-3': { topics: ['Suối Tiên', 'thác nước', 'rừng cây', 'hồ nước', 'ghềnh đá'], examples: 'rừng cây, dòng suối hoặc thác nước', nextQuestion: 'Em thấy hoặc nghe thấy điều gì khiến em nhớ cảnh đó?' },
  'g1-station-4': { topics: ['hào thành', 'hào', 'tường thành', 'cửa thành', 'súng thần công', 'Nguyễn Tri Phương'], examples: 'cửa thành, tường thành, hào hoặc một hiện vật', nextQuestion: 'Em nhớ chi tiết đó nằm ở đâu hoặc dùng để làm gì?' },
  'g1-station-5': { topics: ['mì Quảng', 'cao lầu', 'bánh tráng', 'sợi mì', 'bánh đập'], examples: 'mì Quảng, cao lầu hoặc một món khác trong bài', nextQuestion: 'Em nhớ món đó có nguyên liệu hoặc đặc điểm gì?' },
};

export type WritingStep = 'choose' | 'detail' | 'draft' | 'review';

export function startGradeOneWriting(stationId: string) {
  const lesson = LESSONS[stationId];
  if (!lesson) return null;
  return `Mình sẽ cùng em kể rồi viết 1–2 câu bằng lời của em. Em nhớ nhất điều gì ở trạm này? Em có thể chọn ${lesson.examples}.`;
}

function normalize(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/[^a-z0-9 ]/g, ' ').replace(/ +/g, ' ').trim();
}

function mentionedTopic(lesson: WritingLesson, text: string) {
  const normalized = ` ${normalize(text)} `;
  return lesson.topics.find(topic => normalized.includes(` ${normalize(topic)} `));
}

function reviewWriting(lesson: WritingLesson, text: string, previousDraft?: string): string {
  const sentences = text.split(/[.!?…]+/).map(sentence => sentence.trim()).filter(Boolean);
  const lowercase = text.match(/(?:^|[.!?…]\s+)["“‘(]*(\p{Ll}[\p{L}\p{M}]*)/u)?.[1];
  const hasEndMark = /[.!?…]["”’)]*$/.test(text);
  const lastLetter = text.match(/\p{L}+(?=[^\p{L}]*$)/u)?.[0];
  if (text.split(/\s+/).length < 3) {
    return 'Em đã chọn được một ý. Hãy viết ý đó thành một câu. Em có thể bắt đầu bằng “Em nhớ nhất là…”';
  }

  if (previousDraft === text) return 'Mình thấy em gửi lại cùng bài. Em đọc chậm một lần rồi thử sửa chỗ mình vừa gợi ý nhé.';
  const firstSuggestion = sentences.length > 2
    ? 'Em thử chọn một hoặc hai câu kể rõ nhất về điều em nhớ nhé.'
    : lowercase
      ? `Em hãy viết hoa chữ “${lowercase[0]}” thành “${lowercase[0].toUpperCase()}” ở đầu câu bắt đầu bằng “${lowercase}”.`
      : !hasEndMark
        ? `Nếu em đã kể xong ý, thử đặt một dấu chấm sau “${lastLetter ?? 'chữ cuối'}”.`
        : null;
  const fixedCapital = previousDraft?.match(/(?:^|[.!?…]\s+)["“‘(]*\p{Ll}/u) && !lowercase;
  const fixedEnd = previousDraft && !/[.!?…]["”’)]*$/.test(previousDraft) && hasEndMark;
  const topic = mentionedTopic(lesson, text);
  const praise = fixedCapital
    ? 'Em đã sửa được chữ hoa ở đầu bài rồi!'
    : fixedEnd
      ? 'Em đã thêm dấu kết thúc câu rồi!'
      : topic
        ? `Em đã đưa chi tiết “${topic}” vào bài rồi!`
        : sentences.length === 2 && !firstSuggestion
        ? 'Em đã viết được hai câu và đặt dấu ở cuối bài.'
        : 'Em đã tự viết được điều mình muốn kể.';
  return `${praise} ${firstSuggestion ?? 'Em đọc lại xem người chưa xem bài có hiểu em đang kể về điều gì không. Em có thể thêm một chi tiết em nhìn thấy hoặc nghe được.'}`;
}

export function coachGradeOneWriting(stationId: string, step: WritingStep, text: string, previousDraft?: string): { step: WritingStep; reply: string } {
  const lesson = LESSONS[stationId];
  const hesitant = /^(?:em )?(?:không biết|chưa biết|khó quá|không nhớ|không ạ|chưa ạ)[.! ]*$/i.test(text);
  if (hesitant && step === 'choose') {
    return { step, reply: `Mình gợi ý em chọn một trong những điều sau nhé: ${lesson.examples}. Em muốn kể điều nào?` };
  }
  if (step === 'choose') {
    const topic = mentionedTopic(lesson, text);
    return { step: 'detail', reply: topic
      ? `Em đã chọn “${topic}”. ${lesson.nextQuestion}`
      : `Em đã chọn được điều muốn kể. ${lesson.nextQuestion}` };
  }
  if (step === 'detail') {
    return { step: 'draft', reply: hesitant
      ? 'Em có thể xem lại hình hoặc đoạn nghe. Khi sẵn sàng, thử viết “Em nhớ nhất là…”. Nếu nhớ thêm một chi tiết, em viết tiếp câu thứ hai nhé!'
      : 'Bây giờ em thử viết 1–2 câu. Câu đầu nói điều em nhớ. Câu sau có thể kể thêm chi tiết em vừa nghĩ ra.' };
  }
  if (hesitant) {
    return { step, reply: 'Em thử viết một câu trước nhé. Có thể bắt đầu bằng “Em nhớ nhất là…” hoặc “Em thấy…”.' };
  }
  return { step: 'review', reply: reviewWriting(lesson, text, previousDraft) };
}
