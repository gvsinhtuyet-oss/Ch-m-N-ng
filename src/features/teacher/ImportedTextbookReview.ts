import type { GddpRecord } from '../../services/GddpService';
import { matchGddpResources } from '../../services/GddpResourceMatcher';
import type { Station } from '../../types';
import { lessonNumber, lessonTitle, stationTextbookSuggestions, subjectKey, words } from './StationTextbookSuggestions';

const meaningful = (value: string) => new Set(value.split(' ').filter(word =>
  word.length > 1 && !['bai','cua','cac','nhung','ve','trong','va'].includes(word)));

const textbookLessons = [...new Map(stationTextbookSuggestions.map(item => [
  item.grade + '|' + item.subject + '|' + item.lesson,
  { id: item.grade + '|' + item.subject + '|' + item.lesson, grade: item.grade, subject: item.subject, lesson: item.lesson, source: item.source },
])).values()];
type TextbookLesson = typeof textbookLessons[number];

export function reviewImportedLesson(record: GddpRecord) {
  const title = lessonTitle(record.lesson);
  const number = lessonNumber(record.lesson);
  const candidates = textbookLessons.filter(item => record.grade === item.grade
    && subjectKey(item.subject) === subjectKey(record.subject));
  const exact = candidates.filter(item => !!title && lessonTitle(item.lesson) === title);
  if (exact.length === 1 && (!number || lessonNumber(exact[0].lesson) === number)) {
    return { status: 'matched' as const, lessons: exact };
  }

  const tokens = meaningful(title);
  const plausible = candidates.filter(item => {
    if (number && lessonNumber(item.lesson) === number && (!title || exact.length>0)) return true;
    if (tokens.size < 2) return false;
    const itemTokens = meaningful(lessonTitle(item.lesson));
    const shared = [...tokens].filter(token => itemTokens.has(token)).length;
    return shared >= 2 && shared / tokens.size >= 0.65 && shared / itemTokens.size >= 0.5;
  });
  const options = [...new Set([...exact, ...plausible])].slice(0, 3);
  return { status: options.length ? 'choose' as const : 'missing' as const, lessons: options };
}

const localTopics: Record<string,string> = {
  'g2-station-1': 'Làng nghề dệt chiếu',
  'g2-station-2': 'Biển, đảo và thiên nhiên',
  'g2-station-3': 'Nhân vật và di tích địa phương',
  'g2-station-4': 'Phố cổ và làng nghề Hội An',
  'g2-station-5': 'Lễ hội truyền thống',
};
const hotspotAliases: Record<string,RegExp> = {
  'g2s1-lang-chieu': /\b(cam ne|ban thach|lang chieu|lang nghe det chieu)\b/,
  'g2s1-gian-det': /\bgian det\b/,
  'g2s2-cu-lao': /\bcu lao cham\b/,
  'g2s2-son-tra': /\bson tra\b/,
  'g2s2-bao-ve': /\b(bao ve bien|giu gin moi truong bien)\b/,
  'g2s3-thoai': /\b(nguyen van thoai|thoai ngoc hau)\b/,
  'g2s3-nha-tho': /\btien hien lang an hai\b/,
  'hoi-an-pho-co': /\b(pho co hoi an|di san hoi an)\b/,
  'tdh-thanh-co': /\bthanh dien hai\b/,
  'g1-game-1': /\b(tro choi dan gian|bit mat bat de)\b/,
  'g1-stream-4': /\b(suoi tien|nhung dong suoi)\b/,
  'g1-food-2': /\b(mi quang|my quang)\b/,
  'g3-1-point-1': /\bmy khe\b/,
  'dn3-huynh-thuc-khang': /\bhoang dieu\b/,
  'g3-3-point-2': /\bco tu\b/,
  'g3-4-point-3': /\b(nuoc mam nam o|lang mam nam o)\b/,
  'g3-5-point-2': /\b(nghe dan thuyen thung|thung chai)\b/,
  'g4-station-2-textbook-point-6': /\b(di san my son|den thap my son|thanh dia my son)\b/,
  'g4-thu-bon-hon-kem-textbook-point-2': /\b(song thu bon|hon kem da dung)\b/,
  'g4-station-4-textbook-point-1': /\b(phuoc kieu|lang duc dong)\b/,
  'g5-ky-anh-me-nhu-textbook-point-6': /\b(dia dao ky anh|me nhu|dung si thanh khe)\b/,
  'g5-station-3-textbook-point-1': /\bba na\b/,
  'nghs-quan-the': /\bngu hanh son\b/,
  'g5-lua-ma-chau-textbook-point-3': /\b(lua ma chau|lang lua ma chau)\b/,
  'g5-station-5-textbook-point-2': /\bsam ngoc linh\b/,
};
const isGeneral = (content: string) => {
  const generalized = content.replace(/\b(?:chu de|bai)?\s*\d+\b/g, '').trim().replace(/\s+/g, ' ');
  return /^(?:(?:tim hieu|kham pha|gioi thieu|lien he) )?(?:que huong(?: em)?|dia phuong(?: em)?|gddp|giao duc dia phuong|da nang|canh dep que em)?$/.test(generalized);
};

export function reviewImportedResources(record: GddpRecord, stations: Station[], lesson?: TextbookLesson) {
  const direct = matchGddpResources({...record,lesson:'',resourceLinks:[]},stations);
  const content = words(record.content);
  const exactName = (title: string) => {
    const clean = lessonTitle(title);
    return clean.split(' ').length >= 2 && (' '+content+' ').includes(' '+clean+' ');
  };
  const curated = stationTextbookSuggestions.flatMap(item => {
    if(item.grade!==record.grade)return [];
    const station = stations.find(candidate => candidate.grade === record.grade && candidate.id === item.stationId);
    const hotspot = station?.hotspots.find(point => point.id === item.hotspotId);
    if (!station || !hotspot?.image?.trim() || !hotspot.narrationVi?.trim()) return [];
    const byLesson = lesson?.id === item.grade+'|'+item.subject+'|'+item.lesson;
    const byName = exactName(hotspot.titleVi) || hotspotAliases[hotspot.id]?.test(content);
    if (!byName && !(byLesson && isGeneral(content))) return [];
    return [{ station, hotspot, reason: byLesson ? item.reason : 'Tên điểm khám phá xuất hiện trong nội dung GDĐP',
      task: byLesson ? item.task : '' }];
  });
  const combined = [...curated, ...direct.map(item => ({...item,task:''}))];
  return combined.filter((item,index)=>combined.findIndex(other=>other.station.id===item.station.id&&other.hotspot.id===item.hotspot.id)===index)
    .slice(0,5).map(item=>({...item, key:item.station.id+':'+item.hotspot.id,
      theme:localTopics[item.station.id]||item.station.titleVi}));
}
