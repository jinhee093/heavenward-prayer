export type Role = 'member' | 'leader' | 'church_admin';
export type Visibility = 'private' | 'church' | 'groups';
export type Status = 'pending' | 'completed' | 'rejected' | 'cancelled';
export type Topic = { id: string; label: string; terms: readonly string[]; references: readonly string[] };
export type GroupScore = { id: string; name: string; size: number; active: number; total: number };
export type RankedGroup = GroupScore & { rank: number; participation: number; average: number };
export type Mission = { id: string; title: string; description: string; icon: string; points: number; approval: boolean; completed: boolean; status: Status | null };
export type Person = { id: string; name: string; child: boolean; groups: string[]; points: number; rankOptIn: boolean };
export type Entry = { id: string; author: string; authorId: string; title: string; body: string; date: string; visibility: Visibility; groups: string[]; images: string[]; likes: number; liked: boolean; comments: { id: string; author: string; body: string }[] };
export type Sermon = { id: string; title: string; date: string; thumbnail: string; channelId: string; embeddable: boolean };
export type Campaign = { id: string; name: string; description: string; start: string; end: string; status: 'draft' | 'active' | 'ended' };
export const bibleUrl = 'https://bible.bskorea.or.kr/';
export const defaultChannel = 'https://www.youtube.com/@msvchphoto';

// 교회별로 각각 독립 소속 및 랭킹을 갖는 기본 선교회 조직 템플릿.
export const missionaryGroups = [
  ...Array.from({length:4},(_,i)=>({kind:'남선교회',name:`${i+1}남선교회`})),
  ...Array.from({length:8},(_,i)=>({kind:'여선교회',name:`${i+1}여선교회`})),
] as const;

// 2026년도 소그룹 명단 기준: 29·30목장은 제공 자료에 없음.
export const shepherdGroups = [
  ...Array.from({length:28},(_,i)=>({kind:'목장',name:`${i+1}목장`})),
  ...Array.from({length:4},(_,i)=>({kind:'목장',name:`${i+31}목장`})),
] as const;

export const topics: readonly Topic[] = [
  {id:'peace',label:'평안과 위로',terms:['불안','걱정','평안','두려','위로','마음','힘들'],references:['빌립보서 4:6–7','이사야 41:10','요한복음 14:27']},
  {id:'family',label:'가족과 사랑',terms:['가족','부모','자녀','아이','부부','사랑'],references:['에베소서 6:1–4','고린도전서 13:4–7','골로새서 3:12–14']},
  {id:'guidance',label:'인도하심',terms:['진로','미래','선택','결정','길','인도','직장'],references:['잠언 3:5–6','시편 32:8','야고보서 1:5']},
  {id:'gratitude',label:'감사',terms:['감사','은혜','축복','기쁨'],references:['데살로니가전서 5:16–18','시편 100:4–5']},
  {id:'healing',label:'회복과 소망',terms:['회복','아픔','건강','병','치유','슬픔','상처'],references:['시편 147:3','로마서 15:13','시편 34:18']},
  {id:'forgiveness',label:'용서와 화해',terms:['용서','미움','화해','갈등','회개'],references:['에베소서 4:31–32','마태복음 6:14–15']},
  {id:'faith',label:'믿음과 소망',terms:['믿음','소망','기도','신뢰','소망','기다리'],references:['히브리서 11:1','로마서 12:12','시편 62:5–8']},
];

export function matchTopics(prayer: string, catalog: readonly Topic[] = topics) {
  const input = prayer.normalize('NFKC').toLocaleLowerCase('ko-KR');
  return catalog.map(topic => ({topic,score:new Set(topic.terms.filter(term=>input.includes(term.normalize('NFKC').toLocaleLowerCase('ko-KR')))).size}))
    .filter(x=>x.score>0).sort((a,b)=>b.score-a.score || a.topic.id.localeCompare(b.topic.id)).slice(0,3);
}

export function rankGroups(groups: readonly GroupScore[]): RankedGroup[] {
  const sorted=groups.filter(g=>g.size>0).map(g=>({...g,participation:g.active/g.size*100,average:g.total/g.size}))
    .sort((a,b)=>b.active*a.size-a.active*b.size || b.total*a.size-a.total*b.size || a.id.localeCompare(b.id));
  let rank=0;
  return sorted.map((g,i)=>{const prev=sorted[i-1]; if(!prev || g.active*prev.size!==prev.active*g.size || g.total*prev.size!==prev.total*g.size) rank=i+1;return {...g,rank};});
}

export function koreanDate(date: Date = new Date()): string {
  const values=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
  return `${values.find(v=>v.type==='year')?.value}-${values.find(v=>v.type==='month')?.value}-${values.find(v=>v.type==='day')?.value}`;
}

export function activityKey(missionId:string,participantId:string,date:string):string {return `${missionId}:${participantId}:${date}`;}
