'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

export type RacePlace={id:string;name:string;rank:number};
export type RaceData={teams:RacePlace[];people:RacePlace[]};

function RankChart({title,rows}:{title:string;rows:RacePlace[]}) {
  const [hidden,setHidden]=useState<string[]>([]);
  const lastRank=rows.reduce((max,row)=>Math.max(max,row.rank),1);
  const visible=rows.filter(row=>!hidden.includes(row.id));
  const position=(rank:number)=>lastRank===1?94:12+82*(lastRank-rank)/(lastRank-1);
  const ticks=[...new Set([lastRank,Math.ceil(lastRank/2),1])];
  return <section aria-label={title}>
    <h3>{title}</h3>
    {rows.length===0?<p className="muted">선택한 기간의 순위가 아직 없습니다.</p>:<>
      <fieldset className="score-compare" style={{border:0,padding:0}}>
        <legend>그래프 대상</legend>
        <label><input type="checkbox" checked={visible.length===rows.length} onChange={event=>
          setHidden(event.target.checked?[]:rows.map(row=>row.id))}/> 모두 선택</label>
        {rows.map(row=><label key={row.id}><input type="checkbox" checked={!hidden.includes(row.id)}
          onChange={event=>setHidden(previous=>event.target.checked?previous.filter(id=>id!==row.id):[...previous,row.id])}/>{row.name}</label>)}
      </fieldset>
      {visible.length===0?<p className="muted">그래프에 표시할 대상을 선택해 주세요.</p>:<figure aria-label={title+' 막대그래프'} style={{margin:'12px 0 20px'}}>
        <div className="race-lane" aria-hidden="true">
          <span/><strong>순위</strong>
          <div style={{position:'relative',height:24,color:'#3c4d76',fontSize:'0.8rem'}}>
            {ticks.map(rank=><span key={rank} style={{position:'absolute',left:position(rank)+'%',transform:'translateX(-50%)'}}>{rank}위</span>)}
          </div>
        </div>
        <ol className="race-lanes" style={{marginTop:0}}>
          {visible.map((row,index)=><li key={row.id} className="race-lane" value={row.rank}>
            <span className="race-place">{row.rank}위</span><strong>{row.name}</strong>
            <div className="race-track" aria-hidden="true">
              {ticks.map(rank=><span key={rank} style={{position:'absolute',left:position(rank)+'%',height:'100%',borderLeft:'1px dashed #acbad6'}}/>)}
              <span style={{position:'absolute',left:0,top:9,bottom:9,width:position(row.rank)+'%',borderRadius:20,
                background:index%2===0?'#889ee4':'#8bcbb9'}}/>
              <span className="race-runner" style={{left:position(row.rank)+'%'}}>{['🐇','🐿️','🦊','🐻','🐥','🐱'][index%6]}</span>
            </div>
          </li>)}
        </ol>
        <figcaption className="muted">막대가 오른쪽에 가까울수록 높은 순위입니다.</figcaption>
      </figure>}
    </>}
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
      <div><h2>하늘 랭킹</h2><p>같은 순위의 막대는 같은 위치에 표시돼요.</p></div>
      <div className="tabs" aria-label="순위 종류">
        {([['all','전체'],['teams','팀별'],['people','개인별']] as const).map(([id,label])=>
          <button key={id} className={category===id?'selected':''} aria-pressed={category===id}
            onClick={()=>setCategory(id)}>{label}</button>)}
      </div>
    </div>
    {category!=='people'&&<RankChart title="팀 순위" rows={data.teams}/>}
    {category!=='teams'&&<RankChart title="개인 순위" rows={data.people}/>}
  </section>;
}
