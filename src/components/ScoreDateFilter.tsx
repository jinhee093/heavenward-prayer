'use client';

import { useState, type FormEvent } from 'react';
import { customScoreWindow, type DateRange } from '../lib/competition';

export default function ScoreDateFilter({ initial, today, action, campaign, onChange }: {
  initial: DateRange; today: string; action?: string; campaign?: string; onChange?: (range: DateRange) => void;
}) {
  const [error, setError] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const range = customScoreWindow(String(data.get('start')), String(data.get('end')), today);
    setError(!range);
    if (!range || onChange) event.preventDefault();
    if (range) onChange?.(range);
  }
  return <form method="get" action={action} onSubmit={submit} className="score-filter">
    {campaign && <input type="hidden" name="campaign" value={campaign}/>}
    <label>시작일<input type="date" name="start" defaultValue={initial.start} required/></label>
    <label>종료일<input type="date" name="end" defaultValue={initial.last} required/></label>
    <button className="button small">조회</button>
    {error && <p role="alert">시작일과 종료일을 확인해 주세요. 한 번에 최대 366일까지 조회할 수 있습니다.</p>}
  </form>;
}
