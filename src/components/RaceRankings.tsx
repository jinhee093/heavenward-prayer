'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

export type RacePlace={id:string;name:string;rank:number};
export type RaceData={teams:RacePlace[];people:RacePlace[]};

export default function RaceRankings({data,live=false}:{data:RaceData;live?:boolean}) {
  const router=useRouter();
  const panel=useRef<HTMLElement>(null);
  useEffect(()=>{
    if(!live)return;
    const id=window.setInterval(()=>{
      const bounds=panel.current?.getBoundingClientRect();
      if(document.visibilityState==='visible'&&bounds&&bounds.bottom>0&&bounds.top<window.innerHeight)router.refresh();
    },10_000);
    return ()=>window.clearInterval(id);
  },[live,router]);
  const [category,setCategory]=useState<'teams'|'people'>('teams');
  const rows=data[category];
  const lastRank=rows.reduce((max,row)=>Math.max(max,row.rank),1);
  return <section ref={panel} className="card ranking-race" aria-label="하늘 랭킹">
    <div className="section-heading">
      <div><h2>하늘 랭킹</h2><p>같은 순위의 주자는 나란히 달려요.</p></div>
      <div className="tabs" aria-label="순위 종류">
        <button className={category==='teams'?'selected':''} aria-pressed={category==='teams'} onClick={()=>setCategory('teams')}>팀별</button>
        <button className={category==='people'?'selected':''} aria-pressed={category==='people'} onClick={()=>setCategory('people')}>개인별</button>
      </div>
    </div>
    {rows.length===0?<p className="muted">선택한 기간의 순위가 아직 없습니다.</p>:<ol className="race-lanes">
      {rows.map((row,index)=><li key={row.id} className="race-lane" value={row.rank}>
        <span className="race-place">{row.rank}위</span><strong>{row.name}</strong>
        <div className="race-track" aria-hidden="true">
          <span className="race-runner" style={{left:`${lastRank===1?90:12+78*(lastRank-row.rank)/(lastRank-1)}%`}}>
            {['🐇','🐿️','🦊','🐻','🐥','🐱'][index%6]}
          </span>
          <span className="race-finish">🏁</span>
        </div>
      </li>)}
    </ol>}
  </section>;
}
