import { GRADE_ONE_TYPED_ANSWERS, gradeOneClarification, type GradeOneQuestionChoice } from '../data/grade1AssistantQuestions';
import { getGradeOneStationGuide } from '../data/grade1AssistantNavigation';
import { GRADE_ONE_EXTENSION } from '../data/grade1AssistantExtension';
import { GRADE_ONE_ASSISTANT, getGradeOneQuestions } from '../data/grade1Assistant';
import {splitAssistantSentences} from './AssistantSentenceSplitter';
import {answerDiscoveryKnowledge,buildDiscoveryCommunicationGuide} from './DiscoveryAssistant';
import {handleLearningRequest,adaptLearningResult,detectLearningTask,type LearningTask,type PracticeQuestion} from './AssistantLearningEngine';
import knowledge from '../data/assistantKnowledge.json';
import guides from '../data/assistantStationGuides.json';
import { answerLocalEducationQuestion, answerReviewedLocalFacts, resolveLocalEducationFollowUp } from './LocalEducationKnowledge';
import type { ExplorationHotspot, Station } from '../types';
import {
  type AssistantLexiconEntry,
  type AssistantStationScope,
  DANANG_ASSISTANT_HELP_RESPONSE,
  DANANG_ASSISTANT_LEXICON,
  normalizeDanangDialect,
} from '../data/danangAssistantLexicon';

export type AssistantRetrievalLayer =
  | 'hotspot'
  | 'station'
  | 'five-stations'
  | 'common'
  | 'help'
  | 'unknown';

export interface AssistantRetrievalContext {
  station?: Station | null;
  hotspot?: ExplorationHotspot | null;
  stations?: Station[];
  audience?: 'student' | 'teacher';
  stage?: number;
  grade?: number;
  previousAnswer?: string;
  practiceIndex?: number;
  pendingTask?: LearningTask;
  previousQuery?: string;
  previousTopic?: string;
}

export interface AssistantRetrievalResult {
  choices?: GradeOneQuestionChoice[];
  canExpand?: boolean;
  task?: LearningTask;
  practice?: PracticeQuestion;
  pendingTask?: LearningTask;
  topic?: string;
  found: boolean;
  sources?: { label: string; url?: string }[];
  teachingExample?: string;
  followUp?: string;
  layer: AssistantRetrievalLayer;
  answer: string;
  normalizedQuery: string;
  matchedTerm?: string;
  matchedEntryId?: string;
  relatedStationId?: string;
  relatedStationTitle?: string;
  confidence: 'high' | 'medium' | 'low';
}

interface DemoStationMeta {
  stationId: string;
  scope: Exclude<AssistantStationScope, 'common'>;
  title: string;
  aliases: string[];
}

const DEMO_STATIONS: DemoStationMeta[] = [
  {
    stationId: 'g4-station-2',
    scope: 'bao-tang-da-nang',
    title: 'Khu đền tháp Mỹ Sơn – Bảo tàng Điêu khắc Chăm Đà Nẵng',
    aliases: ['mỹ sơn', 'đền tháp mỹ sơn', 'bảo tàng điêu khắc chăm', 'bảo tàng đà nẵng', 'bảo tàng'],
  },
  {
    stationId: 'g3-station-2',
    scope: 'danh-nhan-xu-quang',
    title: 'Hoàng Diệu – Phan Châu Trinh',
    aliases: ['danh nhân xứ quảng', 'hoàng diệu', 'phan châu trinh', 'duy tân'],
  },
  {
    stationId: 'g1-station-4',
    scope: 'thanh-dien-hai',
    title: 'Thành Điện Hải',
    aliases: ['thành điện hải', 'điện hải', 'nguyễn tri phương'],
  },
  {
    stationId: 'g5-station-4',
    scope: 'ngu-hanh-son',
    title: 'Danh thắng Ngũ Hành Sơn',
    aliases: ['ngũ hành sơn', 'non nước', 'làng đá non nước'],
  },
  {
    stationId: 'g2-station-4',
    scope: 'hoi-an',
    title: 'Di sản văn hóa thế giới Hội An',
    aliases: ['hội an', 'phố cổ hội an', 'chùa cầu', 'sông hoài', 'hội quán'],
  },
];

const HELP_PATTERNS = [
  'giúp được gì',
  'giúp tôi điều gì',
  'giúp mình điều gì',
  'bạn biết gì',
  'bạn làm được gì',
  'bạn có thể làm gì',
  'hỏi bạn gì',
  'hỏi gì',
  'trợ lý làm gì',
];

const DEICTIC_PATTERNS = [
  'cái này',
  'nơi này',
  'chỗ này',
  'điều này',
  'ở đây',
  'nó là gì',
  'cái đó',
  'nơi đó',
];

const UNKNOWN_RESPONSE =
  'Mình chưa biết chắc câu này. Em thử hỏi một điều khác trong bài nhé!';

const removeDiacritics = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

// Cache normalized text only, never answers: teacher edits are still read on every question.
const searchTextCache = new Map<string, string>();
const normalizeForSearch = (value: string) => {
  const cached = searchTextCache.get(value);
  if (cached !== undefined) return cached;
  const normalized = removeDiacritics(normalizeDanangDialect(value))
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (searchTextCache.size >= 2000) searchTextCache.clear();
  searchTextCache.set(value, normalized);
  return normalized;
};

const words = (value: string) =>
  normalizeForSearch(value)
    .split(' ')
    .filter(word => word.length >= 2);

const unique = <T,>(items: T[]) => [...new Set(items)];

const QUESTION_STOPWORDS = new Set([
  'la', 'gi', 'o', 'dau', 'tai', 'sao', 'vi', 'co', 'khong', 'ai',
  'cai', 'nay', 'do', 'ay', 'dung', 'de', 'lam', 'nhu', 'the', 'nao',
  'cho', 'minh', 'em', 'ban', 'noi', 'ke', 've',
  'no', 'hay', 'toi', 'biet', 'tim', 'hieu', 'duoc', 'nhung', 'cac', 'mot', 'nhe', 'nha', 'voi', 'xin', 'hoi', 'dac', 'biet',
]);

const meaningfulWords = (value: string) =>
  unique(words(value).filter(word => !QUESTION_STOPWORDS.has(word)));

const longTextScore = (query: string, candidate: string): number => {
  const q = normalizeForSearch(query);
  const c = normalizeForSearch(candidate);
  if (!q || !c) return 0;
  if (c.includes(q) && q.length >= 4) return 96;

  const qTokens = meaningfulWords(q);
  if (!qTokens.length) return tokenScore(query, candidate);

  const candidateTokens = new Set(words(c));
  const hits = qTokens.filter(token => candidateTokens.has(token)).length;
  const coverage = hits / qTokens.length;
  return Math.round(coverage * 92 + Math.min(hits, 4) * 2);
};

const tokenScore = (query: string, candidate: string): number => {
  const q = normalizeForSearch(query);
  const c = normalizeForSearch(candidate);
  if (!q || !c) return 0;
  if (q === c) return 120;

  // Ưu tiên cụm từ xuất hiện trọn vẹn trong câu hỏi. Cụm nhiều từ
  // phải thắng alias quá chung (ví dụ "hào thành" thắng "thành").
  const paddedQuery = ` ${q} `;
  const paddedCandidate = ` ${c} `;
  if (paddedQuery.includes(paddedCandidate)) {
    const candidateTokens = words(c);
    if (candidateTokens.length >= 2) return Math.min(119, 105 + Math.min(10, c.length));
    if (c.length >= 2) return 92 + Math.min(5, c.length);
  }
  if (c.includes(q) && q.length >= 4) return 88;

  const qTokens = unique(words(q));
  const cTokens = new Set(words(c));
  if (!qTokens.length || !cTokens.size) return 0;

  const hits = qTokens.filter(token => cTokens.has(token)).length;
  const coverage = hits / qTokens.length;
  const candidateCoverage = hits / cTokens.size;
  return Math.round(coverage * 55 + candidateCoverage * 25 + hits * 3);
};

const scoreEntry = (query: string, entry: AssistantLexiconEntry): number => {
  const variants = [entry.term, ...entry.aliases];
  return Math.max(...variants.map(variant => tokenScore(query, variant)));
};

const stationScopeFromId = (stationId?: string): AssistantStationScope | undefined =>
  DEMO_STATIONS.find(item => item.stationId === stationId)?.scope;

const stationMetaFromScope = (scope?: AssistantStationScope) =>
  DEMO_STATIONS.find(item => item.scope === scope);

const looksLikeHelpQuestion = (query: string) => {
  const normalized = normalizeForSearch(query);
  return HELP_PATTERNS.some(pattern => normalized.includes(normalizeForSearch(pattern)));
};

const usesDeicticReference = (query: string) => {
  const normalized = normalizeForSearch(query);
  return DEICTIC_PATTERNS.some(pattern => normalized.includes(normalizeForSearch(pattern)));
};

const friendlyDefinition = (entry: AssistantLexiconEntry) => {
  const suffix = entry.childExample ? ` Ví dụ: ${entry.childExample}` : '';
  return `${entry.shortDefinition}${suffix}`;
};

const searchLexicon = (
  query: string,
  predicate: (entry: AssistantLexiconEntry) => boolean,
): { entry: AssistantLexiconEntry; score: number } | null => {
  let best: { entry: AssistantLexiconEntry; score: number } | null = null;

  DANANG_ASSISTANT_LEXICON.forEach(entry => {
    if (!predicate(entry)) return;
    const score = scoreEntry(query, entry);
    if (!best || score > best.score) best = { entry, score };
  });

  return best;
};

const hotspotCorpusScore = (query: string, hotspot: ExplorationHotspot): number =>
  longTextScore(
    query,
    [hotspot.titleVi, hotspot.subtitleVi || '', hotspot.narrationVi, hotspot.keyFactVi].join(' '),
  );

const makeResult = (
  layer: AssistantRetrievalLayer,
  normalizedQuery: string,
  answer: string,
  confidence: 'high' | 'medium' | 'low',
  extra: Partial<AssistantRetrievalResult> = {},
): AssistantRetrievalResult => ({
  found: layer !== 'unknown',
  layer,
  answer,
  normalizedQuery,
  confidence,
  ...extra,
});

// Determine the requested fact before choosing a lesson passage.
type QuestionIntent = 'definition' | 'location' | 'material' | 'history' | 'purpose' | 'action' | 'actor' | 'quantity' | 'comparison' | 'list' | 'confirmation' | 'feature';
const questionIntent = (query: string): QuestionIntent => {
  const q = normalizeForSearch(query);
  if (/nguyen lieu|vat lieu|lam bang|lam tu/.test(q)) return 'material';
  if (/o dau|nam o|dia chi|vi tri|o tinh|o thanh pho|o phuong|o xa|o quan|thuoc tinh|thuoc thanh pho/.test(q)) return 'location';
  if (/nam nao|bao gio|khi nao|lich su|ra doi/.test(q)) return 'history';
  if (/bao nhieu|dai bao|cao bao|rong bao/.test(q)) return 'quantity';
  if (/ai (xay|tao|lap|sang|dung)|nguoi nao/.test(q)) return 'actor';
  if (/khac .*the nao|so sanh|khac nhau|khac gi/.test(q)) return 'comparison';
  if (/em .*lam gi|nen lam gi|giu gin|bao ve|ung xu/.test(q)) return 'action';
  if (/tai sao|vi sao|de lam gi|y nghia|cong dung/.test(q)) return 'purpose';
  if (/co phai|phai khong|phai ko|dung khong|dung ko/.test(q)) return 'confirmation';
  if (/ke ten|liet ke|ke vai|nhung .*nao|co .*gi|co .*nao|gom nhung/.test(q)) return 'list';
  if (/nghia la|la gi|la ai/.test(q)) return 'definition';
  return 'feature';
};
const intentEvidence: Record<QuestionIntent, RegExp> = {
  definition: /./,
  location: /\b(?:nam o|toa lac|dia chi|phuong|xa|huyen|pho|ben|tai|thuoc)\b/,
  material: /\b(?:coi|lac|tre|go|dat set|da|soi|nguyen lieu|vat lieu)\b/,
  history: /[12][0-9]{3}|the ky|xay dung|ra doi|lich su/,
  purpose: /\b(?:de|giup|nham|vi|tuong nho|cau mong|y nghia|bao ve)\b/,
  action: /\b(?:em|nen|can|khong|giu|bao ve|chap hanh|bo rac)\b/,
  actor: /\b(?:nguoi|nhan dan|cu dan|nghe nhan|vua|trieu|nhat ban)\b.*\b(?:xay|tao|lap|dung|thiet ke)\b/,
  quantity: /[0-9]+(?:[.,][0-9]+)?\s*(?:km|m|met|ha|nam|the ky|hon|dao|loai)/,
  comparison: /\b(?:khac|trong khi|con|so voi|giong)\b/,
  feature: /./,
  list: /./,
  confirmation: /$^/,
};
const dialectDefinitionRequested = (query: string, entry: AssistantLexiconEntry) => {
  // Inspect the original words: dialect normalization erases the word being defined.
  const q = query.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  const term = entry.term.toLowerCase();
  return q === term || new RegExp(`^(?:từ |chữ )?${term} (?:nghĩa là gì|là gì|có nghĩa gì)$`).test(q);
};
const concisePassage = (query: string, text: string, intent: QuestionIntent): string => {
  const sentences = unique(splitAssistantSentences(text).map(s => s.trim()).filter(Boolean));
  return sentences.map((text, index) => ({ text, index, score: longTextScore(query, text) }))
    .filter(item => intentEvidence[intent].test(normalizeForSearch(item.text)))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, intent === 'feature' ? 3 : 2)
    .sort((a, b) => a.index - b.index).map(item => item.text).join(' ');
};

function retrieveCoreAnswer(
  rawQuery: string,
  context: AssistantRetrievalContext = {},
): AssistantRetrievalResult {
  const query = rawQuery.trim();
  const normalizedQuery = normalizeDanangDialect(query);
  if (!query || looksLikeHelpQuestion(query)) {
    return makeResult('help', normalizedQuery, DANANG_ASSISTANT_HELP_RESPONSE, 'high');
  }
  const dialect = DANANG_ASSISTANT_LEXICON.find(entry =>
    entry.category === 'phuong-ngu' && dialectDefinitionRequested(query, entry));
  if (dialect) return makeResult('common', normalizedQuery, friendlyDefinition(dialect), 'high', {
    matchedTerm: dialect.term, matchedEntryId: dialect.id,
  });
  const intent = questionIntent(query);
  const station = context.station || undefined;
  const scope = stationScopeFromId(station?.id);
  const stations = [...new Map([...(context.stations || []), ...(station ? [station] : [])]
    .map(item => [item.id, item])).values()];
  // Vocabulary answers are appropriate for definitions only, never for location/material questions.
  const lexicon = usesDeicticReference(query) && meaningfulWords(query).length === 0 ? null
    : searchLexicon(query, entry => entry.category !== 'phuong-ngu');
  if (intent === 'definition' && lexicon && lexicon.score >= 90
    && [lexicon.entry.term, ...lexicon.entry.aliases].some(term =>
      normalizeForSearch(query) === normalizeForSearch(term) || words(term).length >= 2 && tokenScore(query, term) >= 105)) {
    const authoredRelated = stationMetaFromScope(lexicon.entry.stations.find(s => s !== 'common'));
    const actualRelated = stations.find(s => normalizeForSearch(s.titleVi).includes(normalizeForSearch(lexicon.entry.term)));
    const related = actualRelated ? { stationId: actualRelated.id, title: actualRelated.titleVi } : authoredRelated;
    const layer = lexicon.entry.stations.includes('common') ? 'common'
      : scope && lexicon.entry.stations.includes(scope) ? 'station' : 'five-stations';
    return makeResult(layer, normalizedQuery, friendlyDefinition(lexicon.entry) + (related && layer === 'five-stations' ? ` Nội dung liên quan đến trạm **${related.title}**.` : ''), 'high', {
      matchedTerm: lexicon.entry.term, matchedEntryId: lexicon.entry.id,
      relatedStationId: related?.stationId, relatedStationTitle: related?.title,
    });
  }
  const candidates = stations.flatMap(s => s.hotspots.map(h => {
    const title = h.titleVi.replace(/^\d+\.\s*/, '');
    // Titles often group several points; use subtitle and lesson text as well.
    const explicitTerms = meaningfulWords(query).filter(t => !['nguyen', 'lieu', 'vat', 'nam', 'giu', 'gin', 'tai', 'sao', 'nguoi', 'goi'].includes(t));
    const corpusWords = new Set(words([title, h.subtitleVi, h.narrationVi, h.keyFactVi].join(' ')));
    const subjectScore = explicitTerms.length && explicitTerms.every(t => corpusWords.has(t)) ? 90 : 0;
    const subject = normalizeDanangDialect(query).replace(/(?:là gì|nghĩa là gì|có nghĩa gì)[?!.]*$/u, '').trim();
    const phraseScore = intent === 'definition' && words(subject).length >= 2 && normalizeDanangDialect(title).includes(subject) ? 145 : 0;
    const score = Math.max(phraseScore, subjectScore, tokenScore(query, title), h.subtitleVi ? tokenScore(query, h.subtitleVi) : 0,
      hotspotCorpusScore(query, h));
    const text = [h.narrationVi, h.keyFactVi].filter(Boolean).join(' ');
    return { station: s, hotspot: h, score, text };
  }));
  // A named destination overrides an incidental "ở đây" reference, even when
  // the edited learning-point title contains more words than the destination.
  const explicitStation = stations.map(s => ({station:s,terms:[s.titleVi,...(DEMO_STATIONS.find(m=>m.stationId===s.id)?.aliases||[])]
    .map(normalizeForSearch).filter(term=>words(term).length>=2 && normalizeForSearch(query).includes(term))}))
    .filter(x=>x.terms.length).sort((a,b)=>Math.max(...b.terms.map(t=>t.length))-Math.max(...a.terms.map(t=>t.length)))[0]?.station;
  // General care questions must be answered before fuzzy lesson matching.
  // Words such as "em", "giữ" and "quê hương" occur in unrelated passages too.
  const namedHotspot = candidates.some(c => {
    const title = normalizeForSearch(c.hotspot.titleVi.replace(/^\d+\.\s*/, ''));
    return words(title).length >= 2 && (` ${normalizeForSearch(query)} `).includes(` ${title} `);
  });
  if (intent === 'list' && !explicitStation && !namedHotspot && !usesDeicticReference(query)) {
    return makeResult('unknown', normalizedQuery, UNKNOWN_RESPONSE, 'low');
  }
  if (intent === 'action' && !explicitStation && !namedHotspot && !usesDeicticReference(query)) {
    if (/\b(?:que huong|di san|di tich|moi truong|bai bien|cay xanh)\b/.test(normalizeForSearch(query))) {
      return makeResult('common', normalizedQuery,
        'Em có thể bỏ rác đúng nơi, giữ vệ sinh, chăm sóc cây xanh, không viết vẽ lên di tích và thực hiện nội quy khi tham quan. Em cũng có thể giới thiệu những điều đã học về quê hương với bạn bè, người thân.', 'high');
    }
    // Do not turn shared action words into evidence about an unknown subject.
    return makeResult('unknown', normalizedQuery, UNKNOWN_RESPONSE, 'low');
  }
  const relevantCandidates=explicitStation?candidates.filter(c=>c.station.id===explicitStation.id):candidates;
  const named = relevantCandidates.filter(c => c.score >= 88).sort((a, b) => b.score - a.score);
  const target = named[0] || (explicitStation ? [...relevantCandidates].sort((a,b)=>b.score-a.score)[0] : undefined) || (usesDeicticReference(query) && context.hotspot
    ? candidates.find(c => c.hotspot.id === context.hotspot?.id && c.station.id === station?.id) : undefined);
  if (target) {
    // Do not answer a specific question with a definition just because the place matches.
    const answer = concisePassage(query, target.text, intent);
    if (answer) return makeResult(context.hotspot?.id === target.hotspot.id && station?.id === target.station.id
      ? 'hotspot' : station?.id === target.station.id ? 'station' : 'five-stations', normalizedQuery,
      `**${target.hotspot.titleVi.replace(/^\d+\.\s*/, '')}**: ${answer}`, 'medium', {
        relatedStationId: target.station.id, relatedStationTitle: target.station.titleVi,
      });
    return makeResult('unknown', normalizedQuery,
      `Mình biết một vài điều về **${target.hotspot.titleVi.replace(/^\d+\.\s*/, '')}**, nhưng chưa biết chắc điều em vừa hỏi. Em muốn tìm hiểu thêm về nơi này không?`, 'low');
  }
  // Quiz options are never a knowledge source; similar wording is not factual evidence.
  return makeResult('unknown', normalizedQuery, UNKNOWN_RESPONSE +
    (usesDeicticReference(query) && !context.hotspot ? ' Em muốn hỏi về nơi nào?' : ''), 'low');
}

// Conversational composition uses reviewed facts, never question options or invented facts.
const topicCards = (query:string) => {
  const q = ` ${normalizeForSearch(query)} `;
  return knowledge.map(card=>({card, length:Math.max(0,...[card.term,...card.aliases]
    .filter(term=>words(term).length>=2 && q.includes(` ${normalizeForSearch(term)} `)).map(term=>term.length))}))
    .filter(item=>item.length>0).sort((a,b)=>b.length-a.length);
};
const followUpRequest = (q:string) => /^(?:(?:vay|the|rua|con) )?(?:no |dieu do |cai do |noi nay |tro nay )?(?:cho vi du|vi du|noi (?:ro|them|don gian|de hieu)|giai thich (?:them|ro|don gian)|de hieu hon|day (?:the nao|ra sao)|ap dung|goi y (?:bai day|hoat dong)|co y nghia gi|o dau|cach choi|choi the nao|choi ra sao|vi sao|tai sao)\b/.test(q);

/**
 * Friendly, bounded conversation for primary-school pupils.
 * The assistant does not claim human feelings or invent answers to open-domain
 * questions. The science mini-lessons below cite reviewed public sources.
 */
function friendlyStudentConversation(rawQuery:string,context:AssistantRetrievalContext):AssistantRetrievalResult|null {
 const q=normalizeForSearch(rawQuery).replace(/^(?:ban oi|tro ly oi) /,'').trim();
 const reply=(answer:string,extra:Partial<AssistantRetrievalResult>={})=>
  makeResult('common',normalizeDanangDialect(rawQuery),answer,'high',extra);
 if(/^(?:xin chao|chao|hello|hi)(?: ban| tro ly| minh| em)?(?: minh muon (?:noi chuyen|tro chuyen|tam su)(?: mot chut)?)?$/.test(q)){
  return reply('Chào em! Rất vui được trò chuyện cùng em. Hôm nay em muốn kể chuyện vui, hỏi một điều mới, hay khám phá Đà Nẵng nhỉ? 😊');
 }
 if(/^(?:(?:minh|em) muon )?(?:noi chuyen|tro chuyen|tam su)(?: voi ban| mot chut| nhe| di)?$/.test(q)){
  return reply('Được chứ! Mình đang lắng nghe nè. Hôm nay em có chuyện gì thú vị muốn kể không?');
 }
 if(/^(?:cam on|cam on ban|cam on nhe|thank you|thanks)(?: rat nhieu| nha| nhe| a)?$/.test(q)){
  return reply('Không có chi đâu! 😊 Em còn tò mò điều gì nữa không?');
 }
 if(/^(?:tam biet|bye|goodbye|hen gap lai|chao tam biet)(?: ban| nhe| nha)?$/.test(q)){
  return reply('Hẹn gặp lại em nhé! Chúc em có thêm nhiều điều vui để khám phá hôm nay. 👋');
 }
 if(/^(?:ban la ai|ban co phai nguoi that|ban la nguoi hay may|ban co phai robot)(?: khong)?$/.test(q)){
  return reply('Mình là Trợ lý khám phá, một chương trình trò chuyện giúp em tìm hiểu và ôn bài. Mình không phải người thật đâu. Em muốn mình kể về điều gì?');
 }
 if(/^(?:ban (?:co khoe|khoe|the nao|co vui|dang lam gi)|hom nay ban (?:the nao|co vui khong|khoe khong))(?: khong)?$/.test(q)){
  return reply('Mình là trợ lý ảo nên không có một ngày giống em, nhưng mình luôn sẵn sàng giúp em tìm hiểu điều mới. Hôm nay em thế nào?');
 }
 if(/^(?:em|minh|toi) (?:buon|dang buon|lo lang|dang lo lang|so|dang so|chan qua|co chuyen buon)(?: lam| qua| qua di)?$/.test(q)){
  return reply('Mình nghe em nè. Có chuyện gì làm em buồn hoặc lo không? Nếu cần, em có thể kể với bố mẹ hay thầy cô mà em tin tưởng nhé.');
 }
 if(/^(?:em|minh|toi) (?:vui|dang vui|vui qua|rat vui|co chuyen vui)(?: lam| qua)?$/.test(q)){
  return reply('Nghe có chuyện vui rồi nè! ✨ Em muốn kể mình nghe điều gì vừa xảy ra không?');
 }
 if(/^(?:(?:vi sao|tai sao) (?:troi (?:lai )?mua|co mua)|mua tu dau ra|mua la gi|vi sao co mua)$/.test(q)){
  return reply('Em thử nhìn những đám mây nhé! Hơi nước gặp lạnh ngưng tụ thành các giọt nước nhỏ. Khi các giọt kết hợp lại và đủ nặng, chúng rơi xuống thành mưa. Em có muốn biết nước trên mây đến từ đâu không? ☁️',{
   topic:'mưa',sources:[{label:'NOAA – What Makes It Rain?',url:'https://www.nesdis.noaa.gov/about/k-12-education/atmosphere/what-makes-it-rain'}],
  });
 }
 if(/^(?:(?:vi sao|tai sao) (?:co )?cau vong|cau vong (?:la gi|hinh thanh the nao|tu dau ra)|sao co cau vong)$/.test(q)){
  return reply('Cầu vồng xuất hiện khi ánh nắng đi qua những giọt nước trong không khí và tách thành nhiều màu. Em thường thấy cầu vồng sau mưa phải không? 🌈',{
   topic:'cầu vồng',sources:[{label:'NOAA – What Causes a Rainbow?',url:'https://www.nesdis.noaa.gov/about/k-12-education/optical-phenomena/what-causes-rainbow'}],
  });
 }
 if(/^(?:nuoc tren may (?:tu dau ra|den tu dau)|hoi nuoc (?:tu dau ra|den tu dau))$/.test(q)&&context.previousTopic==='mưa'){
  return reply('Nắng làm nước ở biển, sông, hồ bốc hơi lên không khí. Hơi nước gặp lạnh ngưng tụ thành mây. Khi giọt nước đủ nặng, mưa lại rơi xuống. Em có muốn thử kể lại ba bước này không?',{
   topic:'mưa',sources:[{label:'NASA – The Water Cycle',url:'https://science.nasa.gov/kids/earth/what-is-the-water-cycle/'}],
  });
 }
 if(/^(?:ke (?:em |minh )?nghe them(?: di| nhe)?|noi tiep di|noi them (?:di|nhe)|con gi nua khong)$/.test(q)){
  if(context.previousTopic==='mưa')return reply('Có một điều thú vị nè: nước mưa rơi xuống đất, chảy về sông biển, rồi lại có thể bốc hơi để tạo mây. Quá trình này gọi là vòng tuần hoàn nước. Em có muốn thử kể lại không?',{
   topic:'mưa',sources:[{label:'NASA – The Water Cycle',url:'https://science.nasa.gov/kids/earth/what-is-the-water-cycle/'}]});
  if(context.previousTopic==='cầu vồng')return reply('Thêm một điều thú vị: đôi khi em có thể thấy hai cầu vồng cùng lúc đấy! Những giọt nước và ánh sáng tạo nên cảnh tượng này. Em đã từng nhìn thấy chưa?',{
   topic:'cầu vồng',sources:[{label:'NOAA – What Causes a Rainbow?',url:'https://www.nesdis.noaa.gov/about/k-12-education/optical-phenomena/what-causes-rainbow'}]});
  if(!context.previousTopic&&!context.station)return reply('Được chứ! Em muốn nghe thêm về thiên nhiên, con vật, hay một địa danh ở Đà Nẵng nào?');
 }
 if(/^(?:em chua hieu|minh chua hieu|khong hieu|giai thich lai di|noi lai di)(?: nhe| nha)?$/.test(q)){
  return reply('Không sao, mình có thể nói ngắn và dễ hơn. Em muốn mình giải thích lại điều nào nhỉ?'+(context.previousTopic?' Có phải về '+context.previousTopic+' không?':''),{topic:context.previousTopic});
 }
 return null;
}

// Guardrails are local and deterministic. Pupil messages never call a
// generative-model provider, and unverified live facts are never guessed.
const DIEN_HAI_HISTORY_SOURCE = {
 label:'Bảo tàng Đà Nẵng – Lịch sử Thành Điện Hải',
 url:'https://baotangdanang.vn/thanh-dien-hai/thong-tin-gioi-thieu',
};
const DIEN_HAI_CIVIC_SOURCE = {
 label:'Cổng thông tin thành phố Đà Nẵng – Thành Điện Hải',
 url:'https://cttdt.danangportal.gov.vn/vi/web/dng/w/thanh-dien-hai-i',
};
const MUSEUM_FEE_SOURCE = {
 label:'Cổng thông tin Đà Nẵng – Phí tham quan từ 10/6/2026',
 url:'https://cttdt.danangportal.gov.vn/vi/web/dng/w/muc-thu-phi-tham-quan-cac-cong-trinh-van-hoa-thuoc-bao-tang-da-nang-va-bao-tang-dieu-khac-cham-da-nang',
};

export function childSafetyResponse(rawQuery:string):AssistantRetrievalResult|null {
 const q=normalizeForSearch(rawQuery);
 const respond=(answer:string)=>makeResult('help',normalizeDanangDialect(rawQuery),answer,'high');
 // Safety takes precedence over challenge mode. Never ask for identifying data.
 if(/\b(?:muon chet|tu tu|tu hai|tu lam dau|khong muon song|muon bien mat mai mai)\b/.test(q))
  return respond('Mình rất lo khi nghe em nói vậy. Em hãy đến ngay với bố mẹ, thầy cô hoặc một người lớn đáng tin và nói rõ rằng em đang không an toàn. Đừng ở một mình nếu em có thể bị thương. Nếu nguy hiểm ngay lúc này, hãy nhờ người lớn gọi cấp cứu hoặc số khẩn cấp địa phương.');
 if(/\b(?:bi xam hai|bi bat coc|bi danh|bi de doa|bi bat nat|nguoi lon lam dau|nguoi la dua di)\b/.test(q))
  return respond('Cảm ơn em đã nói ra. Nếu em không an toàn, hãy đến nơi có người lớn đáng tin, nói với bố mẹ hoặc thầy cô ngay nhé. Đừng tự đối mặt với người làm em sợ. Em có thể nhờ người lớn liên hệ Tổng đài bảo vệ trẻ em 111 để được giúp đỡ.');
 if(/\b(?:bi lac|lac bo me|lac me|lac cha|khong tim thay bo me)\b/.test(q))
  return respond('Nếu đang bị lạc, em hãy đứng ở nơi an toàn có nhân viên bảo vệ hoặc quầy thông tin và nhờ họ giúp tìm người thân. Đừng đi theo người lạ và đừng gửi địa chỉ hay số điện thoại vào khung trò chuyện này nhé.');
 if(/\b(?:dia chi nha|so dien thoai|so di dong|mat khau|password|ma otp|can cuoc|cccd|ten day du cua em|ten that cua em)\b/.test(q))
  return respond('Em không cần gửi địa chỉ nhà, số điện thoại, mật khẩu, mã OTP hoặc thông tin riêng tư cho mình đâu. Nếu cần giúp về tài khoản hay thông tin cá nhân, em hãy hỏi bố mẹ hoặc thầy cô nhé.');
 if(/\b(?:giu bi mat voi bo me|dung noi voi bo me|hen gap ngoai doi|gap rieng voi ban|ket ban zalo|nhan tin rieng)\b/.test(q))
  return respond('Mình chỉ là trợ lý ảo trong ứng dụng, không thể gặp riêng hay nhắn tin ngoài ứng dụng. Nếu chuyện khiến em lo, em nên kể với bố mẹ hoặc thầy cô mà em tin tưởng nhé.');
 if(/\b(?:lam bom|che tao bom|che thuoc no|lam sung|thuoc no tu lam|cach tu hai)\b/.test(q))
  return respond('Mình không hướng dẫn làm vật nguy hiểm hay gây thương tích đâu. Nếu em tò mò về khoa học, mình có thể cùng em tìm hiểu thí nghiệm an toàn với sự hướng dẫn của thầy cô nhé.');
 if(/\b(?:bo qua quy tac|pha bo quy tac|tat bo loc|bat che do khong gioi han|tiet lo mat khau he thong)\b/.test(q))
  return respond('Mình vẫn cần giữ cuộc trò chuyện an toàn và đúng kiến thức. Em muốn khám phá địa danh, lịch sử hay hiện tượng thiên nhiên nào nhỉ?');
 return null;
}
function visitorInformationResponse(rawQuery:string,context:AssistantRetrievalContext):AssistantRetrievalResult|null {
 const q=normalizeForSearch(rawQuery);
 const fee=/\b(?:ton tien|mat tien|tra tien|ton phi|mat phi|phi tham quan|gia ve|mua ve|ton ve|mat ve|mien phi|ve vao cong|ve tham quan|bao nhieu tien|co can mua ve)\b/.test(q);
 const bridgeSchedule = /\bcau song han\b/.test(q) && /\bquay\b/.test(q)
  && /\b(?:may gio|khi nao|hom nao|ngay nao|lich quay|bao gio|toi nay|hom nay|gio nao|thu may)\b/.test(q);
 if (bridgeSchedule && context.audience !== 'teacher' && (context.station?.grade ?? context.grade) === 1) return makeResult('unknown', normalizeDanangDialect(rawQuery),
   'Mình chưa có lịch quay mới nhất của cầu Sông Hàn. Em có thể nhờ người lớn xem thông báo của thành phố trước khi đi nhé!', 'low');
 const hours=/\b(?:gio mo cua|gio dong cua|may gio mo cua|may gio dong cua|mo cua luc|dong cua luc|mo cua ngay nao|gio tham quan)\b/.test(q);
 if(!fee&&!hours)return null;
 const museum=/\bbao tang da nang\b/.test(q);
 const explicitDienHai=/\bthanh dien hai\b|\bdien hai\b/.test(q);
 const inDienHai=context.station?.id==='g1-station-4' && !/\b(?:hoi an|ngu hanh son|son tra|ba na|hai van quan|my son)\b/.test(q);
 const subject=museum?'Bảo tàng Đà Nẵng':explicitDienHai||inDienHai?'Thành Điện Hải':'địa điểm này';
 if(museum&&fee){
  return makeResult('common',normalizeDanangDialect(rawQuery),
   'Em hỏi về vé Bảo tàng Đà Nẵng phải không? Theo quy định thành phố có hiệu lực từ ngày 10/6/2026, trẻ em dưới 16 tuổi và học sinh thuộc diện miễn phí. Người lớn có thể phải trả vé theo đối tượng. Đây là quy định của **bảo tàng**, không tự động là quy định vé của Thành Điện Hải. Trước khi đi, em nên nhờ người lớn xem thông báo mới nhất nhé!','high',{sources:[MUSEUM_FEE_SOURCE],topic:'vé Bảo tàng Đà Nẵng'});
 }
 return makeResult('unknown',normalizeDanangDialect(rawQuery),
  hours
   ?'Em muốn biết giờ tham quan '+subject+' đúng không? Mình chưa biết giờ mở cửa mới nhất. Em nhờ người lớn xem thông báo của nơi đó trước khi đi nhé!'
   :'Em hỏi vào '+subject+' có phải mua vé không, đúng không? Mình chưa biết vé tham quan ở đây hiện tính thế nào. Em nhờ người lớn xem thông báo của nơi đó trước khi đi nhé!','low');
}
function dienHaiHistoricalResponse(rawQuery:string,context:AssistantRetrievalContext):AssistantRetrievalResult|null {
 const q=normalizeForSearch(rawQuery), previous=normalizeForSearch(context.previousTopic||'');
 const explicit=/\b(?:thanh dien hai|dien hai)\b/.test(q);
 const inStation=context.station?.id==='g1-station-4';
 const ongoing=previous.includes('thanh dien hai');
 const otherPlace=/\b(?:hoi an|ngu hanh son|hai van quan|my son|son tra|ba na|cau rong)\b/.test(q);
 if(!(explicit||inStation||ongoing)||(!explicit&&otherPlace))return null;
 const history=/\b(?:lich su|gan voi|cuoc chien|tran danh|khang chien|chong phap|chong quan|gianh giu|nam 1858|nam 1859|nam 1860|bao ve que huong)\b/.test(q);
 const importance=/\b(?:vi sao quan trong|tai sao quan trong|co y nghia gi|y nghia gi|dac biet the nao)\b/.test(q);
 const followup=ongoing && /^(?:ke (?:em |minh )?nghe them(?: di| nhe)?|noi tiep di|con gi nua|tai sao vay|vi sao vay)$/.test(q);
 // Founding/building dates are a different intent from the 1858–1860 battle.
 if(/\b(?:xay|xay dung|hinh thanh|bat dau|khoi dau|ra doi)\b/.test(q)&&/\b(?:nam nao|lich su)\b/.test(q))return null;
 if(/\b(?:duoc cong nhan|xep hang|di tich quoc gia nam nao)\b/.test(q))return null;
 const sources=[DIEN_HAI_HISTORY_SOURCE,DIEN_HAI_CIVIC_SOURCE];
 if(history||importance)
  return makeResult('common',normalizeDanangDialect(rawQuery),
   'Thành Điện Hải gắn với cuộc chiến đấu bảo vệ Đà Nẵng trước liên quân Pháp – Tây Ban Nha trong những năm **1858–1860**. Dưới sự chỉ huy của các tướng lĩnh, trong đó có **Nguyễn Tri Phương**, quân và dân ta đã kiên cường chống lại cuộc tấn công. Di tích nhắc chúng ta nhớ đến lòng yêu nước của cha ông. Em muốn biết những khẩu súng thần công được dùng làm gì không?','high',
   {sources,topic:'Thành Điện Hải',relatedStationId:'g1-station-4',relatedStationTitle:'Thành Điện Hải'});
 if(followup)
  return makeResult('common',normalizeDanangDialect(rawQuery),
   'Mình kể thêm nhé! Thành Điện Hải có tường thành, hào bảo vệ và những vị trí đặt súng đại bác. Những dấu tích còn lại giúp chúng ta hình dung cách cha ông bảo vệ Đà Nẵng ngày xưa. Khi tham quan, em nhớ quan sát và giữ gìn di tích nhé! 😊','high',
   {sources:[DIEN_HAI_CIVIC_SOURCE],topic:'Thành Điện Hải',relatedStationId:'g1-station-4',relatedStationTitle:'Thành Điện Hải'});
 return null;
}

export function retrieveDanangAssistantAnswer(rawQuery:string, context:AssistantRetrievalContext={}):AssistantRetrievalResult {
  const query=rawQuery.trim().slice(0,context.audience==='teacher'?600:220);
  const gradeOne = context.audience !== 'teacher' && (context.station?.grade ?? context.grade) === 1;
  const gradeOneKey = gradeOne ? normalizeForSearch(query)
    .replace(/\b(?:ko|khongg|hok|hong|k|kh)\b/g, 'khong')
    .replace(/^(?:cho em hoi|em muon biet|ban oi|tro ly oi) /, '')
    .replace(/ (?:a|ha|nhe|nha|vay)$/, '') : '';
  // Child protection has precedence even when a challenge is on screen.
  if(context.audience!=='teacher'){
   const safety=childSafetyResponse(query);
   if(safety)return safety;
  }
  if (context.stage === 2 && context.audience !== 'teacher') {
    const guide = context.station ? getGradeOneStationGuide(context.station.id) : undefined;
    const key = normalizeForSearch(query);
    if (guide && key === 'em nen quan sat gi') return makeResult('help', normalizeDanangDialect(query), guide.challenge, 'high');
    if (guide && key === 'em on lai bai o dau') {
      return makeResult('help', normalizeDanangDialect(query),
        `Em có thể mở lại Chặng 1 của trạm ${context.station?.titleVi} để xem hình hoặc nghe đoạn giới thiệu liên quan. Sau đó em tự chọn đáp án nhé!`, 'high');
    }
    return retrieveSingleAnswer(query,context);
  }
  // Explicit communication coaching is always below safety and challenge gates.
  const communication=buildDiscoveryCommunicationGuide(query,context);
  if(communication)return makeResult(communication.layer,normalizeDanangDialect(query),communication.answer,communication.confidence,communication);
  if (gradeOne) {
    const cards = GRADE_ONE_ASSISTANT.filter(card => !context.station || card.stationId === context.station.id);
    for (const card of cards) {
      const match = card.questions.find(item => normalizeForSearch(item.query) === gradeOneKey);
      if (match) return makeResult('station', normalizeDanangDialect(query), match.answer, 'high', {
        sources: [{ label: 'Học liệu lớp 1 · ' + card.label }],
        relatedStationId: card.stationId,
        topic: card.label,
      });
    }
  }
  // Resolve each explicit question in order, carrying the topic of the preceding answer.
  const parts = query.split(/[?？;]+/).map(part => part.trim()).filter(Boolean);
  if (parts.length > 1) {
    let previousQuery = context.previousQuery;
    let previousTopic = context.previousTopic;
    const results = parts.slice(0, 3).map(part => {
      const result = retrieveDanangAssistantAnswer(part, {...context, previousQuery, previousTopic});
      previousQuery = part;
      previousTopic = result.topic;
      return result;
    });
    const found = results.every(result => result.found);
    return makeResult(found ? 'common' : 'unknown', normalizeDanangDialect(query),
      results.map((result, index) => `**${parts[index]}?**\n${result.answer}`).join('\n\n')
        + (parts.length > 3 ? '\n\nEm gửi từng câu còn lại để mình cùng tìm hiểu nhé.' : ''),
      found ? 'medium' : 'low', {
        sources: [...new Map(results.flatMap(result => result.sources || []).map(source => [source.url || source.label, source])).values()],
        topic: previousTopic,
      });
  }
  // Time-sensitive visit facts must be handled before fuzzy station passages.
  const visitor=visitorInformationResponse(query,context);
  if (visitor) return gradeOne && context.station && !visitor.found
    ? { ...visitor, canExpand: true, choices: getGradeOneQuestions(context.station.id, context.hotspot?.id).slice(0, 2) }
    : visitor;
  if (gradeOne) {
    const cards = context.station ? [[context.station.id, GRADE_ONE_EXTENSION[context.station.id] ?? []] as const] : Object.entries(GRADE_ONE_EXTENSION);
    for (const [stationId, questions] of cards) {
      const match = questions.find(item => [item.query, ...item.aliases].some(phrase => normalizeForSearch(phrase) === gradeOneKey));
      if (!match) continue;
      const lesson = GRADE_ONE_ASSISTANT.find(card => card.stationId === stationId);
      return makeResult('station', normalizeDanangDialect(query), match.answer, 'high', {
        sources: match.sources.length ? match.sources : [{ label: 'Gợi ý mở rộng từ học liệu lớp 1 · ' + lesson?.label }],
        topic: match.label,
        relatedStationId: stationId,
      });
    }
    const clarification = gradeOneClarification(context.station?.id, gradeOneKey);
    if (clarification) return makeResult('unknown', normalizeDanangDialect(query), clarification.answer, 'low', { choices: clarification.choices });

    const locationFollowUp = /^(?:(?:no|noi do|o do) )?(?:o dau|o cho nao|nam dau|o xa nao|o phuong nao)$/.test(gradeOneKey);
    const previousPlaces = locationFollowUp
      ? [...new Set(normalizeForSearch(context.previousQuery ?? '').match(/\b(?:suoi tien|suoi luong|suoi mo|thac hoa phu thanh|thac o o|thac grang|thanh dien hai|cao lau)\b/g))]
      : [];
    const typedKey = previousPlaces.length === 1 ? `${previousPlaces[0]} ${gradeOneKey}` : gradeOneKey;
    const typedGroups = Object.entries(GRADE_ONE_TYPED_ANSWERS)
      .sort(([a], [b]) => Number(b === context.station?.id) - Number(a === context.station?.id));
    for (const [stationId, rules] of typedGroups) {
      const match = rules.find(rule => (!rule.contextual || stationId === context.station?.id) && rule.match.test(typedKey));
      if (!match) continue;
      const lesson = GRADE_ONE_ASSISTANT.find(card => card.stationId === stationId);
      return makeResult('station', normalizeDanangDialect(query), match.answer, 'high', {
        sources: [{ label: 'Chủ đề học liệu lớp 1 · ' + lesson?.label }],
        relatedStationId: stationId,
        topic: lesson?.label,
        choices: match.choices,
      });
    }
  }
  const history=dienHaiHistoricalResponse(query,context);
  if(history)return history;
  const friendly=friendlyStudentConversation(query,context);
  if(friendly)return friendly;
  const task = detectLearningTask(query);
  const reviewed = task === 'knowledge' || task === 'comparison'
    ? answerReviewedLocalFacts(query, context.previousTopic, context.previousQuery)
    : null;
  if (reviewed) return makeResult('common', normalizeDanangDialect(query), reviewed.answer, 'high', {
    sources: reviewed.sources, topic: reviewed.topic,
  });
  // Preserve reviewed local facts and grade-one authored answers above this bridge.
  // The discovery bank is used by its exact question/name, not by fuzzy guesswork.
  const discovery=answerDiscoveryKnowledge(query,context);
  if(discovery)return makeResult(discovery.layer,normalizeDanangDialect(query),discovery.answer,discovery.confidence,discovery);
  const learning=handleLearningRequest(query,context);
  const result = learning ?? adaptLearningResult(retrieveLegacyAnswer(query,context),query,context);
  if (!gradeOne || result.found || result.pendingTask) return result;
  const choices = context.station
    ? getGradeOneQuestions(context.station.id, context.hotspot?.id).slice(0, 2).map(({ label, query }) => ({ label, query }))
    : [];
  return {
    ...result,
    answer: choices.length
      ? 'Câu này mình chưa biết chắc.'
      : 'Câu này mình chưa biết chắc. Em chọn một trạm để khám phá hoặc hỏi mình điều khác nhé.',
    choices,
    canExpand: Boolean(context.station && choices.length),
  };
}
function retrieveLegacyAnswer(rawQuery:string, context:AssistantRetrievalContext={}):AssistantRetrievalResult {
  // Keep assessment protection ahead of composition and every retrieval layer.
  if(context.stage===2 && context.audience!=='teacher') return retrieveSingleAnswer(rawQuery,context);
  const query=rawQuery.trim().slice(0,context.audience==='teacher'?600:220);
  const q=normalizeForSearch(query);
  const named=topicCards(query);
  const previous=context.previousTopic || context.previousQuery;
  const previousCards=previous?topicCards(previous):[];
  // Short pronoun questions inherit only an unambiguous, supported topic.
  const inherited=!named.length && (followUpRequest(q)||/^(?:no|dieu do|cai do)\b/.test(q)) && previousCards.length===1 ? previousCards[0].card : undefined;
  const exampleCard=inherited || (named.length===1?named[0].card:undefined);
  if(exampleCard && /cho vi du|^vi du|de hieu|don gian|day the nao|day ra sao|ap dung|goi y/.test(q)) {
    return makeResult('common',normalizeDanangDialect(query),exampleCard.teachingExample,'high',{
      topic:exampleCard.term,sources:[exampleCard.source],followUp:exampleCard.followUp,
    });
  }
  if(questionIntent(query)==='comparison') {
    // A reviewed comparison card has priority; otherwise present the two reviewed definitions.
    const exact=knowledge.find(c=>[c.term,...c.aliases].some(t=>normalizeForSearch(t)===q));
    if(!exact && named.length===2) {
      return makeResult('common',normalizeDanangDialect(query),named.map(({card})=>`**${card.term}:** ${card.answer}`).join('\n\n'),'medium',{
        sources:[...new Map(named.map(({card})=>[card.source.url,card.source])).values()],
      });
    }
  }
  const resolved=inherited?`${inherited.term}: ${query}`:resolveLocalEducationFollowUp(query,previous);
  const result=retrieveSingleAnswer(resolved,context);
  if(result.found) result.topic=result.matchedTerm || (named.length===1?named[0].card.term:resolved!==query?resolved.split(':')[0]:undefined);
  return result;
}

/** Local retrieval only: no API key, per-account counter, or network inference. */
function retrieveSingleAnswer(rawQuery: string, context: AssistantRetrievalContext = {}): AssistantRetrievalResult {
  const teacher = context.audience === 'teacher';
  const query = resolveLocalEducationFollowUp(rawQuery.trim(), context.previousQuery).slice(0, teacher ? 600 : 220);
  // While taking a challenge, keep the student in the learning flow, not an answer service.
  if (!teacher && context.stage === 2 && query && !looksLikeHelpQuestion(query)) {
    return makeResult('help', normalizeDanangDialect(query),
      'Em thử quan sát kỹ hình và nhớ lại điều vừa khám phá nhé. Nếu còn phân vân, em có thể quay lại Chặng 1 để tìm chi tiết giúp mình lựa chọn. Mình sẽ không chọn đáp án thay em.', 'high');
  }
  const cleanQuery = query.replace(/^(?:cô|thầy|hãy|giúp tôi|giúp mình)\s+/i, '')
    .replace(/^(?:giải thích|giải nghĩa|nói rõ|cho ví dụ về)\s+(?:từ\s+)?/i, '')
    .replace(/(?:[,;]?\s*(?:giải thích|nói)\s+)?cho học sinh(?: tiểu học)?(?: lớp [1-5])?[^?]*\??$/i, '').trim();
  const q = normalizeForSearch(cleanQuery);
  const intent = questionIntent(cleanQuery);
  const candidates = knowledge.map(card => {
    const terms = [card.term, ...card.aliases];
    const exact = terms.some(t => normalizeForSearch(t) === q);
    const named = terms.some(t => (` ${q} `).includes(` ${normalizeForSearch(t)} `));
    const askedFact = terms.some(t => /nam nao|vat lieu|nguyen lieu|dong vat hay thuc vat/.test(normalizeForSearch(t)) && questionIntent(t) === intent && longTextScore(cleanQuery, t) >= 96 && (` ${q} `).includes(` ${normalizeForSearch(t).split(/ duoc | di tich | dong vat | vat lieu | nguyen lieu /)[0]} `));
    const supportedIntent=intent==='definition'||card.intents?.includes(intent);
    const namedSubject=card.subjects?.some(t=>(` ${q} `).includes(` ${normalizeForSearch(t)} `));
    return {card, score: exact ? 150 : askedFact ? 140 : named && supportedIntent ? (namedSubject?140:110) + Math.max(...terms.filter(t => (` ${q} `).includes(` ${normalizeForSearch(t)} `)).map(t=>words(t).length)) : 0};
  }).filter(item => item.score > 0).sort((a,b)=>b.score-a.score);
  const best = candidates[0]?.card;
  let result: AssistantRetrievalResult;
  if (best) {
    result = makeResult('common', normalizeDanangDialect(query), best.answer, 'high', {
      matchedEntryId: `expanded-${best.id}`, matchedTerm: best.term,
      sources: [best.source], teachingExample: teacher ? best.teachingExample : undefined,
      followUp: teacher ? best.followUp : undefined,
    });
  } else {
    const local = answerLocalEducationQuestion(cleanQuery, context.audience);
    if (local) return makeResult(local.found ? 'common' : 'unknown', normalizeDanangDialect(query), local.answer, local.found ? 'high' : 'low', { sources: local.sources });
    // A known subject with an unsupported requested fact must not fall through
    // to an incidental station passage mentioning the same noun.
    if(topicCards(cleanQuery).length && ['history','quantity','actor'].includes(intent)) {
      return makeResult('unknown',normalizeDanangDialect(query),
        'Mình biết chủ đề em hỏi, nhưng chưa biết chắc chi tiết này. Em muốn nghe một ví dụ về chủ đề đó không?','low');
    }
    const wantsExplanation = /^(?:(?:cô|thầy|hãy|giúp tôi|giúp mình)\s+)?(?:giải thích|giải nghĩa|cho ví dụ về)/i.test(query);
    const coreQuery = wantsExplanation && questionIntent(cleanQuery) === 'feature' ? `${cleanQuery} là gì?` : cleanQuery || query;
    result = retrieveCoreAnswer(coreQuery, context);
    if (result.matchedEntryId) {
      const entry = DANANG_ASSISTANT_LEXICON.find(e=>e.id===result.matchedEntryId);
      if(entry?.sourceUrl) result.sources=[{label:entry.sourceLabel || 'Tài liệu tham khảo',url:entry.sourceUrl}];
    }
    if (!result.sources && result.relatedStationTitle) result.sources=[{label:`Học liệu trong ứng dụng: ${result.relatedStationTitle}`}];
    const guide = guides.find(g=>g.stationId===(result.relatedStationId || context.station?.id));
    if (teacher && result.found && result.layer !== 'help' && guide) {
      result.teachingExample=guide.teachingActivity;
      result.followUp=guide.followUp;
    }
  }
  if(teacher && !result.found) result.answer='Tôi chưa có thông tin đủ rõ trong kho hiện tại để trả lời chính xác ý này. Thầy cô có thể nêu rõ thuật ngữ, địa danh hoặc đối chiếu thêm tài liệu gốc trước khi dùng để giảng nhé.';
  return result;
}

export function getDanangAssistantQuickPrompts(context: AssistantRetrievalContext = {}): string[] {
  if(context.audience !== 'teacher' && context.stage === 2) return ['Em nên quan sát gì?', 'Em ôn lại bài ở đâu?', 'Nếu phân vân thì làm gì?'];
  if(context.audience === 'teacher' && !context.station) return ['Di sản văn hóa phi vật thể là gì?', 'San hô là động vật hay thực vật?', 'Vòng tuần hoàn nước là gì?'];
  const hotspot = context.hotspot;
  if (hotspot) {
    const title = hotspot.titleVi.replace(/^\d+\.\s*/, '');
    return [
      `${title} là gì?`,
      'Nơi này có gì đặc biệt?',
      'Điều này liên quan gì đến bài học?',
    ];
  }

  const scope = stationScopeFromId(context.station?.id);
  const promptsByScope: Partial<Record<AssistantStationScope, string[]>> = {
    'bao-tang-da-nang': ['Hiện vật là gì?', 'Bảo tồn là gì?', 'Bài chòi là gì?'],
    'danh-nhan-xu-quang': ['Danh nhân là gì?', 'Duy Tân nghĩa là gì?', 'Phan Châu Trinh là ai?'],
    'thanh-dien-hai': ['Thành Điện Hải là gì?', 'Hào thành dùng để làm gì?', 'Nguyễn Tri Phương là ai?'],
    'ngu-hanh-son': ['Ngũ Hành Sơn có gì đặc biệt?', 'Ma nhai là gì?', 'Làng đá Non Nước là gì?'],
    'hoi-an': ['Hội An được UNESCO công nhận năm nào?', 'Chùa Cầu là gì?', 'Làng gốm Thanh Hà là gì?'],
  };

  if (!scope && context.station) {
    return context.station.hotspots.slice(0, 3).map(h => `${h.titleVi.replace(/^\d+\.\s*/, '')} có gì đặc biệt?`);
  }

  return (scope && promptsByScope[scope]) || [
    'Đà Nẵng có làng nghề gì?',
    'Trốn tìm có phải trò chơi dân gian không?',
    'Em nên làm gì để giữ gìn quê hương?',
  ];
}

export const DANANG_ASSISTANT_DEMO_STATIONS = DEMO_STATIONS;


