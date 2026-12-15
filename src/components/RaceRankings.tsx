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


function SkyRace({title,rows}:{title:string;rows:RacePlace[]}) {
  const stages=Array.from(new Set(rows.map(row=>row.rank))).map(rank=>({
    rank, runners:rows.filter(row=>row.rank===rank),
  }));
  return <section className="sky-race-board" aria-label={title}>
    <h3>{title}</h3>
    {stages.length===0?<p className="muted">선택한 기간의 순위가 아직 없습니다.</p>:<>
      <div className="sky-race-goal"><span aria-hidden="true">🏆</span> 결승점</div>
      <ol className="sky-race-path">
        {stages.map(({rank,runners},index)=><li key={rank} value={rank} className="sky-race-stage">
          <span className="sky-race-place">{rank}위</span>
          <div className="sky-race-runners">{runners.map((runner,offset)=><div key={runner.id} className="sky-race-character">
            <span className="sky-race-avatar" aria-hidden="true">{['🐇','🐿️','🦊','🐻','🐥','🐱'][(index+offset)%6]}</span>
            <strong>{runner.name}</strong>
          </div>)}</div>
        </li>)}
      </ol>
    </>}
  </section>;
}

const raceStyles=`
.sky-rank-content{min-width:0}
.sky-rank-header{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}
.sky-rank-header h2{margin:0}
.sky-rank-header button{flex-shrink:0}
.sky-rank-boards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:16px}
.sky-race-board{position:relative;overflow:hidden;min-width:0;padding:18px 12px;border:1px solid #bed3f5;border-radius:22px;background:radial-gradient(ellipse at 12% 12%,#fff9 0 7%,transparent 8%),radial-gradient(ellipse at 89% 36%,#fff9 0 8%,transparent 9%),linear-gradient(160deg,#eae2ff,#b7dfef 53%,#dff3de);color:#273961}
.sky-race-board h3{margin:0 0 10px;text-align:center}
.sky-race-goal{width:max-content;max-width:100%;margin:0 auto;padding:6px 14px;border-radius:100px;background:#fff1bb;color:#674a0a;font-weight:800;box-shadow:0 3px 0 #bd953d55}
.sky-race-path{position:relative;list-style:none;padding:8px 0 0;margin:0;display:grid;gap:10px}
.sky-race-path::before{content:"";position:absolute;top:2px;bottom:22px;left:50%;border-left:3px dotted #5e7caf91}
.sky-race-stage{z-index:0;position:relative;display:flex;justify-content:center;align-items:center;gap:8px;padding:3px 5px}
.sky-race-stage:nth-child(odd){padding-right:14%}
.sky-race-stage:nth-child(even){padding-left:14%}
.sky-race-place{flex:none;padding:4px 7px;border-radius:18px;background:#455983;color:white;font-weight:800;font-size:.78rem;white-space:nowrap}
.sky-race-stage:first-child .sky-race-place{background:#7a4b20}
.sky-race-runners{display:flex;justify-content:center;gap:6px;flex-wrap:wrap;min-width:0}
.sky-race-character{display:flex;align-items:center;gap:5px;min-width:0;max-width:100%;padding:5px 10px 5px 6px;border-radius:32px;background:#fff;box-shadow:0 3px 0 #7599c947}
.sky-race-character strong{overflow-wrap:anywhere;font-size:.85rem}
.sky-race-avatar{font-size:1.25rem;line-height:1;animation:sky-race-hop .5s ease-out both}
@keyframes sky-race-hop{0%{transform:translateY(3px)}60%{transform:translateY(-4px)}100%{transform:translateY(0)}}
@media(prefers-reduced-motion:reduce){.sky-race-avatar{animation:none}}
`;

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
  const [showStats,setShowStats]=useState(false);
  const View=showStats?RankChart:SkyRace;
  return <section ref={panel} className="card ranking-race sky-rank-content" aria-label="하늘 랭킹">
    <style>{raceStyles}</style>
    <div className="sky-rank-header">
      <h2>{showStats?'하늘 랭킹 통계':'하늘 랭킹'}</h2>
      <button type="button" className="button secondary small" aria-expanded={showStats} onClick={()=>setShowStats(current=>!current)}>
        {showStats?'게임 화면 보기':'통계 보기'}
      </button>
    </div>
    <div className="tabs" aria-label="순위 종류">
      {([['all','전체'],['teams','팀별'],['people','개인별']] as const).map(([id,label])=>
        <button type="button" key={id} className={category===id?'selected':''} aria-pressed={category===id}
          onClick={()=>setCategory(id)}>{label}</button>)}
    </div>
    <div className={showStats?undefined:'sky-rank-boards'}>
      {category!=='people'&&<View title="팀 순위" rows={data.teams}/>}
      {category!=='teams'&&<View title="개인 순위" rows={data.people}/>}
    </div>
  </section>;
}
