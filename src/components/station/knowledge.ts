import data from './knowledge.json';

type Card = {ref:string;q:string;a:string};
const cards:Record<string, Card> = data.cards;
const paths:Record<string,string[]> = data.paths;
export const sources:Record<string,string> = data.urls;

export function questionsFor(id:string):Card[] {
  return Object.prototype.hasOwnProperty.call(paths,id) ? paths[id].map(key=>cards[key]) : [];
}

export function sourceLabel(ref:string) {
  const locators=ref.split(',');
  const lines=locators.filter(n=>!sources[n]);
  const labels:string[]=[];
  if(lines.length) {
    const grades = new Set(lines.map(n=>1+[1061,2087,2679,3491].filter(start=>Number(n)>=start).length));
    labels.push('Tài liệu GDĐP lớp '+Array.from(grades).join(', ')+' · bản tổng hợp 5 khối, dòng '+lines.join(', '));
  }
  for (const n of locators) if(sources[n]) labels.push('Cổng du lịch Đà Nẵng · '+n);
  return labels.join(' • ');
}
