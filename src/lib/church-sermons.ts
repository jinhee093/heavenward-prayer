import {books,parsePassage,type PassageRange} from './scripture-catalog';

export type Sermon = {id:string;title:string;range:PassageRange;endChapter:number};
const abbreviations='창 출 레 민 신 수 삿 룻 삼상 삼하 왕상 왕하 대상 대하 스 느 에 욥 시 잠 전 아 사 렘 애 겔 단 호 욜 암 옵 욘 미 나 합 습 학 슥 말 마 막 눅 요 행 롬 고전 고후 갈 엡 빌 골 살전 살후 딤전 딤후 딛 몬 히 약 벧전 벧후 요일 요이 요삼 유 계'.split(' ');

export function decodeText(value:string) {
  const entities:Record<string,string>={nbsp:' ',quot:'"',apos:"'",amp:'&',lt:'<',gt:'>'};
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(full,entity:string)=>{
    if(!entity.startsWith('#'))return entities[entity]??full;
    const code=entity[1]?.toLowerCase()==='x'?Number.parseInt(entity.slice(2),16):Number(entity.slice(1));
    return code<=0x10ffff?String.fromCodePoint(code):full;
  });
}

export function extractSermons(html:string):Sermon[] {
  const sermons:Sermon[]=[];
  for(const item of html.matchAll(/href="\/sermons\/([\w-]{11})"[^>]*>\s*<div[^>]*>\s*<img\s+alt="([^"]+)"/g)) {
    const title=decodeText(item[2]!);
    const reference=title.match(/\(\s*([가-힣0-9 ]+?)\s*(\d+)\s*:\s*(\d+)(?:\s*[-–~〜∼]\s*(?:(\d+)\s*:\s*)?(\d+))?\s*\)/);
    if(!reference)continue;
    const name=books[abbreviations.indexOf(reference[1]!.trim())]?.name??reference[1]!.trim();
    const start=parsePassage(name+' '+reference[2]+':'+reference[3]);
    const end=parsePassage(name+' '+(reference[4]??reference[2])+':'+(reference[5]??reference[3]));
    if(start&&end&&(end.chapter>start.chapter||(end.chapter===start.chapter&&end.last>=start.first))) {
      sermons.push({id:item[1]!,title,range:{...start,last:end.last},endChapter:end.chapter});
    }
  }
  return sermons;
}

export function sermonOverlaps(sermon:Sermon,selection:PassageRange) {
  const {range,endChapter}=sermon;
  return range.book===selection.book && selection.chapter>=range.chapter && selection.chapter<=endChapter
    && (selection.chapter!==range.chapter || selection.last>=range.first)
    && (selection.chapter!==endChapter || selection.first<=range.last);
}
