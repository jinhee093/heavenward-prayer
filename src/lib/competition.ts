export type ScorePeriod = 'day' | 'month' | 'year';
export type PersonScore = { id: string; name: string; points: number };
export type TeamScore = PersonScore & { eligible: number; active: number };
export type TeamMemberScore = PersonScore & { teamId: string };
export type ScoreData = { teams: TeamScore[]; people: PersonScore[]; members: TeamMemberScore[] };

export function scoreWindow(period: string | undefined, date: string | undefined, today: string) {
  const unit: ScorePeriod = period === 'month' || period === 'year' ? period : 'day';
  const anchor = date && /^[1-9]\d{3}-\d{2}-\d{2}$/.test(date) &&
    date.slice(0, 4) !== '9999' && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date ? date : today;
  const start = unit === 'year' ? anchor.slice(0, 4) + '-01-01'
    : unit === 'month' ? anchor.slice(0, 7) + '-01' : anchor;
  const end = new Date(start);
  if (unit === 'year') end.setUTCFullYear(end.getUTCFullYear() + 1);
  else if (unit === 'month') end.setUTCMonth(end.getUTCMonth() + 1);
  else end.setUTCDate(end.getUTCDate() + 1);
  return { unit, anchor, start, end: end.toISOString().slice(0, 10) };
}

function withRanks<T extends PersonScore>(rows: T[], compare: (a: T, b: T) => number) {
  let rank = 0;
  return [...rows].sort((a, b) => compare(a, b) || a.name.localeCompare(b.name, 'ko') || a.id.localeCompare(b.id))
    .map((row, index, sorted) => {
      const previous = sorted[index - 1];
      if (!previous || compare(previous, row) !== 0) rank = index + 1;
      return { ...row, rank };
    });
}

export function rankPeople<T extends PersonScore>(rows: T[]) {
  return withRanks(rows, (a, b) => b.points - a.points);
}

export function rankTeams(teams: TeamScore[]) {
  return withRanks(teams.filter(team => team.eligible > 0), (a, b) =>
    b.active / b.eligible - a.active / a.eligible || b.points / b.eligible - a.points / a.eligible);
}

export type DateRange = { start: string; last: string; end: string };
export type DailyScore = PersonScore & { date: string };
export type ScoreHistory = {
  dailyTeams: DailyScore[];
  dailyMembers: (DailyScore & { teamId: string })[];
  dailyPeople: (DailyScore & { mission: string })[];
};

const DAY_MS = 86_400_000;
export function customScoreWindow(start: string | undefined, last: string | undefined, today: string): DateRange | null {
  const defaultStart = new Date(Date.parse(today) - 6 * DAY_MS).toISOString().slice(0, 10);
  const first = start ?? defaultStart;
  const final = last ?? today;
  const valid = (day: string) => /^[1-9]\d{3}-\d{2}-\d{2}$/.test(day) && day < '9999-01-01'
    && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;
  if (!valid(first) || !valid(final) || final < first || Date.parse(final) - Date.parse(first) >= 366 * DAY_MS) return null;
  return { start: first, last: final, end: new Date(Date.parse(final) + DAY_MS).toISOString().slice(0, 10) };
}

export function scoreTrend(range: DateRange, entries: { date: string; points: number }[]) {
  const byDate = new Map<string, number>();
  for (const entry of entries) byDate.set(entry.date, (byDate.get(entry.date) ?? 0) + entry.points);
  const points = [];
  let total = 0;
  for (let time = Date.parse(range.start); time < Date.parse(range.end); time += DAY_MS) {
    const day = new Date(time).toISOString().slice(0, 10);
    const earned = byDate.get(day) ?? 0;
    total += earned;
    points.push({ day, points: earned, total });
  }
  return points;
}
