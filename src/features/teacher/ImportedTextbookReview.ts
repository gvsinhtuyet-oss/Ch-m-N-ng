import type { GddpRecord } from '../../services/GddpService';
import { matchGddpResources } from '../../services/GddpResourceMatcher';
import type { Station } from '../../types';
import { lessonNumber, lessonTitle, stationTextbookSuggestions, subjectKey, words } from './StationTextbookSuggestions';

const meaningful = (value: string) => new Set(value.split(' ').filter(word =>
  word.length > 1 && !['bai','cua','cac','nhung','ve','trong','va'].includes(word)));

const textbookLessons = [...new Map(stationTextbookSuggestions.map(item => [
  item.subject + '|' + item.lesson,
  { id: item.subject + '|' + item.lesson, subject: item.subject, lesson: item.lesson, source: item.source },
])).values()];
type TextbookLesson = typeof textbookLessons[number];

export function reviewImportedLesson(record: GddpRecord) {
  const title = lessonTitle(record.lesson);
  const number = lessonNumber(record.lesson);
  const candidates = textbookLessons.filter(item => record.grade === 2
    && subjectKey(item.subject) === subjectKey(record.subject));
  const exact = candidates.filter(item => !!title && lessonTitle(item.lesson) === title);
  if (exact.length === 1 && (!number || lessonNumber(exact[0].lesson) === number)) {
    return { status: 'matched' as const, lessons: exact };
  }

  const tokens = meaningful(title);
  const plausible = candidates.filter(item => {
    if (number && lessonNumber(item.lesson) === number) return true;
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
    const station = stations.find(candidate => candidate.grade === record.grade && candidate.id === item.stationId);
    const hotspot = station?.hotspots.find(point => point.id === item.hotspotId);
    if (!station || !hotspot?.image?.trim() || !hotspot.narrationVi?.trim()) return [];
    const byLesson = lesson?.id === item.subject+'|'+item.lesson;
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
