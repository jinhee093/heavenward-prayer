'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

export type RacePlace={id:string;name:string;rank:number};
export type RaceData={teams:RacePlace[];people:RacePlace[]};

function Lanes({title,rows}:{title:string;rows:RacePlace[]}) {
  const lastRank=rows.reduce((max,row)=>Math.max(max,row.rank),1);
  return <section aria-label={title}>
    <h3>{title}</h3>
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
  const [category,setCategory]=useState<'all'|'teams'|'people'>('all');
  return <section ref={panel} className="card ranking-race" aria-label="하늘 랭킹">
    <div className="section-heading">
      <div><h2>하늘 랭킹</h2><p>같은 순위의 주자는 나란히 달려요.</p></div>
      <div className="tabs" aria-label="순위 종류">
        {([['all','전체'],['teams','팀별'],['people','개인별']] as const).map(([id,label])=>
          <button key={id} className={category===id?'selected':''} aria-pressed={category===id}
            onClick={()=>setCategory(id)}>{label}</button>)}
      </div>
    </div>
    {category!=='people'&&<Lanes title="팀 순위" rows={data.teams}/>}
    {category!=='teams'&&<Lanes title="개인 순위" rows={data.people}/>}
  </section>;
}
