'use client';

import {useState} from 'react';
import {sermonForPassage} from '../lib/today-reading';

export default function TodaySermon({reference,matched}:{reference:string;matched?:{id:string;title:string}}) {
  const sermon=matched??sermonForPassage(reference);
  const [playing,setPlaying]=useState(false);
  if(!sermon)return null;
  const official='https://www.youtube.com/watch?v='+sermon.id;
  return <div className="today-sermon">
    <strong>명성비전교회 · 관련 본문 설교</strong>
    <p>{sermon.title}</p>
    {playing?<iframe src={'https://www.youtube-nocookie.com/embed/'+sermon.id+'?autoplay=1'} title={sermon.title}
      allow="autoplay; encrypted-media; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>:
      <button type="button" aria-label={sermon.title+' 설교 영상 재생'} onClick={()=>setPlaying(true)}
        style={{position:'relative',display:'block',padding:0,border:0,width:'100%',aspectRatio:'16/9',overflow:'hidden',borderRadius:8,background:'#192438',cursor:'pointer'}}>
        <img src={'https://i.ytimg.com/vi/'+sermon.id+'/hqdefault.jpg'} alt="" loading="lazy" width={480} height={360}
          style={{display:'block',width:'100%',height:'100%',objectFit:'cover'}}/>
        <span aria-hidden="true" style={{position:'absolute',left:'50%',top:'50%',transform:'translate(-50%,-50%)',
          background:'#cc1717',color:'white',padding:'8px 19px',borderRadius:12,fontSize:22}}>▶</span>
      </button>}
    <p><a href={official} target="_blank" rel="noopener noreferrer">YouTube에서 열기</a></p>
  </div>;
}
