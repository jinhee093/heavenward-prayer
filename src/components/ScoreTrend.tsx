'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { scoreTrend, type DateRange, type ScoreData, type ScoreHistory } from '../lib/competition';

const number = new Intl.NumberFormat('ko-KR');
const plotTop = 18;
const plotBottom = 170;

export default function ScoreTrend({ range, scores, history, live = false }: {
  range: DateRange; scores: ScoreData; history: ScoreHistory; live?: boolean;
}) {
  const router = useRouter();
  const container = useRef<HTMLElement>(null);
  const details = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [entity, setEntity] = useState('');
  const [hoverDay, setHoverDay] = useState('');
  const [detailDay, setDetailDay] = useState('');
  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => {
      const bounds = container.current?.getBoundingClientRect();
      if (document.visibilityState === 'visible' && bounds && bounds.bottom > 0 && bounds.top < window.innerHeight) {
        router.refresh();
      }
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [live, router]);

  const options = [
    ...scores.teams.map(team => ({ ...team, value: 'team:' + team.id, kind: 'team' as const })),
    ...scores.people.map(person => ({ ...person, value: 'person:' + person.id, kind: 'person' as const })),
  ];
  const selected = options.find(option => option.value === entity) ?? options[0];
  const entries = selected?.kind === 'team'
    ? history.dailyTeams.filter(row => row.id === selected.id)
    : history.dailyPeople.filter(row => row.id === selected?.id);
  const points = scoreTrend(range, entries);
  const hovered = points.find(point => point.day === hoverDay);
  const detailPoint = points.find(point => point.day === detailDay);
  const breakdown = selected?.kind === 'team'
    ? history.dailyMembers.filter(row => row.teamId === selected.id && row.date === detailDay)
      .map(row => ({ id: row.id, name: row.name, points: row.points }))
    : history.dailyPeople.filter(row => row.id === selected?.id && row.date === detailDay)
      .reduce((rows, row) => {
        const existing = rows.find(item => item.id === row.mission);
        if (existing) existing.points += row.points;
        else rows.push({ id: row.mission, name: row.mission, points: row.points });
        return rows;
      }, [] as { id: string; name: string; points: number }[]);

  function openDay(day: string) {
    setDetailDay(day);
    details.current?.showModal();
  }

  const width = Math.max(340, points.length * 24 + 76);
  const max = Math.max(1, ...points.map(point => point.total));
  const x = (index: number) => points.length === 1 ? width / 2 : 50 + index * (width - 72) / (points.length - 1);
  const y = (total: number) => plotBottom - total / max * (plotBottom - plotTop);
  const labels = Math.ceil(points.length / 7);
  const axis = [...new Set([0, Math.round(max / 2), max])];

  return <section ref={container} className="card score-trend" aria-label="누적 점수 추이">
    <div className="section-heading">
      <h3>누적 점수 추이</h3>
      {selected && <label>그래프 대상 <select value={selected.value} onChange={e => {
        setEntity(e.target.value);
        setHoverDay('');
      }}>
        <optgroup label="팀">{options.filter(option => option.kind === 'team').map(option =>
          <option key={option.value} value={option.value}>{option.name}</option>)}</optgroup>
        <optgroup label="개인">{options.filter(option => option.kind === 'person').map(option =>
          <option key={option.value} value={option.value}>{option.name}</option>)}</optgroup>
      </select></label>}
    </div>
    {!selected ? <p className="muted">선택한 기간에 표시할 팀 또는 개인 기록이 없습니다.</p> : <>
      <div className="score-tooltip" aria-live="polite">
        {hovered ? <span role="tooltip">{hovered.day} · 당일 {number.format(hovered.points)}점 · 누적 {number.format(hovered.total)}점</span>
          : <span>그래프의 점을 선택하면 해당 날짜의 상세 점수를 볼 수 있습니다.</span>}
      </div>
      <div className="score-plot">
        <svg viewBox={`0 0 ${width} 200`} style={{ width: '100%', minWidth: width }} aria-label={selected.name + ' 일별 누적 점수 그래프'}>
          {axis.map(value => <g key={value} aria-hidden="true">
            <line x1={50} x2={width - 22} y1={y(value)} y2={y(value)} className="score-gridline"/>
            <text x={44} y={y(value) + 4} textAnchor="end">{number.format(value)}</text>
          </g>)}
          <polyline points={points.map((point, index) => `${x(index)},${y(point.total)}`).join(' ')} className="score-line" aria-hidden="true"/>
          {points.map((point, index) => <g key={point.day}>
            {(index % labels === 0 || index === points.length - 1) &&
              <text x={x(index)} y={192} textAnchor="middle" aria-hidden="true">{point.day.slice(5)}</text>}
            <circle cx={x(index)} cy={y(point.total)} r={5} className="score-dot" aria-hidden="true"/>
            <circle cx={x(index)} cy={y(point.total)} r={12} className="score-hit" role="button" tabIndex={0}
              aria-haspopup="dialog" aria-label={`${point.day}, 당일 ${point.points}점, 누적 ${point.total}점`}
              onMouseEnter={() => setHoverDay(point.day)} onMouseLeave={() => setHoverDay('')}
              onFocus={() => setHoverDay(point.day)} onBlur={() => setHoverDay('')}
              onClick={() => openDay(point.day)} onKeyDown={event => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  openDay(point.day);
                }
              }}/>
          </g>)}
        </svg>
      </div>
      <dialog ref={details} className="app-dialog" aria-labelledby={headingId}>
        <div className="section-heading"><h3 id={headingId}>상세 점수</h3>
          <button type="button" className="button ghost small" onClick={() => details.current?.close()}>닫기</button></div>
        {detailPoint && <>
          <p>{selected.name} · {detailPoint.day}</p>
          <p>당일 <strong>{number.format(detailPoint.points)}점</strong> · 누적 <strong>{number.format(detailPoint.total)}점</strong></p>
          {breakdown.length ? <ul className="score-breakdown">{breakdown.sort((a, b) => b.points - a.points).map(row =>
            <li key={row.id}><span>{row.name}</span><strong>{number.format(row.points)}점</strong></li>)}</ul>
            : <p className="muted">표시할 상세 점수가 없습니다.</p>}
        </>}
      </dialog>
    </>}
  </section>;
}
