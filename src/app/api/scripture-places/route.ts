import {bookByCode} from '../../../lib/scripture-catalog';
import {decodeText} from '../../../lib/church-sermons';
import type {MapPlace} from '../../../lib/scripture-geography';

const files='gen exod lev num deut josh judg ruth 1sam 2sam 1kgs 2kgs 1chr 2chr ezra neh esth job ps prov eccl song isa jer lam ezek dan hos joel amos obad jonah mic nah hab zeph hag zech mal matt mark luke john acts rom 1cor 2cor gal eph phil col 1thess 2thess 1tim 2tim titus - heb - 1pet 2pet - - - jude rev'.split(' ');
const codes='GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV'.split(' ');
const korean:Record<string,string>={Jerusalem:'예루살렘',Bethesda:'베데스다 못',Galilee:'갈릴리',Capernaum:'가버나움',Nazareth:'나사렛',Bethlehem:'베들레헴',Jericho:'여리고',Babylon:'바빌론',Rome:'로마',Malta:'몰타',Egypt:'이집트',Jordan:'요단강',Samaria:'사마리아','Sea of Galilee':'갈릴리 호수',Damascus:'다마스쿠스',Ephesus:'에베소',Corinth:'고린도',Cana:'가나',Judea:'유대',Israel:'이스라엘',Judah:'유다'};

export async function GET(request:Request) {
  const query=new URL(request.url).searchParams;
  const book=bookByCode(query.get('book')??'');
  const chapter=Number(query.get('chapter'));
  if(!book||!Number.isInteger(chapter)||!book.chapters[chapter-1])return Response.json({places:[]},{status:400});
  const file=files[codes.indexOf(book.code)];
  if(!file||file==='-')return Response.json({places:[]});

  try {
    const response=await fetch('https://a.openbible.info/geo/kmls/'+file+'.kml',{next:{revalidate:604800},signal:AbortSignal.timeout(5500)});
    if(!response.ok)throw new Error('Location source unavailable');
    const text=await response.text();
    const places:MapPlace[]=[];
    for(const folder of text.matchAll(/<Folder>\s*<name>([^<]+)<\/name>\s*<description>(.*?)<\/description>([\s\S]*?)<\/Folder>/gs)) {
      const verses=[...new Set([...folder[2]!.matchAll(/>(\d+):(\d+)<\/a>/g)].filter(ref=>Number(ref[1])===chapter).map(ref=>Number(ref[2])))];
      if(!verses.length)continue;
      const points=new Map<string,[number,number]>();
      for(const match of folder[3]!.matchAll(/<Point>\s*<coordinates>\s*(-?[\d.]+),(-?[\d.]+)(?:,[\d.]+)?\s*<\/coordinates>\s*<\/Point>/g)) {
        const lon=Number(match[1]), lat=Number(match[2]);
        if(Number.isFinite(lat)&&Math.abs(lat)<=85&&Number.isFinite(lon)&&Math.abs(lon)<=180)points.set(lon+','+lat,[lat,lon]);
      }
      const coordinates=points.values().next().value;
      if(!coordinates)continue;
      const label=decodeText(folder[1]!);
      const name=korean[label]??korean[label.replace(/ \d+$/,'')]??label;
      places.push({name,lat:coordinates[0],lon:coordinates[1],verses,uncertain:points.size>1});
    }
    return Response.json({places});
  } catch {
    return Response.json({places:[]},{status:502});
  }
}
