'use client';

import { useState } from 'react';
import { sermonForPassage } from '../lib/today-reading';

export default function TodaySermon({reference}:{reference:string}) {
  const sermon=sermonForPassage(reference);
  const [playing,setPlaying]=useState(false);
  if(!sermon)return null;
  const official='https://www.youtube.com/watch?v='+sermon.id;
  return <div className="today-sermon">
    <strong>명성비전교회 · 같은 본문 설교</strong>
    <p>{sermon.title}</p>
    {!playing?<button type="button" className="button secondary" onClick={()=>setPlaying(true)}>설교 영상 재생</button>:<>
      <iframe src={'https://www.youtube-nocookie.com/embed/'+sermon.id+'?autoplay=1'} title={sermon.title}
        allow="autoplay; encrypted-media; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>
      <p><a href={official} target="_blank" rel="noopener noreferrer">YouTube에서 열기</a></p>
    </>}
  </div>;
}
