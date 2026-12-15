'use client';

import {Fragment,useEffect,useId,useState} from 'react';
import passages from '../lib/scripture-passages.json';
import {bibleUrl} from '../lib/domain';
import TodaySermon from './TodaySermon';
import ScriptureStudy from './ScriptureStudy';
import ScriptureMap from './ScriptureMap';
import {books,bookByCode,overlaps,parsePassage,passageSource,type PassageRange,type Verse} from '../lib/scripture-catalog';
import type {Sermon} from '../lib/church-sermons';
import {findPlaceMentions,passagePlaces,type MapPlace} from '../lib/scripture-geography';

export function ScripturePassage({reference,summary}:{reference:string;summary?:string}) {
  const passage=passages.find(item=>item.reference===reference);
  return <>
    <h3>{reference}</h3>
    {passage?<blockquote className="verse" style={{margin:'12px 0'}}>
      {passage.verses.map(verse=><p key={verse.number}><sup>{verse.number}</sup> {verse.text}</p>)}
      <cite><a href={passage.source} target="_blank" rel="noopener noreferrer">한국어 성경 1910년판 · eBible.org</a></cite>
    </blockquote>:<><p>{summary}</p><a href={bibleUrl} target="_blank" rel="noopener noreferrer">공식 성경에서 본문 읽기</a></>}
    <TodaySermon key={reference} reference={reference}/>
  </>;
}

export default function ScriptureLibrary({today}:{today:string}) {
  const todayRange=parsePassage(today);
  const [range,setRange]=useState<PassageRange>(()=>todayRange??{book:'GEN',chapter:1,first:1,last:31});
  const {book,chapter,first,last}=range;
  const selectedBook=bookByCode(book)!;
  const verseCount=selectedBook.chapters[chapter-1]!;
  const source=passageSource(book,chapter);
  const reference=selectedBook.name+' '+chapter+':'+first+(last===first?'':'–'+last);
  const study=passages.find(item=>{
    const studyRange=parsePassage(item.reference);
    return studyRange&&overlaps(studyRange,range);
  });
  const localPassage=study?.reference===reference?study:undefined;
  const [result,setResult]=useState<{key:string;verses?:Verse[]}>();
  const [matched,setMatched]=useState<{key:string;sermon:Sermon}>();
  const [retry,setRetry]=useState(0);
  const [geography,setGeography]=useState<{key:string;places:MapPlace[];failed?:boolean}>();
  const [mapFocus,setMapFocus]=useState<{query:string;place:MapPlace;revision:number}>();
  const mapId=useId();
  const chapterKey=book+':'+chapter;
  const query=new URLSearchParams({book,chapter:String(chapter),first:String(first),last:String(last)}).toString();

  useEffect(()=>{
    const controller=new AbortController();
    const params=new URLSearchParams({book,chapter:String(chapter)});
    fetch('/api/scripture-places?'+params,{signal:controller.signal}).then(async response=>{
      if(!response.ok)throw new Error('Geography unavailable');
      const data=await response.json() as {places:MapPlace[]};
      if(!controller.signal.aborted)setGeography({key:chapterKey,places:data.places});
    }).catch(()=>{if(!controller.signal.aborted)setGeography({key:chapterKey,places:[],failed:true});});
    return ()=>controller.abort();
  },[book,chapter,chapterKey]);

  useEffect(()=>{
    const controller=new AbortController();
    const endpoint='/api/scripture?'+query;
    if(!localPassage) {
      fetch(endpoint,{signal:controller.signal})
        .then(async response=>{
          if(!response.ok)throw new Error();
          const data=await response.json() as {verses:Verse[]};
          if(!controller.signal.aborted)setResult({key:query,verses:data.verses});
        })
        .catch(()=>{if(!controller.signal.aborted)setResult({key:query});});
    }
    if(!study) {
      fetch(endpoint+'&part=sermon',{signal:controller.signal})
        .then(async response=>{
          if(!response.ok)return;
          const data=await response.json() as {sermon?:Sermon};
          if(data.sermon&&!controller.signal.aborted)setMatched({key:query,sermon:data.sermon});
        }).catch(()=>{});
    }
    return ()=>controller.abort();
  },[query,localPassage,study,retry]);

  const current=result?.key===query?result:undefined;
  const verses=localPassage?.verses??current?.verses;
  const chapterGeography=geography?.key===chapterKey?geography:undefined;
  const locations=passagePlaces(range,chapterGeography?.places??[]);
  const focus=mapFocus?.query===query?mapFocus:undefined;
  function showPlace(place:MapPlace) {
    setMapFocus(current=>({query,place,revision:(current?.revision??0)+1}));
    requestAnimationFrame(()=>{
      const map=document.getElementById(mapId);
      const bounds=map?.getBoundingClientRect();
      if(bounds&&(window.matchMedia('(max-width: 740px)').matches||bounds.top<65||bounds.top>window.innerHeight-90)) {
        map?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      }
    });
  }
  const sermon=matched?.key===query?matched.sermon:undefined;
  const numbers=(start:number,end:number)=>Array.from({length:end-start+1},(_,index)=>start+index)
    .map(value=><option key={value} value={value}>{value}</option>);
  function selectChapter(code:string,number:number) {
    const count=bookByCode(code)?.chapters[number-1];
    if(count)setRange({book:code,chapter:number,first:1,last:count});
  }

  return <>
    <div className="scripture-controls">
      <label className="field">성경 책<select value={book} onChange={event=>selectChapter(event.target.value,1)}>
        <optgroup label="구약">{books.slice(0,39).map(item=><option key={item.code} value={item.code}>{item.name}</option>)}</optgroup>
        <optgroup label="신약">{books.slice(39).map(item=><option key={item.code} value={item.code}>{item.name}</option>)}</optgroup>
      </select></label>
      <label className="field">장<select value={chapter} onChange={event=>selectChapter(book,Number(event.target.value))}>{numbers(1,selectedBook.chapters.length)}</select></label>
      <label className="field">시작 절<select value={first} onChange={event=>{
        const value=Number(event.target.value);
        setRange({...range,first:value,last:Math.max(value,last)});
      }}>{numbers(1,verseCount)}</select></label>
      <label className="field">끝 절<select value={last} onChange={event=>setRange({...range,last:Number(event.target.value)})}>{numbers(first,verseCount)}</select></label>
    </div>
    {todayRange&&<button type="button" className="btn secondary" onClick={()=>setRange(todayRange)}>오늘의 말씀으로 돌아가기</button>}
    <div className="scripture-reader">
      <div>
        <h3>{reference}</h3>
        {verses?<blockquote className="verse" style={{margin:'12px 0'}}>
          {verses.map(verse=>{
            const mentions=findPlaceMentions(verse.text,verse.number,locations);
            let end=0;
            return <p key={verse.number}><sup>{verse.number}</sup>{' '}
              {mentions.map(mention=>{
                const before=verse.text.slice(end,mention.index);
                end=mention.index+mention.text.length;
                return <Fragment key={mention.index}>{before}<button type="button" className="scripture-place-link"
                  aria-label={mention.text+' 지도에서 보기'} aria-controls={mapId} onClick={()=>showPlace(mention.place)}>{mention.text}</button></Fragment>;
              })}
              {verse.text.slice(end)}
            </p>;
          })}
          <cite><a href={source+'#V'+first} target="_blank" rel="noopener noreferrer">한국어 성경 1910년판 · eBible.org</a></cite>
        </blockquote>:current?<div role="alert">
          <p>본문을 불러오지 못했습니다.</p>
          <button type="button" onClick={()=>{setResult(undefined);setRetry(value=>value+1);}}>다시 시도</button>
          {' '}<a href={source+'#V'+first} target="_blank" rel="noopener noreferrer">공개 성경 원문에서 읽기</a>
        </div>:<p role="status">본문을 불러오는 중입니다.</p>}
        <TodaySermon key={query+(sermon?.id??'')} reference={study?.reference??reference} matched={sermon}/>
      </div>
      <div className="scripture-companion">
        <ScriptureMap key={query+':'+(focus?.revision??0)} range={range} passageLocations={locations}
          status={!chapterGeography?'loading':chapterGeography.failed?'failed':'ready'} initialPlace={focus?.place} mapId={mapId}/>
        <ScriptureStudy reference={study?.reference??reference}/>
      </div>
    </div>
  </>;
}
