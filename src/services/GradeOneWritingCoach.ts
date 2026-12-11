interface Topic {
  name: string;
  question: string;
  choices?: [string, string];
  aliases?: string[];
  opening?: string;
}

function topic(name: string, question: string, choices?: [string, string], aliases?: string[], opening?: string): Topic {
  return { name, question, choices, aliases, opening };
}

const LESSONS: Record<string, Topic[]> = {
  'g1-station-1': [
    topic('ngôi trường', 'Khi nghĩ đến trường, em nhớ hình ảnh nào nhất?', ['cổng trường', 'sân trường'], ['trường', 'trường em']),
    topic('hàng cây', 'Em nhớ hàng cây có gì nổi bật?', ['lá xanh', 'bóng mát'], ['cây', 'cây xanh']),
    topic('cây cầu', 'Em nhớ cây cầu nhìn như thế nào?', undefined, ['cầu']),
    topic('cổng trường', 'Em nhớ nhìn thấy gì ở cổng trường?', undefined, ['cổng']),
    topic('đường đến trường', 'Trên đường đến trường, em nhớ cảnh nào?', ['hàng cây', 'cây cầu']),
  ],
  'g1-station-2': [
    topic('kéo co', 'Trong trò kéo co, các bạn cùng kéo vật gì?', ['sợi dây', 'chiếc khăn']),
    topic('bịt mắt bắt dê', 'Khi bịt mắt, bạn bắt dê dùng cách nào để tìm?', ['lắng nghe', 'nhìn hình'], ['bắt dê', 'bịt mắt']),
    topic('nhảy bao bố', 'Em nhớ các bạn mang gì khi nhảy?', ['chiếc bao', 'chiếc khăn'], ['bao bố']),
    topic('lượt chơi', 'Nếu một bạn chưa được chơi, em muốn làm gì?', undefined, ['đổi lượt', 'thay phiên']),
  ],
  'g1-station-3': [
    topic('dòng nước', 'Em thấy nước chảy từ đâu xuống?', ['trên thác', 'trên ngọn cây'], ['nước', 'suối', 'dòng suối']),
    topic('rừng cây', 'Em nhớ điều gì ở rừng cây?', ['lá xanh', 'bóng cây'], ['cây', 'rừng']),
    topic('Suối Tiên', 'Em nhớ cảnh nào ở Suối Tiên?', ['thác nước', 'rừng cây']),
    topic('thác nước', 'Em nhớ tiếng nước ở thác nghe thế nào?', undefined, ['thác']),
    topic('hồ nước', 'Em thấy hồ nằm ở phía nào của thác?', ['phía dưới', 'phía trên'], ['hồ']),
  ],
  'g1-station-4': [
    topic('hào thành', 'Em nhớ hào nằm ở đâu so với tường thành?', ['quanh thành', 'trên tường thành'], ['hào', 'cái hào']),
    topic('cửa thành', 'Em nhớ cửa thành giúp người ta làm gì?', undefined, ['cửa']),
    topic('tường thành', 'Em nhớ tường thành trông thế nào?', undefined, ['tường']),
    topic('súng thần công', 'Hiện vật này giúp em nhớ đến câu chuyện gì?', ['giữ thành', 'làm bánh'], ['đại bác', 'súng']),
    topic('Nguyễn Tri Phương', 'Em nhớ ông gắn với câu chuyện gì trong bài?'),
  ],
  'g1-station-5': [
    topic('bánh tráng', 'Em nhớ bánh tráng trong bài được ăn cùng món gì?', ['mì Quảng', 'cơm gà'], undefined, 'Bánh tráng được ăn cùng…'),
    topic('sợi mì', 'Em nhớ sợi mì Quảng được làm từ gì?', ['gạo', 'đậu'], ['sợi mì Quảng']),
    topic('mì Quảng', 'Em nhớ tô mì trong bài có nguyên liệu nào?', ['tôm', 'trứng']),
    topic('cao lầu', 'Em nhớ cao lầu gắn với nơi nào?', ['Hội An', 'Suối Tiên']),
    topic('bánh đập', 'Em nhớ gì về tên món bánh đập trong bài?'),
  ],
};

export type WritingStep = 'choose' | 'detail' | 'draft' | 'review';
export interface WritingState {
  step: WritingStep;
  topic?: string;
  draft?: string;
  choices?: string[];
  canReviewLesson?: boolean;
}

export function startGradeOneWriting(stationId: string) {
  const lesson = LESSONS[stationId];
  if (!lesson) return null;
  return `Mình sẽ cùng em kể rồi viết 1–2 câu bằng lời của em. Em nhớ nhất điều gì ở trạm này? Em có thể chọn ${lesson.slice(0, 2).map(item => item.name).join(' hoặc ')}.`;
}

function normalize(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/[^a-z0-9 ]/g, ' ').replace(/ +/g, ' ').trim();
}

// For a short standalone reply, allow one missing, extra, or mistyped character.
function nearWord(left: string, right: string) {
  if (Math.abs(left.length - right.length) > 1) return false;
  if (left.length > right.length) return nearWord(right, left);
  let i = 0;
  while (i < left.length && left[i] === right[i]) i++;
  return left.slice(i + (left.length === right.length ? 1 : 0)) === right.slice(i + 1)
    || left === right;
}

function findTopics(lesson: Topic[], text: string) {
  const key = normalize(text);
  const terms = lesson.flatMap(item => [item.name, ...(item.aliases ?? [])].map(name => ({ item, name: normalize(name) })));
  const exact = terms.filter(term => ` ${key} `.includes(` ${term.name} `));
  // Keep the specific phrase when it contains a shorter alias.
  const unique = (matches: typeof terms) => [...new Set(matches
    .filter(match => !matches.some(other => other.item !== match.item && other.name !== match.name && ` ${other.name} `.includes(` ${match.name} `)))
    .map(match => match.item))];
  if (exact.length) return unique(exact);
  const phrase = key.replace(/^(?:em (?:nho|chon|thich)|cai|mon) /, '');
  return phrase.length >= 4 && phrase.split(' ').length <= 3
    ? unique(terms.filter(term => nearWord(phrase, term.name)))
    : [];
}

function reviewWriting(lesson: Topic[], text: string, previousDraft?: string): string {
  const sentences = text.split(/[.!?…]+/).map(sentence => sentence.trim()).filter(Boolean);
  const lower = /(?:^|[.!?…]\s*)["“‘(]*(\p{Ll}[\p{L}\p{M}]*)/u;
  const lowercase = text.match(lower)?.[1];
  const end = /[.!?…]["”’)]*$/;
  if (previousDraft === text) return 'Mình thấy em gửi lại cùng bài. Em đọc chậm một lần rồi thử sửa chỗ mình vừa gợi ý nhé.';
  const suggestion = sentences.length > 2
    ? 'Em thử chọn một hoặc hai câu kể rõ nhất về điều em nhớ nhé.'
    : lowercase
      ? `Em hãy viết hoa chữ “${lowercase[0]}” thành “${lowercase[0].toUpperCase()}” ở đầu câu bắt đầu bằng “${lowercase}”.`
      : !end.test(text) ? 'Nếu em đã kể xong ý, em đặt một dấu chấm ở cuối câu nhé.' : null;
  const found = findTopics(lesson, text);
  const praisedDetail = found.length === 1 ? `Em đã đưa chi tiết “${found[0].name}” vào bài rồi!`
    : 'Em đã tự viết được điều mình muốn kể.';
  const praise = previousDraft && lower.test(previousDraft) && !lowercase
    ? 'Em đã sửa được chữ hoa rồi!'
    : previousDraft && !end.test(previousDraft) && end.test(text)
      ? 'Em đã thêm dấu kết thúc câu rồi!'
      : praisedDetail;
  return `${praise} ${suggestion ?? 'Em đọc lại xem người chưa xem bài có hiểu em đang kể về điều gì không. Em có thể thêm một chi tiết em nhìn thấy hoặc nghe được.'}`;
}

export function coachGradeOneWriting(stationId: string, state: WritingState, text: string): { state: WritingState; reply: string } {
  const lesson = LESSONS[stationId];
  const key = normalize(text);
  const hesitant = /^(?:em )?(?:khong biet|chua biet|kho qua|khong nho|khong a|chua a|quen roi|khong)(?: dau)?$/.test(key);
  const found = findTopics(lesson, text);
  const selected = lesson.find(item => item.name === state.topic);
  if (hesitant || !key) {
    return {
      state: { ...state, canReviewLesson: true, choices: state.step === 'choose' ? lesson.slice(0, 2).map(item => item.name) : selected?.choices },
      reply: state.step === 'choose' ? 'Em muốn chọn một gợi ý bên dưới hay xem lại bài?'
        : state.step === 'detail' ? 'Em có thể xem lại hình và đoạn nghe. Em cũng có thể chọn một gợi ý nếu em nhớ ra.'
        : 'Mình gợi ý em bắt đầu bằng “Em nhớ nhất là…”. Em thử viết một câu trước nhé.',
    };
  }
  if (state.step === 'choose') {
    if (found.length > 1) return {
      state: { step: 'choose', choices: found.slice(0, 2).map(item => item.name) },
      reply: `Em muốn kể về ${found[0].name} hay ${found[1].name} trước?`,
    };
    const item = found[0];
    return {
      state: { step: 'detail', topic: item?.name, choices: item?.choices },
      reply: item ? `Em đã chọn “${item.name}”. ${item.question}`
        : 'Em đã có ý để kể. Em nhớ điều đó trông thế nào hoặc có gì khiến em chú ý?',
    };
  }
  if (state.step === 'detail') {
    const choice = selected?.choices?.find(value => normalize(value) === key);
    const recognized = choice && selected?.name === 'bánh tráng' && choice === 'mì Quảng';
    return { state: { step: 'draft', topic: state.topic }, reply: recognized
      ? 'Đúng rồi, em nhớ bánh tráng ăn cùng mì Quảng. Em thử viết thành một câu, bắt đầu bằng “Bánh tráng được ăn cùng…” nhé!'
      : `Bây giờ em thử viết 1–2 câu. Câu đầu nói điều em nhớ. Em có thể bắt đầu bằng “${selected?.opening ?? 'Em nhớ nhất là…'}”.` };
  }
  const onlyTopic = found.some(item => [item.name, ...(item.aliases ?? [])].some(name => nearWord(key, normalize(name))));
  if (onlyTopic || key.split(' ').length < 3) {
    return { state, reply: 'Em đã có một ý. Thử nói rõ thêm để thành một câu, chẳng hạn bắt đầu bằng “Em nhớ nhất là…”.' };
  }
  return { state: { step: 'review', topic: state.topic, draft: text }, reply: reviewWriting(lesson, text, state.draft) };
}
