import {bookByCode,passageSource,type PassageRange,type Verse} from '../../../lib/scripture-catalog';
import {decodeText,extractSermons,sermonOverlaps} from '../../../lib/church-sermons';

async function getSermon(range:PassageRange) {
  try {
    const response=await fetch('https://www.msvch.org/sermons',{next:{revalidate:3600},signal:AbortSignal.timeout(4500)});
    if(response.ok)return extractSermons(await response.text()).find(item=>sermonOverlaps(item,range));
  } catch {
    // A church archive outage should never prevent Bible reading.
  }
}

export async function GET(request:Request) {
  const query=new URL(request.url).searchParams;
  const book=bookByCode(query.get('book')??'');
  const chapter=Number(query.get('chapter'));
  const count=book?.chapters[chapter-1];
  const first=Number(query.get('first')??1),last=Number(query.get('last')??count);
  if(!book||!count||![chapter,first,last].every(Number.isInteger)||first<1||last<first||last>count) {
    return Response.json({error:'유효한 성경 구절을 선택해 주세요.'},{status:400});
  }
  const source=passageSource(book.code,chapter);
  try {
    if(query.get('part')==='sermon') {
      const sermon=await getSermon({book:book.code,chapter,first,last});
      return Response.json({sermon});
    }
    const response=await fetch(source,{next:{revalidate:86400},signal:AbortSignal.timeout(6500)});
    if(!response.ok)throw new Error('Scripture source unavailable');
    const html=await response.text();
    const anchors=[...html.matchAll(/<span class="verse" id="V(\d+)">[^<]*<\/span>/g)];
    const verses:Verse[]=anchors.flatMap((anchor,index)=>{
      const number=Number(anchor[1]);
      if(number<first||number>last)return [];
      const raw=html.slice(anchor.index+anchor[0].length,anchors[index+1]?.index??html.indexOf('</div>',anchor.index));
      const text=decodeText(raw.replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').trim();
      return [{number,text}];
    });
    if(!verses.length)throw new Error('Scripture verses unavailable');
    return Response.json({verses,source});
  } catch {
    return Response.json({error:'본문을 불러오지 못했습니다. 다시 시도해 주세요.',source},{status:502});
  }
}
