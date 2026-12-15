import type {PassageRange} from './scripture-catalog';

export type MapPlace = {name:string;lat:number;lon:number;verses?:number[];uncertain?:boolean;note?:string};
const alternateNames:Record<string,string[]> = {
  '베데스다 못':['베데스다'], 바빌론:['바벨론'], 이집트:['애굽'], 다마스쿠스:['다메섹'],
  '갈릴리 호수':['갈릴리 바다','디베랴 바다','게네사렛 호수'],
  요단강:['요단 강','요단'], 몰타:['멜리데'], 니느웨:['니네베'], 수사:['수산'],
  '시내산':['시내 산'], 에돔:['에서의 땅'], '홍해':['홍해 바다'],
};

export function passagePlaces(range:PassageRange,chapterPlaces:MapPlace[]) {
  const linked=passageBackground(range)?.places??[];
  const direct=chapterPlaces.flatMap(place=>{
    const verses=place.verses?.filter(verse=>verse>=range.first&&verse<=range.last)??[];
    return verses.length?[{...place,verses}]:[];
  });
  return [
    ...linked.map(place=>({...place,verses:place.verses??direct.find(item=>item.name===place.name)?.verses})),
    ...direct.filter(place=>!linked.some(item=>item.name===place.name)),
  ];
}

export function findPlaceMentions(text:string,verse:number,places:MapPlace[]) {
  const names=new Map<string,MapPlace|null>();
  for(const place of places) {
    if(!place.verses?.includes(verse))continue;
    for(const name of [place.name,...(alternateNames[place.name]??[])]) {
      if(!/[가-힣]/.test(name))continue;
      names.set(name,names.has(name)?null:place);
    }
  }
  const terms=[...names.keys()].filter(name=>names.get(name)).sort((a,b)=>b.length-a.length);
  if(!terms.length)return [];
  const pattern=new RegExp('(?<![가-힣])(?:'+terms.map(name=>name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','g');
  return [...text.matchAll(pattern)].map(match=>({index:match.index,text:match[0],place:names.get(match[0])!}));
}
const point=(name:string,lat:number,lon:number,note:string):MapPlace=>({name,lat,lon,note});

const jerusalem=point('예루살렘',31.778,35.235,'요한복음 5장은 예수님이 유대인의 명절에 이곳에 오시는 장면으로 시작합니다.');
const bethesda=point('베데스다 못',31.7816,35.2352,'예수님이 오랫동안 병을 앓던 사람을 만나신 곳입니다. 표시는 전통적으로 비정되는 유적입니다.');
const babylon=point('바빌론',32.542,44.421,'이사야 40–55장을 읽을 때 참고하는 유다 백성의 포로기 배경입니다.');
const galilee=point('갈릴리 호수',32.82,35.59,'복음서에 나오는 예수님의 갈릴리 사역을 살펴볼 수 있는 지역입니다.');
const capernaum=point('가버나움',32.881,35.575,'마태복음 11:23에 언급되는 마을입니다. 28–30절의 정확한 발화 장소는 기록되지 않습니다.');
const nazareth=point('나사렛',32.70,35.30,'예수님이 자라신 곳으로 복음서에 나옵니다.');
const rome=point('로마',41.89,12.49,'사도행전 28장에서 바울이 로마에 도착합니다.');
const malta=point('몰타',35.90,14.45,'사도행전 28장에서 배가 난파된 뒤 일행이 머문 섬입니다. 표시는 섬의 중심 부근입니다.');
const maps='https://bible.bskorea.or.kr/resources/study/nkt_maps';
export const mapGuides=[
  {name:'예수님 시대의 예루살렘',places:[jerusalem,bethesda],source:maps+'/kidron_valley_nkt_m2'},
  {name:'예수님의 갈릴리 사역',places:[nazareth,galilee,capernaum],source:maps},
  {name:'바빌론 포로기',places:[jerusalem,babylon],source:'https://bible.bskorea.or.kr/resources/study/nkt_intro/isa'},
  {name:'바울의 로마 여행',places:[malta,rome],source:maps},
];

export function passageBackground(range:PassageRange) {
  const {book,chapter,first,last}=range;
  if(book==='JHN'&&chapter===5&&first<=9&&last>=2) {
    const related:MapPlace[]=[];
    if(first<=2&&last>=2)related.push({...bethesda,verses:[2]},{...jerusalem,verses:[2]});
    else related.push(bethesda,jerusalem);
    return {places:related,detail:'요한복음 5:1–9의 사건 배경',source:mapGuides[0]!.source};
  }
  if(book==='MAT'&&chapter===11&&first<=30&&last>=28) {
    return {places:[capernaum,galilee],detail:'마태복음 11장의 주변 배경',source:maps};
  }
  if(book==='ISA'&&chapter===41&&first<=14&&last>=10) {
    return {places:[babylon],detail:'이사야 40–55장의 역사적 배경',source:mapGuides[2]!.source};
  }
}
