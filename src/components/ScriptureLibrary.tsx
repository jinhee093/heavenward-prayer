'use client';

import {useState} from 'react';
import passages from '../lib/scripture-passages.json';
import {bibleUrl} from '../lib/domain';
import TodaySermon from './TodaySermon';
import ScriptureStudy from './ScriptureStudy';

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
  const [selection,setSelection]=useState('');
  const reference=passages.find(item=>item.reference===selection)?.reference
    ?? passages.find(item=>item.reference===today)?.reference ?? passages[0]?.reference;
  if(!reference)return null;
  return <>
    <div className="field">
      <label>성경 구절 선택<select value={reference} onChange={event=>setSelection(event.target.value)}>
        {passages.map(item=><option key={item.reference} value={item.reference}>{item.reference}{item.reference===today?' · 오늘의 말씀':''}</option>)}
      </select></label>
    </div>
    <div className="scripture-reader"><div><ScripturePassage reference={reference}/></div><ScriptureStudy reference={reference}/></div>
  </>;
}
