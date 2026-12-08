import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rankGroups, matchTopics, koreanDate, activityKey, missionaryGroups, shepherdGroups, type GroupScore } from '../../src/lib/domain.ts';

test('남선교회 1~4 및 여선교회 1~8은 순서대로 독립된 12개 그룹이다',()=>{
 assert.deepEqual(missionaryGroups.map(g=>g.name),['1남선교회','2남선교회','3남선교회','4남선교회','1여선교회','2여선교회','3여선교회','4여선교회','5여선교회','6여선교회','7여선교회','8여선교회']);
 assert.equal(new Set(missionaryGroups.map(g=>g.name)).size,12);
 assert.equal(missionaryGroups.filter(g=>g.kind==='남선교회').length,4);
 assert.equal(missionaryGroups.filter(g=>g.kind==='여선교회').length,8);
});

test('2026 목장 명단은 1~28 및 31~34 총 32개를 정확히 포함한다',()=>{
 assert.deepEqual(shepherdGroups.map(g=>g.name),[...Array.from({length:28},(_,i)=>`${i+1}목장`),...Array.from({length:4},(_,i)=>`${i+31}목장`)]);
 assert.equal(new Set(shepherdGroups.map(g=>g.name)).size,32);
 assert.ok(!shepherdGroups.some(g=>g.name==='29목장'||g.name==='30목장'));
});

test('그룹 인원수보다 참여율이 우선이며 총점과 평균도 표시한다',()=>{
 const groups:GroupScore[]=[{id:'a',name:'여선교회',size:20,active:18,total:1200},{id:'b',name:'청년부',size:50,active:30,total:2000},{id:'c',name:'목장',size:10,active:9,total:550}];
 const ranked=rankGroups(groups);assert.deepEqual(ranked.map(g=>g.id),['a','c','b']);assert.equal(ranked[0]?.participation,90);assert.equal(ranked[0]?.average,60);assert.equal(ranked[2]?.total,2000);
});
test('참여율이 같을 때는 인당 평균 점수로 정렬',()=>{assert.deepEqual(rankGroups([{id:'a',name:'A',size:10,active:5,total:50},{id:'b',name:'B',size:20,active:10,total:200}]).map(g=>g.id),['b','a']);});
test('동점은 공동순위이며 다음 순위를 건너뛴다',()=>{const ranked=rankGroups([{id:'a',name:'A',size:10,active:5,total:50},{id:'b',name:'B',size:20,active:10,total:100},{id:'c',name:'C',size:10,active:4,total:99}]);assert.deepEqual(ranked.map(g=>g.rank),[1,1,3]);});
test('대상 없는 그룹은 랭킹에서 제외',()=>{assert.equal(rankGroups([{id:'a',name:'A',size:0,active:0,total:0}]).length,0);});
test('수치가 0인 등록 그룹은 계산 가능',()=>{const r=rankGroups([{id:'a',name:'A',size:15,active:0,total:0}])[0];assert.equal(r?.participation,0);assert.equal(r?.average,0);});
test('기도문 평안과 진로, 가족 주제를 결정론적으로 추천',()=>{const ids=matchTopics('가족의 건강과 진로가 걱정되어 평안을 구합니다').map(m=>m.topic.id);assert.ok(ids.includes('peace'));assert.ok(ids.length<=3);});
test('빈 기도문 또는 매칭 없는 문구는 추천하지 않는다',()=>{assert.deepEqual(matchTopics(''),[]);assert.deepEqual(matchTopics('abc123'),[]);});
test('키워드 중복으로 점수를 부풀리지 않는다',()=>{const r=matchTopics('소망 소망 소망').find(x=>x.topic.id==='faith');assert.equal(r?.score,1);});
test('주제 추천의 말씀은 참조만 포함',()=>{for(const r of matchTopics('두려움과 평안, 가족, 감사'))assert.ok(r.topic.references.every(ref=>/\d+:\d+/.test(ref)));});
test('한국 시간 자정 경계를 정확히 계산',()=>{assert.equal(koreanDate(new Date('2026-12-01T14:59:59Z')),'2026-12-01');assert.equal(koreanDate(new Date('2026-12-01T15:00:00Z')),'2026-12-02');});
test('동일 아동과 미션과 날짜는 같은 멱등 키',()=>{assert.equal(activityKey('m','child','2026-12-01'),activityKey('m','child','2026-12-01'));assert.notEqual(activityKey('m','child','2026-12-01'),activityKey('m','adult','2026-12-01'));});
