'use client';

import { useState } from 'react';
import { rankPeople, rankTeams, type PersonScore, type ScoreData, type DateRange, type ScoreHistory } from '../lib/competition';

import ScoreTrend from './ScoreTrend';

type Props = { data: ScoreData & ScoreHistory; title?: string; range: DateRange; live?: boolean };
const number = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 });

function ScoreRows({ rows }: { rows: (PersonScore & { rank: number; detail?: string })[] }) {
  const max = Math.max(1, ...rows.map(row => row.points));
  if (!rows.length) return <p className="muted">선택한 기간에 표시할 기록이 없습니다.</p>;
  return <table style={{ width: '100%', borderSpacing: '8px 12px', textAlign: 'left' }}>
    <thead><tr><th scope="col">순위</th><th scope="col">이름</th><th scope="col">누적 점수</th></tr></thead>
    <tbody>{rows.map(row => <tr key={row.id}>
      <td>{row.rank}위</td>
      <th scope="row">{row.name}{row.detail && <div className="muted" style={{ fontWeight: 'normal' }}>{row.detail}</div>}</th>
      <td>{number.format(row.points)}점<br/><meter min={0} max={max} value={row.points} aria-label={row.name + ' 누적 점수'} style={{width: '100%', minWidth: 48}}/></td>
    </tr>)}</tbody>
  </table>;
}

export default function CompetitionScores({ data, title = '시상 순위와 통계', range, live }: Props) {
  const rangeLabel = range.start + ' ~ ' + range.last;
  const [teamId, setTeamId] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);
  const teams = rankTeams(data.teams);
  const people = rankPeople(data.people);
  const selectedTeam = teams.find(team => team.id === teamId) ?? teams[0];
  const rankedMembers = teams.flatMap(team => rankPeople(data.members.filter(member => member.teamId === team.id))
    .map(member => ({ ...member, teamName: team.name })));

  async function download() {
    setExportError(false);
    setExporting(true);
    try {
      const { Workbook } = await import('exceljs');
      const workbook = new Workbook();
      const teamSheet = workbook.addWorksheet('팀 순위');
      teamSheet.addRow(['조회 기간', rangeLabel]);
      teamSheet.addRow(['순위', '팀', '인원', '참여 인원', '참여율', '인당 평균', '누적 점수']);
      for (const team of teams) {
        const row = teamSheet.addRow([team.rank, team.name, team.eligible, team.active,
          team.active / team.eligible, team.points / team.eligible, team.points]);
        row.getCell(5).numFmt = '0.0%';
        row.getCell(6).numFmt = '0.0';
      }
      const personSheet = workbook.addWorksheet('개인 순위');
      personSheet.addRow(['조회 기간', rangeLabel]);
      personSheet.addRow(['순위', '닉네임', '누적 점수']);
      people.forEach(person => personSheet.addRow([person.rank, person.name, person.points]));
      const memberSheet = workbook.addWorksheet('팀원 통계');
      memberSheet.addRow(['조회 기간', rangeLabel]);
      memberSheet.addRow(['팀', '팀 내 순위', '닉네임', '누적 점수']);
      rankedMembers.forEach(member => memberSheet.addRow([member.teamName, member.rank, member.name, member.points]));
      for (const sheet of workbook.worksheets) {
        sheet.getRow(2).font = { bold: true };
        sheet.columns.forEach(column => { column.width = 20; });
      }
      const buffer = await workbook.xlsx.writeBuffer();
      const bytes = Uint8Array.from(new Uint8Array(buffer));
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = '하늘빛-시상통계.xlsx';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setExportError(true);
    } finally {
      setExporting(false);
    }
  }

  return <section aria-label={title}>
    <div className="section-heading"><div><h2>{title}</h2><p>{rangeLabel}</p></div>
      <button type="button" className="button secondary" disabled={exporting} onClick={download}>
        {exporting ? '엑셀 생성 중' : '엑셀 다운로드'}
      </button>
    </div>
    {exportError && <p role="alert">엑셀 파일을 만들지 못했습니다. 다시 시도해 주세요.</p>}
    <ScoreTrend range={range} scores={data} history={data} live={live}/>
    <div className="grid">
      <div className="card"><h3>팀 순위</h3><p className="muted">참여율이 높은 순, 참여율이 같으면 인당 평균 점수가 높은 순</p>
        <ScoreRows rows={teams.map(team => ({
          ...team, detail: `참여 ${team.active}/${team.eligible}명 · ${number.format(100 * team.active / team.eligible)}% · 평균 ${number.format(team.points / team.eligible)}점`,
        }))}/></div>
      <div className="card"><h3>개인 순위</h3><ScoreRows rows={people}/></div>
      <div className="card"><h3>팀원 통계</h3>
        {selectedTeam && <label>팀 선택 <select value={selectedTeam.id} onChange={event => setTeamId(event.target.value)}>
          {teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
        </select></label>}
        <ScoreRows rows={rankedMembers.filter(member => member.teamId === selectedTeam?.id)}/>
      </div>
    </div>
  </section>;
}
