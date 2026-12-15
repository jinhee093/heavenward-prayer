'use client';

import {useEffect,useState} from 'react';
import type {PassageRange} from '../lib/scripture-catalog';
import {mapGuides,passageBackground,type MapPlace} from '../lib/scripture-geography';

const tileSize=256;
const width=480,height=288;
function world(lat:number,lon:number,zoom:number) {
  const span=tileSize*2**zoom;
  const angle=lat*Math.PI/180;
  return {x:(lon+180)/360*span,y:(1-Math.asinh(Math.tan(angle))/Math.PI)/2*span};
}

function MapView({places,selected,zoom,onSelect}:{places:MapPlace[];selected:number;zoom:number;onSelect:(index:number)=>void}) {
  const place=places[selected]!;
  const center=world(place.lat,place.lon,zoom);
  const left=center.x-width/2,top=center.y-height/2;
  const tiles=[];
  const count=2**zoom;
  for(let row=Math.max(0,Math.floor(top/tileSize));row<Math.min(count,Math.ceil((top+height)/tileSize));row++) {
    for(let column=Math.floor(left/tileSize);column<Math.ceil((left+width)/tileSize);column++) {
      const x=((column%count)+count)%count;
      tiles.push(<img key={zoom+':'+column+':'+row} src={'https://tile.openstreetmap.org/'+zoom+'/'+x+'/'+row+'.png'} alt="" loading="lazy" draggable={false}
        style={{left:(column*tileSize-left)/width*100+'%',top:(row*tileSize-top)/height*100+'%',width:tileSize/width*100+'%',height:tileSize/height*100+'%'}}/>);
    }
  }
  return <div className="bible-map-canvas" aria-label="성경 지명 지도">
    <div className="bible-map-tiles" key={selected+':'+zoom}>{tiles}</div>
    {places.map((pin,index)=>{
      const position=world(pin.lat,pin.lon,zoom);
      const x=(position.x-left)/width*100,y=(position.y-top)/height*100;
      if(x<7||x>93||y<8||y>85)return null;
      return <button key={index} type="button" className="bible-map-pin" aria-label={pin.name} aria-pressed={index===selected}
        style={{left:x+'%',top:y+'%'}} onClick={()=>onSelect(index)}><span>{index+1}</span>{index===selected&&<strong>{pin.name}</strong>}</button>;
    })}
    <a className="bible-map-attribution" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a>
  </div>;
}

export default function ScriptureMap({range}:{range:PassageRange}) {
  const {book,chapter,first,last}=range;
  const chapterKey=book+':'+chapter;
  const background=passageBackground(range);
  const [result,setResult]=useState<{key:string;places:MapPlace[];failed?:boolean}>();
  const [guide,setGuide]=useState(-1);
  const [selection,setSelection]=useState({key:'',index:0,zoom:9});
  useEffect(()=>{
    const controller=new AbortController();
    const params=new URLSearchParams({book,chapter:String(chapter)});
    fetch('/api/scripture-places?'+params,{signal:controller.signal}).then(async response=>{
      if(!response.ok)throw new Error();
      const data=await response.json() as {places:MapPlace[]};
      if(!controller.signal.aborted)setResult({key:chapterKey,places:data.places});
    }).catch(()=>{if(!controller.signal.aborted)setResult({key:chapterKey,places:[],failed:true});});
    return ()=>controller.abort();
  },[book,chapter,chapterKey]);

  const current=result?.key===chapterKey?result:undefined;
  const direct=current?.places.flatMap(place=>{
    const verses=place.verses?.filter(verse=>verse>=first&&verse<=last)??[];
    return verses.length?[{...place,verses}]:[];
  })??[];
  const linked=background?.places??[];
  const contextualPlaces=linked.map(place=>({...place,verses:place.verses??direct.find(item=>item.name===place.name)?.verses}));
  const places=guide>=0?mapGuides[guide]!.places:[...contextualPlaces,...direct.filter(point=>!linked.some(item=>item.name===point.name))];
  const key=chapterKey+':'+first+':'+last+':'+guide;
  const index=selection.key===key?Math.min(selection.index,places.length-1):0;
  const zoom=selection.key===key?selection.zoom:(guide===0||(guide<0&&background?.source===mapGuides[0]!.source)?15:9);
  const place=places[index];
  const googleKey=process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY?.trim();
  const coordinates=place?place.lat+','+place.lon:undefined;
  const googleLink=coordinates?'https://www.google.com/maps/search/?'+new URLSearchParams({api:'1',query:coordinates}):undefined;
  const googleEmbed=coordinates&&googleKey?'https://www.google.com/maps/embed/v1/view?'+new URLSearchParams({
    key:googleKey,center:coordinates,zoom:String(zoom),language:'ko',
  }):undefined;
  const source=guide>=0?mapGuides[guide]!.source:background?.source;
  function selectPlace(next:number) {setSelection({key,index:next,zoom});}

  return <section className="scripture-study bible-map" aria-label="말씀 속 성경 지도">
    <h3>말씀 속 성경 지도</h3>
    <label className="field">지도 주제<select value={guide} onChange={event=>{setGuide(Number(event.target.value));setSelection({key:'',index:0,zoom:9});}}>
      <option value={-1}>선택한 말씀</option>
      {mapGuides.map((item,i)=><option key={item.name} value={i}>{item.name}</option>)}
    </select></label>
    {place?<><MapView places={places} selected={index} zoom={zoom} onSelect={selectPlace}/>
      <div className="bible-map-controls">
        {places.length>1&&<><button type="button" disabled={index===0} onClick={()=>selectPlace(index-1)}>이전 장소</button>
          <button type="button" disabled={index===places.length-1} onClick={()=>selectPlace(index+1)}>다음 장소</button></>}
        <button type="button" aria-label="지도 축소" disabled={zoom<=3} onClick={()=>setSelection({key,index,zoom:zoom-1})}>−</button>
        <button type="button" aria-label="지도 확대" disabled={zoom>=17} onClick={()=>setSelection({key,index,zoom:zoom+1})}>+</button>
      </div>
      <label className="field">장소<select value={index} onChange={event=>selectPlace(Number(event.target.value))}>
        {places.map((item,i)=><option key={i} value={i}>{item.name}</option>)}
      </select></label>
      <div className="bible-map-detail" aria-live="polite">
        <strong>{place.name}</strong>
        <small>{guide>=0?'주제 지도':place.verses?.length?'본문에 언급 · '+place.verses.join(', ')+'절':'본문의 역사·문맥 배경'}</small>
        {place.note&&<p>{place.note}</p>}
        {place.uncertain&&<p>여러 위치가 제안된 지명입니다. 지도에는 후보 한 곳을 표시합니다.</p>}
        {guide<0&&background&&<p>{background.detail}</p>}
      </div>
      <div className="bible-google-map">
        {googleEmbed&&<iframe src={googleEmbed} title={place.name+' Google 지도'} loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>}
        {googleLink&&<a className="button secondary small" href={googleLink} target="_blank" rel="noopener noreferrer">
          {place.name} · Google 지도에서 보기
        </a>}
      </div>
    </>:<p role="status">{!current?'본문에 연결된 장소를 찾는 중입니다.':current.failed?'자료를 불러오지 못했습니다. 지도 주제를 선택해 둘러보세요.':'선택한 범위에서 지도에 표시할 수 있는 지명을 찾지 못했습니다. 지도 주제를 선택해 둘러볼 수 있습니다.'}</p>}
    <p className="bible-map-sources">
      <a href={source??'https://bible.bskorea.or.kr/resources/study/nkt_maps'} target="_blank" rel="noopener noreferrer">대한성서공회 성경지도</a>
      {' · '}지명 자료 <a href="https://www.openbible.info/geo/" target="_blank" rel="noopener noreferrer">OpenBible.info</a>
      {' '}(<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>, 발췌·표기 변경)
    </p>
  </section>;
}
