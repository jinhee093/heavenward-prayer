import { test,expect } from '@playwright/test';
import { todayReading } from '../../src/lib/today-reading';
test('모바일 홈 바로가기와 하단 탭으로 이동한다', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  const shortcuts=page.getByRole('navigation',{name:'홈 바로가기'});
  const tabs=page.getByRole('navigation',{name:'주 메뉴'});
  await expect(tabs.getByRole('button')).toHaveCount(5);
  await expect(tabs.getByRole('button',{name:'홈',exact:true})).toHaveAttribute('aria-current','page');
  await shortcuts.getByRole('button',{name:/말씀 읽기/}).click();
  await expect(page.getByRole('combobox',{name:'성경 책'})).toBeVisible();
  await tabs.getByRole('button',{name:'미션',exact:true}).click();
  await expect(page.getByRole('heading',{name:'오늘의 참여'})).toBeVisible();
  await tabs.getByRole('button',{name:'홈',exact:true}).click();
  await expect(shortcuts).toBeVisible();
});
test.beforeEach(async({page})=>{await page.goto('/');await page.getByLabel('닉네임',{exact:true}).fill('가상 성도');await expect(page.getByLabel('소속 목장')).toHaveCount(0);await expect(page.getByLabel('소속 선교회')).toHaveCount(0);await page.getByRole('button',{name:'바로 참여하기'}).click();});
test('체험 화면의 핵심 기능과 반응형 이동',async({page})=>{await expect(page.getByText('체험 모드 · 가상 데이터')).toBeVisible();await page.getByRole('button',{name:'오늘의 미션 시작'}).click();await expect(page.getByText('오늘의 참여')).toBeVisible();await page.getByRole('button',{name:'참여',exact:true}).first().click();await expect(page.getByRole('button',{name:'완료 ✓'})).toBeVisible();await page.getByRole('button',{name:/랭킹/}).filter({visible:true}).first().click();await expect(page.getByRole('region',{name:'하늘 랭킹'})).toBeVisible();});
test('기도 일지 추천은 공식 성경 참조를 제공',async({page})=>{await page.getByRole('button',{name:/묵상 일지/}).filter({visible:true}).first().click();await page.getByRole('button',{name:'새 일지 작성'}).click();await page.getByLabel('묵상 내용').fill('진로가 걱정되어 평안을 위해 기도합니다');await page.getByRole('button',{name:'✦ 관련 말씀 추천'}).click();await expect(page.getByText('빌립보서 4:6–7')).toBeVisible();await expect(page.getByRole('link',{name:'성경 자세히 보기'})).toHaveAttribute('href','https://bible.bskorea.or.kr/');});

test('팀·개인 시상 통계와 엑셀 파일',async({page})=>{await page.getByRole('button',{name:/관리자/}).filter({visible:true}).first().click();await page.getByLabel('시작일').fill('2026-12-01');await page.getByLabel('종료일').fill('2026-12-31');await page.getByRole('button',{name:'조회',exact:true}).click();await expect(page.getByRole('heading',{name:'팀 순위',exact:true})).toBeVisible();await expect(page.getByRole('heading',{name:'개인 순위',exact:true})).toBeVisible();const download = page.waitForEvent('download');await page.getByRole('button',{name:'엑셀 다운로드'}).click();expect((await download).suggestedFilename()).toContain('.xlsx');});

test('도움말과 날짜별 누적 점수 상세를 연다', async ({page}, testInfo) => {
  await page.getByRole('button',{name:'사용 안내'}).click();
  await expect(page.getByRole('dialog',{name:'하늘빛 사용 안내'})).toBeVisible();
  await page.getByRole('button',{name:'닫기',exact:true}).click();
  await page.getByRole('button',{name:/관리자/}).filter({visible:true}).first().click();
  const end = await page.getByLabel('종료일').inputValue();
  await page.getByLabel('시작일').fill(end);
  await page.getByRole('button',{name:'조회',exact:true}).click();
  const point = page.getByRole('button',{name:/당일 .*점, 누적 .*점/});
  if (testInfo.project.name === 'desktop') {
    await point.hover();
    await expect(page.getByRole('tooltip')).toContainText(end);
  }
  await point.click();
  await expect(page.getByRole('dialog',{name:'상세 점수'})).toBeVisible();
});

test('말씀 퀴즈가 정답일 때만 인증되고 일반 랭킹은 등수만 표시한다', async ({page}) => {
  await page.getByRole('button',{name:'오늘의 미션 시작'}).click();
  await page.getByText('말씀 읽기',{exact:true}).locator('xpath=../..').getByRole('button',{name:'참여',exact:true}).click();
  const day = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
  const quiz = todayReading(day);
  const sets = [quiz,...quiz.extra];
  for (const [index,question] of sets.entries()) await page.locator('fieldset.quiz-choices').nth(index).getByLabel(question.choices[index===0?(question.answer+1)%3:question.answer]!,{exact:true}).check();
  await page.getByRole('button',{name:'정답 확인'}).click();
  await expect(page.getByRole('alert')).toContainText('다시 말씀을');
  await page.locator('fieldset.quiz-choices').first().getByLabel(quiz.choices[quiz.answer]!,{exact:true}).check();
  await page.getByRole('button',{name:'정답 확인'}).click();
  await expect(page.getByText('말씀 읽기 인증 완료')).toBeVisible();
  await page.getByRole('button',{name:/하늘 랭킹/}).filter({visible:true}).first().click();
  await page.getByRole('button',{name:'개인별',exact:true}).click();
  await expect(page.getByRole('region',{name:'하늘 랭킹'})).toContainText('가상 성도');
  await expect(page.getByRole('button',{name:'엑셀 다운로드'})).toHaveCount(0);
  await expect(page.getByRole('heading',{name:'누적 점수 추이'})).toHaveCount(0);
});

test('관리자 그래프에서 팀과 개인을 한 축에 함께 선택한다', async ({page}) => {
  await page.getByRole('button',{name:/관리자/}).filter({visible:true}).first().click();
  const trend=page.getByRole('region',{name:'누적 점수 추이'});
  await trend.getByRole('checkbox',{name:'전체',exact:true}).check();
  await expect(trend.locator('svg polyline')).toHaveCount(5);
  await trend.getByRole('checkbox',{name:'소망팀',exact:true}).uncheck();
  await expect(trend.locator('svg polyline')).toHaveCount(4);
});
