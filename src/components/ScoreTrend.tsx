'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { scoreTrend, type DateRange, type ScoreData, type ScoreHistory } from '../lib/competition';

const number = new Intl.NumberFormat('ko-KR');
const colors = ['#3856ac','#9d3e76','#167159','#9b5220','#6353a1','#176784','#8d3f41','#3f6319'];
const top = 18;
const bottom = 170;

export default function ScoreTrend({ range, scores, history, live = false }: {
  range: DateRange; scores: ScoreData; history: ScoreHistory; live?: boolean;
}) {
  const router = useRouter();
  const container = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [selection, setSelection] = useState<string[] | 'all' | null>(null);
  const [hover, setHover] = useState<{id:string;day:string} | null>(null);
  const [detail, setDetail] = useState<{id:string;day:string} | null>(null);
  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => {
      const bounds = container.current?.getBoundingClientRect();
      if (document.visibilityState === 'visible' && bounds && bounds.bottom > 0 && bounds.top < window.innerHeight) router.refresh();
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [live, router]);

  const options = [
    ...scores.teams.map(team => ({ ...team, value:'team:'+team.id, kind:'team' as const })),
    ...scores.people.map(person => ({ ...person, value:'person:'+person.id, kind:'person' as const })),
  ];
  const chosen = selection === 'all' ? options.map(option=>option.value)
    : selection ?? options.slice(0,1).map(option=>option.value);
  const allSelected = options.length > 0 && options.every(option=>chosen.includes(option.value));
  const days = scoreTrend(range,[]);
  const lines = options.flatMap((option,index)=>{
    if(!chosen.includes(option.value))return [];
    const entries=option.kind==='team'?history.dailyTeams:history.dailyPeople;
    return [{...option,color:colors[index%colors.length]!,points:scoreTrend(range,entries.filter(row=>row.id===option.id))}];
  });
  const tooltipLine=lines.find(line=>line.value===hover?.id);
  const tooltip=tooltipLine?.points.find(p=>p.day===hover?.day);
  const detailLine=lines.find(line=>line.value===detail?.id);
  const detailPoint=detailLine?.points.find(p=>p.day===detail?.day);
  const breakdown = detailLine?.kind === 'team'
    ? history.dailyMembers.filter(row => row.teamId === detailLine.id && row.date === detail?.day)
      .map(row => ({ id: row.id, name: row.name, points: row.points }))
    : history.dailyPeople.filter(row => row.id === detailLine?.id && row.date === detail?.day)
      .reduce((rows, row) => {
        const item = rows.find(existing => existing.name === row.mission);
        if (item) item.points += row.points;
        else rows.push({ id: row.mission, name: row.mission, points: row.points });
        return rows;
      }, [] as { id: string; name: string; points: number }[]);

  const width = Math.max(340, days.length * 24 + 76);
  const max = lines.reduce((limit,line)=>Math.max(limit,...line.points.map(point=>point.total)),1);
  const x = (index: number) => days.length === 1 ? width / 2 : 50 + index * (width - 72) / (days.length - 1);
  const y = (total: number) => bottom - total / max * (bottom - top);
  const labels = Math.ceil(days.length / 7);
  const ticks = [...new Set([0, Math.round(max / 2), max])];

  function openDay(id:string,day:string) {
    setDetail({id,day});
    dialog.current?.showModal();
  }

  return <section ref={container} className="card score-trend" aria-label="누적 점수 추이">
    <div className="section-heading"><h3>누적 점수 비교</h3></div>
    {options.length===0?<p className="muted">선택한 기간에 표시할 팀 또는 개인 기록이 없습니다.</p>:<>
      <div className="score-compare">
        <label><input type="checkbox" checked={allSelected} onChange={event=>setSelection(event.target.checked?'all':[])}/> 전체</label>
        {(['team','person'] as const).map(kind=><fieldset key={kind}>
          <legend>{kind==='team'?'팀':'개인'}</legend>
          {options.map((option,index)=>option.kind===kind&&<label key={option.value}>
            <input type="checkbox" checked={chosen.includes(option.value)} onChange={event=>{
              setSelection(event.target.checked?[...chosen,option.value]:chosen.filter(id=>id!==option.value));
              setHover(null);
            }}/>
            <span aria-hidden="true" className="score-key" style={{background:colors[index%colors.length]}}/>
            {option.name}
          </label>)}
        </fieldset>)}
      </div>
      {lines.length===0?<p className="muted">비교할 팀 또는 개인을 선택하세요.</p>:<>
        <div className="score-tooltip" aria-live="polite">
          {tooltip ? <span role="tooltip">{tooltipLine?.name} · {tooltip.day} · 당일 {number.format(tooltip.points)}점 · 누적 {number.format(tooltip.total)}점</span>
            : <span>선 위의 점을 선택하면 날짜별 상세 내역을 볼 수 있습니다.</span>}
        </div>
        <div className="score-plot">
          <svg viewBox={`0 0 ${width} 200`} style={{width:'100%',minWidth:width}} aria-label="선택한 팀과 개인의 일별 누적 점수 그래프">
            {ticks.map(value=><g key={value} aria-hidden="true">
              <line x1={50} x2={width-22} y1={y(value)} y2={y(value)} className="score-gridline"/>
              <text x={44} y={y(value)+4} textAnchor="end">{number.format(value)}</text>
            </g>)}
            {days.map((point,index)=>(index%labels===0||index===days.length-1)&&<text key={point.day} x={x(index)} y={192} textAnchor="middle" aria-hidden="true">{point.day.slice(5)}</text>)}
            {lines.map(line=><polyline key={line.value} points={line.points.map((p,i)=>`${x(i)},${y(p.total)}`).join(' ')}
              className="score-line" style={{stroke:line.color}} aria-hidden="true"/>)}
            {lines.flatMap(line=>line.points.map((point,index)=><g key={line.value+point.day}>
              <circle cx={x(index)} cy={y(point.total)} r={4} className="score-dot" style={{fill:line.color}} aria-hidden="true"/>
              <circle cx={x(index)} cy={y(point.total)} r={9} className="score-hit" role="button" tabIndex={0} aria-haspopup="dialog"
                aria-label={`${line.name}, ${point.day}, 당일 ${point.points}점, 누적 ${point.total}점`}
                onMouseEnter={()=>setHover({id:line.value,day:point.day})} onMouseLeave={()=>setHover(null)}
                onFocus={()=>setHover({id:line.value,day:point.day})} onBlur={()=>setHover(null)}
                onClick={()=>openDay(line.value,point.day)} onKeyDown={event=>{
                  if (event.key==='Enter'||event.key===' ') {event.preventDefault();openDay(line.value,point.day);}
                }}/>
            </g>))}
          </svg>
        </div>
      </>}
      <dialog ref={dialog} className="app-dialog" aria-labelledby={headingId}>
        <div className="section-heading"><h3 id={headingId}>상세 점수</h3>
          <button type="button" className="button ghost small" onClick={()=>dialog.current?.close()}>닫기</button></div>
        {detailPoint&&detail&&<>
          <label>상세 대상 <select value={detail.id} onChange={event=>setDetail({...detail,id:event.target.value})}>
            {lines.map(line=><option key={line.value} value={line.value}>{line.name}</option>)}
          </select></label>
          <p>{detailPoint.day} · 당일 <strong>{number.format(detailPoint.points)}점</strong> · 누적 <strong>{number.format(detailPoint.total)}점</strong></p>
          {breakdown.length?<ul className="score-breakdown">{breakdown.sort((a,b)=>b.points-a.points).map(row=>
            <li key={row.id}><span>{row.name}</span><strong>{number.format(row.points)}점</strong></li>)}</ul>
          :<p className="muted">표시할 상세 점수가 없습니다.</p>}
        </>}
      </dialog>
    </>}
  </section>;
}
