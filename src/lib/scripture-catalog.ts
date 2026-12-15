import books from './scripture-index.json';

export {books};
export type PassageRange = {book:string;chapter:number;first:number;last:number};
export type Verse = {number:number;text:string};

export const bookByCode = (code:string) => books.find(book=>book.code===code);

export function passageSource(book:string,chapter:number) {
  return 'https://ebible.org/kor/'+book+String(chapter).padStart(book==='PSA'?3:2,'0')+'.htm';
}

export function overlaps(a:PassageRange,b:PassageRange) {
  return a.book===b.book && a.chapter===b.chapter && a.first<=b.last && b.first<=a.last;
}

export function parsePassage(reference:string):PassageRange|undefined {
  const match=reference.match(/^(.+?)\s*(\d+)\s*:\s*(\d+)(?:\s*[-–~〜∼]\s*(\d+))?$/);
  if(!match)return;
  const book=books.find(item=>item.name.replace(/\s/g,'')===match[1]?.replace(/\s/g,''));
  if(!book)return;
  const chapter=Number(match[2]), first=Number(match[3]), last=Number(match[4]??match[3]);
  if(first<1||last<first||last>(book.chapters[chapter-1]??0))return;
  return {book:book.code,chapter,first,last};
}
