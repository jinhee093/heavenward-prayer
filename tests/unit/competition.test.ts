import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rankPeople, rankTeams, scoreWindow } from '../../src/lib/competition.ts';

test('일·월·년 범위는 종료일을 제외하며 월·연 경계를 넘는다', () => {
  assert.equal(scoreWindow('day', '2028-02-29', '2026-12-09').end, '2028-03-01');
  assert.equal(scoreWindow('month', '2026-12-19', '2026-12-09').end, '2027-01-01');
  assert.equal(scoreWindow('year', '2028-05-01', '2026-12-09').start, '2028-01-01');
  assert.equal(scoreWindow('day', '2026-02-29', '2026-12-09').start, '2026-12-09');
});

test('팀은 참여율과 평균 점수 순, 개인은 총점 순으로 공동 순위를 부여한다', () => {
  const a = { id: 'a', name: '가', eligible: 2, active: 2, points: 20 };
  const b = { id: 'b', name: '나', eligible: 4, active: 4, points: 40 };
  const c = { id: 'c', name: '다', eligible: 4, active: 3, points: 100 };
  assert.deepEqual(rankTeams([c, b, a]).map(x => [x.id, x.rank]), [['a', 1], ['b', 1], ['c', 3]]);
  assert.deepEqual(rankPeople([a, b, c, { ...a, id: 'd' }]).map(x => x.rank), [1, 2, 3, 3]);
});
