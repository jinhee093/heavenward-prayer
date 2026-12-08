# 기도앱 구현 계획 (PLAN)

> 작성일: 2026-12-01 (KST)  
> 상태: 구현 진행 — 소스 작성, 핵심 단위 테스트 통과, 외부 의존성 및 통합 검증 차단  
> 근거: `research.md` 및 추가 요구사항(기도문 기반 말씀·설교 영상 추천)  
> 이 문서는 구현 예정 사항이다. 아래 파일명과 코드는 설계 예시이며 아직 생성하거나 실행하지 않았다.

## 1. 실제 프로젝트 확인 결과

- 작업 위치: `C:\Users\love4\Documents\Codex\2026-12-01\new-chat`
- 확인된 파일: `research.md` (39,189 bytes), 빈 `work`, `outputs` 폴더. 앱 소스, 패키지 설정, Git 루트 및 원격 저장소는 확인되지 않았다.
- 로컬 환경: Node.js 24.18.0, npm 11.16.0, Git 2.54.0. Docker와 Supabase CLI 실행 파일은 현재 PATH에서 확인되지 않았다.
- 신규 프로젝트로 가정한다. 기존 GitHub 저장소가 있다면 구현 전에 정확한 저장소 및 브랜치를 확인하고 파일 구조를 다시 분석하여 이 계획을 갱신한다. 신규 저장소는 명시적 승인 아래 초기화하며, 연결된 다른 프로젝트에는 변경하지 않는다.
- 기존 코드가 없으므로 소스 변경 계획이 아니라 신규 생성 계획이다. 이 단계에서는 문서 외 애플리케이션 코드, DB, 배포 및 외부 계정 설정을 생성하지 않는다.

## 2. 범위와 기본 정책

| 요구 ID | 확정 요구사항 | 구현 시 기본값(검증 및 승인 대상) |
|---|---|---|
| D01 | 교회 아래 독립된 선교회·부서·목장, 복수 소속 | 남선교회는 1남선교회~4남선교회, 여선교회는 1여선교회~8여선교회, 목장은 1~28목장과 31~34목장. 각 독립 그룹으로 기본 생성하며 그룹 간 부모 관계 강제 안 함 |
| D02 | 여러 교회가 독립 공간 이용 | 교회별 승인, 현재 교회 전환, 서버·DB의 테넌트 격리 |
| D03 | 특별기도회와 연중 기록 | 이벤트별 명단과 점수 분리, 연중 활동 피드와 달력 |
| D04 | 참여율·인당 평균 순위 및 총점 | 참여율 우선, 평균을 두 번째 기준으로 정렬, 동일값 공동순위 |
| D05 | 공식 성경 사이트 연결 | 성경 본문 미복제, 참조만 관리, 공식 대한성서공회 URL 제공 |
| D06 | 아동 보호자 대리 기록 | 승인된 연결만 허용, 아동 별칭, 독립 로그인하지 않음 |
| D07 | 모바일·PC 반응형 | 모바일 하단 메뉴, PC 사이드바, 접근성 우선 |
| D08 | 미션·십자가 랭킹·일지·사진·커뮤니티 | 일지 비공개 기본, 교회/그룹 공개 선택, 공감/댓글/권한 기반 링크 공유 |
| D09 | 기도문 관련 성경과 `@msvchphoto` 설교 추천 (추가 요청) | 앱 내부 주제 분류·검증된 말씀 참조, 해당 교회 채널의 영상만 추천 |

### 상세 운영 기본값

- 교회 개설은 플랫폼 운영자 승인, 교회 가입은 만료형 초대 코드로 신청 후 교회 관리자가 승인. 한 계정은 여러 교회에 개별 가입할 수 있다. (관리자가 가입 제한 설정 가능.)
- 이메일 기반 인증을 먼저 제공한다. Kakao OAuth는 설정값 제공 시 연동하고, 없으면 숨긴다. 초대나 승인 없이 로그인만 했다고 교회 데이터에 접근하게 하지 않는다.
- 모든 교회는 시작 명단 기반으로 행사 순위를 집계한다. 행사 시작 전 명단은 편집 가능하며 이후 관리자 정정은 감사 기록과 함께 처리한다. 신규 가입자가 시작 후 랭킹에 포함되는 예외는 별도 운영 정책으로 한다.
- 미션의 기본 배점은 예시값: 출석 10, 기도 5, 말씀 5, 기도 일지 5. 실제 배점과 기간/승인은 관리자 화면에서 변경한다. 이미 기록된 배점은 당시 값을 보존한다. 변경은 향후 적용 원칙.
- 출석·기도·말씀·일지는 일 1회 기본, 현장 미션은 승인 옵션. 기록일은 교회의 `Asia/Seoul` 현지 날짜를 기본 사용한다.
- 개인 랭킹은 공개에 동의한 성인 별칭만 표시하고, 아동은 그룹의 집계에만 기여한다. 미참여자는 개인 랭킹에서 공개하지 않는다. 관리자 통계는 권한 범위 내 필요한 현황만 제공한다.
- 커뮤니티는 교회 내부 공개와 선택 그룹 공개, 나만 보기로 구분한다. 일지 미션을 위해 게시 공개가 필요하지 않다. 앱 내부 알림을 우선한다.
- 초기 사진 최대 3장·파일당 5MB, PNG/JPEG/WebP, 서버에서 압축·재인코딩 후 EXIF 제거. 원본 보관 금지 기본값. 실제 보관·삭제 기간은 교회 운영 규정과 개인정보 고지 확정 후 설정한다.
- 보관/동의/국외 이전·법정대리인 확인 정책은 운영 조직 검토 후 적용하고 실제 성도·아동 데이터를 사용하는 출시 전 반드시 확정한다.

## 3. 기술 스택 및 예상 프로젝트 구조

Next.js App Router + React + TypeScript strict + Tailwind CSS/CSS 기반 공통 UI, Supabase PostgreSQL/Auth/Storage, Vitest(단위), Playwright(E2E), DB 테스트. 패키지 버전은 구현 초기 설치 시 공식 지원 호환성을 확인하여 lockfile로 고정한다. 개발 시 TypeScript 검사 오류를 무시하는 옵션은 금지한다.

```text
기도앱 프로젝트 루트/
  research.md
  PLAN.md
  package.json / package-lock.json
  tsconfig.json / eslint.config.mjs / next.config.ts
  .env.example / .gitignore / README.md
  src/
    app/
      layout.tsx, page.tsx, globals.css
      (auth)/login, join, callback
      (member)/c/[churchSlug]/
        layout.tsx, page.tsx
        missions/, rankings/, bible/, journal/, community/
        journal/[entryId]/, community/[entryId]/
        journal/[entryId]/recommendations/
        settings/, children/, notifications/
        admin/{dashboard,groups,members,guardians,campaigns,missions,reports,media}/
      platform/churches/
      api/{missions,entries,reactions,comments,recommendations,sermons}/
    components/
      ui/, shell/, missions/, rankings/, journal/, community/, recommendations/
    lib/
      auth/, supabase/, validation/, domain/, repositories/, services/
      recommendations/{catalog,topics,matcher,youtube}.ts
      time/, permissions/, storage/
    types/{database,domain}.ts
  supabase/
    config.toml
    migrations/
    seed.sql
    tests/
  tests/{unit,integration,e2e}/
  public/
  archive/
```

위 경로는 신규 생성 예정이다. App Router 그룹 폴더는 URL 자체에 노출되지 않으며 `/c/[churchSlug]`가 실제 교회 범위다. 앱의 정적/공용 캐시에는 개인 일지 및 사진을 넣지 않는다. 로그인 이후 교회 데이터 페이지는 권한 확인이 이루어진 요청별 데이터로 제공한다.

## 4. 인증·권한·DB 구현 설계

### 4.1 핵심 엔터티 및 무결성

| 테이블 | 핵심 키/필드 | 필수 제약/인덱스 |
|---|---|---|
| churches | id, slug, name, timezone, status, branding | slug unique |
| profiles | auth_user_id, nickname, status | auth.users FK, unique |
| platform_admins | auth_user_id | 운영자 별도 역할 |
| church_members | id, church_id, user_id, role, status, ranking_opt_in | unique(church_id,user_id), unique(church_id,id) |
| church_invites | church_id, code_hash, expires_at, max_uses | 원문 코드 저장하지 않음 |
| participants | id, church_id, kind, member_id, child_id, status | 성인/아동 배타적 FK, 동일 교회 유일 |
| child_profiles | id, church_id, alias, status | 최소 항목 |
| guardian_links | church_id, guardian_member_id, child_id, status | unique guardian-child, 승인 상태 |
| groups | id, church_id, type, name, status | church/type/name unique |
| group_memberships | church_id, group_id, participant_id, valid_from, valid_to | 유효 기간, 활성 중복 금지 |
| group_leaders | church_id, group_id, member_id | 소속 그룹 범위 |
| campaigns | id, church_id, kind, start_at, end_at, status, scoring_rule | 시작<종료, 교회/기간 인덱스 |
| campaign_participants | church_id, campaign_id, participant_id | unique(campaign_id,participant_id) |
| campaign_roster | church_id, campaign_id, group_id, participant_id | 그룹 명단 스냅샷, 조합 unique |
| mission_definitions | church_id, campaign_id, type, repeat_period, points, approval_mode, active | 점수 0 이상, 배점 변경 이력 |
| activity_events | church_id, participant_id, recorded_by, activity_type, local_date, source_entry_id | 원본 연중 참여 이력 |
| mission_completions | church_id, campaign_id, mission_id, participant_id, period_key, activity_event_id, status, credited_points, recorded_by | unique(mission_id,participant_id,period_key); status/점수 검사 |
| mission_audit_events | church_id, completion_id, actor_id, action, reason, created_at | 수정 이력 제한 |
| bible_references | id, church_id nullable, book, chapter, verse_start, verse_end, topic_id | 본문 없음, 참조 유효성 |
| prayer_entries | church_id, id, author_member_id, date, title, body, visibility, status | author/day index, 피드 index |
| entry_groups | church_id, entry_id, group_id | 그룹 공유 ACL, unique |
| entry_media | church_id, entry_id, id, object_key, mime, bytes, status | object_key unique, 파일 상태 |
| comments | church_id, id, entry_id, author_member_id, body, status | entry/date index |
| reactions | church_id, entry_id, actor_member_id, kind | unique(entry_id,actor_member_id,kind) |
| reports | church_id, reporter_member_id, resource_type, resource_id, reason, status | 처리 담당·시간·사유 |
| notifications | church_id, recipient_member_id, type, resource_id, read_at | 수신자/시간 index |
| consents | church_id, subject_id, kind, version, agreed_at, revoked_at | 동의 이력·최소 처리 |
| church_sermon_channels | church_id, handle, channel_id, uploads_playlist_id, enabled | 교회별 승인된 채널, 초기 handle `@msvchphoto` |
| scripture_topics | id, key, label, keywords | 관리자가 검토한 주제 목록 |
| topic_verse_refs | topic_id, reference_id, priority | 말씀 참조-주제 매핑 |
| sermon_catalog | church_id, channel_id, video_id, title, published_at, thumbnail_url, status, refreshed_at | 출처 범위 확인, 갱신·삭제 처리 |
| sermon_topic_tags | church_id, video_id, topic_id, source, approved_at | 주제 검토·관리자 지정 |
| audit_events | church_id, actor_id, action, resource_id, created_at | 관리자 처리 기록 |

`church_id`가 포함된 관계는 동일 테넌트라는 복합 FK로 확인한다. 관리자 탈퇴와 게시물 삭제를 무조건 cascade해 과거 기록이 소실되지 않도록 FK 생명주기는 데이터 종류별로 결정한다. 로그에 일지 제목/본문·사진 메타데이터를 남기지 않는다. 데이터보존·탈퇴에서 익명화한 순위 통계와 개인정보를 구분한다.

### 4.2 RLS·서버 권한 매트릭스

| 데이터 | 일반 성도 | 보호자 | 그룹 리더 | 교회 관리자 | 플랫폼 관리자 |
|---|---|---|---|---|---|
| 교회/그룹 | 승인된 교회만 | 동일 | 소속 그룹 관리 일부 | 해당 교회 관리 | 교회 개설/상태 |
| 회원·아동 | 자신의 기본 정보 | 승인된 자녀 관련 최소 정보 | 자기 그룹 허용 필드 | 해당 교회의 최소 필요 항목 | 운영자 관리에 필요한 최소 메타데이터 |
| 미션 | 본인 기록 | 본인+승인된 자녀 | 그룹 통계/위임 승인 | 캠페인 설정·승인·정정 | 기본 접근 없음 |
| 일지 | 내 비공개+권한 있는 공개글 | 동일, 아동 기록과 분리 | 동일 | 개인 비공개 일지 열람 불가 | 접근 불가 |
| 개선/신고 | 자신이 낸 신고 | 동일 | 별도 위임 | 공개 콘텐츠 신고 처리 | 최소 운영 지원 |
| 설교 | 승인 채널 공개 메타데이터 | 동일 | 동일 | 교회 채널 및 주제 관리 | 플랫폼 설정 |

모든 DB 공개 스키마 테이블은 RLS·권한 부여를 검토한다. 서버 라우트와 DB 정책 모두 인증 사용자와 현재 교회 멤버십을 확인한다. `churchSlug`만으로 접근을 허용하지 않는다. 관리자 역할은 해당 church_members 레코드로 검사하고 플랫폼 역할과 분리한다. 공개 범위 검사와 사진 발급 권한에는 동일 조건을 재사용한다. 브라우저로는 서비스 역할 키를 보내지 않는다. 관리자용 감사 필요 기능의 우회 접근이나 무제한 서비스 역할 사용을 금지한다.

예상 SQL 구조 예시(실제 마이그레이션 전의 축약 스니펫):

```sql
-- 교회와 사용자 조합이 서로 다른 데이터와 연결되지 않도록 제약.
alter table church_members add constraint church_members_tenant_id_unique unique (church_id, id);
alter table prayer_entries add constraint prayer_entries_tenant_id_unique unique (church_id, id);
alter table prayer_entries add constraint prayer_entries_author_tenant_fk
  foreign key (church_id, author_member_id) references church_members(church_id, id);
alter table mission_completions add constraint completion_once_per_period
  unique (mission_id, participant_id, period_key);
alter table prayer_entries enable row level security;
-- 실제 migration에서: 작성자 권한/그룹 공개 ACL/승인 여부를 모두 검증하는
-- 공유 정책 함수를 사용하고 SELECT·INSERT·UPDATE·DELETE 정책을 따로 작성한다.
```

### 4.3 앱 경계의 타입

```ts
export type MemberRole = 'member' | 'leader' | 'church_admin';
export type CompletionStatus = 'pending' | 'completed' | 'rejected' | 'cancelled';
export type EntryVisibility = 'private' | 'church' | 'groups';
export type Participant =
  | { id: string; churchId: string; kind: 'adult'; memberId: string }
  | { id: string; churchId: string; kind: 'child'; childId: string };

export interface MemberContext {
  churchId: string;
  memberId: string;
  role: MemberRole;
  userId: string;
}
```

DB 타입은 생성 결과를 기반으로 사용하되 애플리케이션에서 타입 금지 규칙을 우회하지 않는다. FormData·URL·외부 응답은 입력 스키마 또는 검증된 파서로 허용 형태만 추출한다. 예외 처리에서는 불필요한 예외 변수를 선언하지 않거나 명확한 결과 타입을 사용한다. 라이브러리의 내부 타입 정의는 변경하지 않는다.

## 5. 미션·랭킹·연중 기능 구현

### 5.1 트랜잭션의 기준

사용자가 미션 완료 또는 보호자 대리 완료 요청을 보내면 서버는 승인된 소속, 행위자와 참여 주체, 캠페인 기간과 대상, 미션 유효성 및 현재 교회 기준 반복주기를 검증한다. 클라이언트는 점수 값을 제출하지 않는다. 원본 activity_event와 미션 기록은 원자적으로 처리한다. 승인 필요 시 pending, 아니면 completed; 고유 제약으로 동시 요청 및 재시도에서도 점수가 한 번만 발생한다. 기존 기록을 반환하는 멱등 응답을 구현한다. 정정/반려/취소는 감사 이벤트와 함께 트랜잭션으로 반영한다.

연중 활동은 특별기도회 이벤트 원본과 구분되는 표시 영역이다. 동일 활동이 해당 행사와 연중 내역 모두에 보이더라도 `activity_events` 하나로 참조한다. 행사 간 점수 합산은 별도이며 기간 랭킹은 활성 행사만 선택하여 계산한다.

```ts
export interface CompleteMissionInput {
  missionId: string;
  participantId: string;
  localRecordDate: string; // 사용자 선택 날짜, 서버에서 기간/권한 재검증
}
export type CompleteMissionResult =
  | { ok: true; completionId: string; status: CompletionStatus; creditedPoints: number; alreadyRecorded: boolean }
  | { ok: false; reason: 'not_authorized' | 'outside_period' | 'not_eligible' | 'invalid_input' | 'failed' };
```

### 5.2 랭킹 계산

개인: 캠페인에 포함된 고유 참여자 승인 점수 합산, 동점 경쟁 순위(1,1,3), 선택 공개 성인만 실제 이름 대신 별칭 표시. 그룹: N = 캠페인 스냅샷 대상 인원, P = 1건 이상 승인된 고유 참가자, T = 승인 점수 합산, 참여율 P/N×100, 평균 T/N. N=0 그룹 제외. 같은 참여자 여러 그룹 소속 시 해당 그룹 각각 한 번 기여. 교회 전체 T는 개인 기준 고유 집계. 비교용 수치는 원본 값으로 정렬하고 화면에서만 반올림한다.

```ts
export interface GroupScore {
  groupId: string;
  eligible: number;
  active: number;
  totalPoints: number;
}
export interface GroupRank extends GroupScore {
  rank: number;
  participationRate: number;
  averagePoints: number;
}
// 예시: 분모가 0이면 랭킹 제외. 참여율과 평균이 같으면 공동순위.
export function rankGroups(groups: readonly GroupScore[]): GroupRank[] {
  const sorted = groups.filter(g => g.eligible > 0).map(g => ({
    ...g, participationRate: g.active / g.eligible * 100, averagePoints: g.totalPoints / g.eligible,
  })).sort((a, b) => b.active * a.eligible - a.active * b.eligible
    || b.totalPoints * a.eligible - a.totalPoints * b.eligible
    || a.groupId.localeCompare(b.groupId));
  let rank = 0;
  return sorted.map((g, index) => {
    const previous = sorted[index - 1];
    if (!previous || g.active * previous.eligible !== previous.active * g.eligible
      || g.totalPoints * previous.eligible !== previous.totalPoints * g.eligible) rank = index + 1;
    return { ...g, rank };
  });
}
```

운영 랭킹은 DB에서 권한 제한된 집계로 계산하고 TS 함수는 순위 단위 테스트 검증에 활용한다. 정수 분수 비교 시 데이터 규모에 따른 안전 정수 범위도 확인한다. 데이터 규모 확장 시 DB numeric 및 윈도우 함수를 사용한다. 공개 응답에는 개인 비공개 데이터나 원자료가 포함되지 않는다.

### 5.3 하늘 랭킹 디자인

- 화면 상단 빛나는 십자가, 빛 기둥·구름·별을 조합한 독창적인 SVG/CSS 구성. 실제 순위에 따라 높이가 변하고 동점 위치 동일, 현재 사용자/소속 강조.
- 모바일은 세로 경로에 적합한 높이, PC는 넓은 하늘 지도와 오른쪽 정확한 순위 리스트. 개인/그룹 탭, 그룹 유형 필터, 기간 선택 및 내 진행률 카드 제공.
- 랭킹 위치는 참여 순위이지 신앙 가치가 아님을 안내. 이름표 대비, 순위/점수 텍스트, 주요 버튼 접근성. `prefers-reduced-motion` 대응, 로딩·빈 상태·동점·오류·종료 상태 구분.
- 시각화 좌표는 순위에 따라 결정하고 실제 달성 진행률은 별도 표시. 인원 수가 많으면 상위와 내 주변 순위만 시각화하며 전체는 목록에서 탐색한다.

## 6. 화면·동작 및 API 계약

| 화면/경로 | 화면 구성과 완료 조건 | 데이터/행위 |
|---|---|---|
| `/` | 서비스 소개/로그인 링크/교회 선택 | 인증 세션 |
| `/login`, `/join` | 로그인, 교회 가입 요청, 승인 대기 | 인증/교회 가입 |
| `/c/[churchSlug]` | 오늘 미션, 행사 배너, 도장, 말씀, 최근 글, 진행률 | 홈 요약 |
| `/missions` | 출석 캘린더, 오늘/전체, 내·자녀 전환, 완료/승인 상태 | 미션 목록/완료 |
| `/rankings` | 십자가 그래픽, 개인/그룹 순위, 내 위치, 점수·참여율 | 캠페인 집계 |
| `/bible` | 오늘 말씀 참조, 공식 성경읽기 버튼, 읽기 완료, 추천 진입 | 참조/활동 |
| `/journal` | 내 날짜별 일지·새 글/사진, 저장·공개 범위 | 본인 일지 CRUD |
| `/journal/[entryId]` | 상세/편집/삭제, 말씀·설교 추천 카드 | 권한 체크 후 조회 |
| `/journal/[entryId]/recommendations` | 말씀 참조/추천 이유, 추천 설교 카드, 공식 성경 및 영상 보기 | 주제 추천 |
| `/community` | 현재 교회 공개 가능 피드, 검색/더 보기 | 피드 쿼리 |
| `/community/[entryId]` | 댓글/공감/공유/신고 및 삭제 제어 | 글 권한 검사 |
| `/settings` | 교회 전환/그룹 소속/별칭/공개 선택/동의/탈퇴 | 내 설정 |
| `/children` | 아동 연결 요청/승인 상태·대리 기록 전환 | 보호자 링크 |
| `/notifications` | 읽지 않은 알림/읽음 처리 | 본인 알림 |
| `/admin/*` | 회원·그룹·보호자 승인, 행사·미션, 집계/신고/추천 영상 설정 | 교회 관리자 범위 |
| `/platform/churches` | 교회 개설 승인·상태 | 운영자 전용 |

경로 표의 `/missions` 등은 `/c/[churchSlug]` 하위 실제 경로를 뜻한다. 브라우저 직접 접근 및 새로고침에서도 권한 검증 필수. 공개 랜딩 이외의 개인 데이터 경로에는 검색엔진 색인 방지 및 안전한 공유 미리보기를 적용한다.

### 주요 변경 API/서버 기능 계약 예시

| 기능 | 방법 | 검증·응답 |
|---|---|---|
| 가입 신청/승인 | POST join, POST admin/members/:id/approve | 초대 만료, 교회 관리자 범위 |
| 보호자 연결 | POST guardian-links, PATCH approval | 승인된 가족 연결만 |
| 미션 | POST missions/complete, POST admin/completions/:id/decision | 서버 점수, 중복 방지, 승인 결과 |
| 순위 | GET rankings?campaignId=&view=group | 교회·캠페인 권한, 페이지 제한 |
| 일지 | POST entries, PATCH/DELETE entries/:id | 본인, 공개 그룹 ACL, 입력 제한 |
| 사진 | POST entries/:id/media, GET authorized media | 글 권한, 파일 검증, 제한된 URL |
| 댓글/공감 | POST comments, DELETE comments/:id, PUT/DELETE reactions | 글 열람 권한, 작성자, 멱등 |
| 신고 | POST reports, PATCH admin/reports/:id | 대상 유효성·관리자 범위 |
| 추천 | POST recommendations/preview 또는 GET entries/:id/recommendations | 본인 글 또는 본인 작성 중 내용. 공개글의 타인 기도문 자동 외부 분석 금지 |
| 설교 관리 | POST admin/sermons/sync, PATCH admin/sermons/:id/tags | 교회별 허용 채널, 서버 API 키, 호출 제한 |

HTTP 코드는 성공 200/201, 잘못된 입력 400, 인증 필요 401, 권한 없음 403 또는 정보 노출을 방지하는 404, 일시 장애 503 등으로 일관화한다. Next.js Server Actions와 Route Handlers 중 하나를 목적에 맞게 사용하고 공통 서비스 함수에서 권한/검증을 처리한다.

## 7. 기도 일지·사진·커뮤니티 상세

- 제목 선택, 본문 필수, 사진 선택, 임시 저장/수정/삭제, 작성일과 말씀 참조 선택. 기본 공개 범위 `private`, 교회/선택 그룹 공개는 명시적인 선택으로만 변경한다.
- 파일은 서버에서 허용 MIME/파일 실제 내용/최대값 판정 후 재인코딩, 안전한 경로 생성, EXIF 제거, 비공개 저장소로 기록한다. 글/파일 생성 중 오류가 생기면 미완료 데이터를 정리한다.
- 상세 접근 시 회원 status와 글 공개 범위를 검증. 사진 접근은 글의 ACL에 종속되며 짧은 유효기간 URL 또는 인증된 응답을 제공한다. 공개 철회 후 새 접근을 금지하고 URL 잔여 기간을 최소화한다. 썸네일 또한 동일 권한 적용.
- 공감은 사용자별 고유 조합, 선택/해제 가능, 댓글·신고는 상태 및 처리 사유 기록. 글의 비공개 전환 후 타인이 댓글/사진 등을 읽을 수 없게 한다.
- 공유는 로그인/교회에 접근 권한이 있는 대상만 볼 수 있는 일반 링크. 앱 외부 미리보기에 기도 내용이나 이름·사진을 넣지 않는다. Web Share 지원 시 사용, 지원하지 않으면 링크 복사.
- 보호자의 자녀 미션 기록 화면에 아동 본문·사진 게시 기능을 혼합하지 않는다. 아동에게 직접적인 공개 커뮤니티 계정을 만들지 않는다.

## 8. 추가 요구사항 — 기도 내용 기반 말씀·설교 추천

### 8.1 사용자 경험

기도 일지 편집/저장 화면의 `관련 말씀 추천` 버튼으로 기도문에서 연관 주제를 찾는다. 예: '앞날이 불안하고 가족을 위해 기도합니다'라는 가상의 입력 → 위로·평안·가족 주제 → 빌립보서 4:6–7, 이사야 41:10 등의 **구절 참조 후보**. 이는 기능 설명용 예시이며 실제 추천 정확성은 교회 검토 카탈로그에 따라 달라진다.

카드에는 `추천 말씀: 빌립보서 4:6–7`, 주제 태그 `불안·평안`, 간단하고 조심스러운 추천 이유, `자세히 보기`를 제공한다. 상세에서 관련 성경 참조 목록, 공식 성경 사이트 버튼, 관련 설교 영상 0~3개 카드(제목, 썸네일, 날짜, 유튜브 보기)를 보여준다. 본문을 복사하지 않는다. 해당 채널에서 관련 영상을 찾지 못하면 '관련 영상이 아직 없습니다'와 채널 방문 버튼을 표시한다. 추천은 기도 응답을 예측하거나 하나님의 뜻을 단정하는 기능이 아니다.

```mermaid
flowchart TD
  A[기도 일지 작성] --> B[추천 요청]
  B --> C[앱 내부 주제 분류]
  C --> D[검토된 말씀 참조 추천]
  C --> E[허용 채널 설교 검색]
  D --> F[추천 카드와 상세]
  E --> F
  F --> G[공식 성경·유튜브 이동]
```

### 8.2 추천 데이터·알고리즘

초기 설계는 별도 생성형 AI API 없이 충분히 작동하도록 한다. 교회에서 검토한 주제(감사, 용서, 평안, 가족, 회복, 인도, 사랑, 신뢰, 두려움 등)마다 한국어 키워드/동의어/말씀 참조를 저장한다. 앱 내부의 단순 매칭 및 가중치로 상위 1~3개 주제를 선정하고 승인된 구절 참조를 반환한다. 같은 구절은 중복 제거하며 낮은 점수는 추천하지 않는다. 사용자가 주제를 직접 수정하거나 태그를 선택할 수 있다. 일반적인 자유문장 이해는 키워드 방식에 한계가 있어 결과 없음 상태와 관리자 카탈로그 보완 기능을 제공한다.

```ts
export interface ScriptureTopic {
  id: string; label: string; terms: readonly string[]; verseReferences: readonly string[];
}
export interface TopicMatch { topic: ScriptureTopic; score: number; }

// 초안: 앱 내부에서만 분석. 원문을 YouTube 검색어나 로그에 넣지 않는다.
export function matchTopics(prayer: string, catalog: readonly ScriptureTopic[]): TopicMatch[] {
  const normalized = prayer.normalize('NFKC').toLocaleLowerCase('ko-KR');
  return catalog.map(topic => ({ topic, score: topic.terms.reduce((score, term) =>
    score + (normalized.includes(term.normalize('NFKC').toLocaleLowerCase('ko-KR')) ? 1 : 0), 0) }))
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score || a.topic.id.localeCompare(b.topic.id))
    .slice(0, 3);
}
```

선택적 자연어 AI 개선은 별도 동의 및 개인정보 처리 검토 후에만 추가한다. 원문을 임의로 외부 LLM/분석 업체에 전달하지 않으며, 모델이 생성한 구절은 실제 유효한 책·장·절 카탈로그로 검증해야 한다. 성경 역본 본문 생성 또는 복제를 하지 않는다. 추천 결과를 게시글 공개 전환으로 해석하지 않는다.

### 8.3 유튜브 연동 설계

- 초기 사용자 지정 채널: [@msvchphoto](https://www.youtube.com/@msvchphoto). 다교회 앱이므로 모든 교회에 그 채널을 강제로 지정하지 않고 해당 교회의 관리자가 채널 주소를 지정·승인하는 방식으로 구성한다.
- YouTube Data API v3 `channels.list(part=snippet,contentDetails,forHandle=@msvchphoto)`로 채널 ID와 업로드 플레이리스트 ID를 확인한다. 사용자 제공 핸들만 확인되었고 실제 채널 ID·영상 목록은 아직 키 없이 검증하지 못했다. 다른 채널로 자동 대체하지 않는다.
- 추천은 승인 채널의 공개 영상 메타데이터(제목·설명·게시일·썸네일·영상 ID)만 사용한다. 우선 채널 업로드 목록 또는 관리자 지정 설교 목록 동기화, 제목·설명과 주제 태그로 내부 매칭. 보조 검색은 `search.list(type=video,channelId=...,q=일반 주제어)`로 해당 채널만 제한한다. 기도문 전체, 사용자 이름·아동·건강·가족사, IP/식별자 등을 검색어에 넣지 않는다. 가능하면 미리 동기화해 추천 요청마다 YouTube에 정보를 전송하지 않는다.
- 동일 영상 ID 중복 제거, 비공개/삭제/재생 제한 상태 처리, 채널 ID 일치 확인, 주제 관련도 점수가 낮으면 제외. 설교가 아닌 공지·행사 영상을 관리자 제외 가능하게 한다. 본문/자막 다운로드 없이 공개 메타데이터 및 관리자 검토 태그만 사용하며, API 데이터 보관·갱신 정책에 맞춰 메타데이터를 재검증한다.
- 영상 카드는 공식 유튜브 링크로 재생 가능하고, 임베드 허용 영상이면 사용자가 누른 후 공식 IFrame 플레이어를 선택적으로 표시한다. 자동 재생 없음, 재생 제한 시 공식 YouTube로 보기, 플레이어를 열기 전 제3자 요청 및 관련 안내 고려.
- API 키는 서버 환경변수 `YOUTUBE_API_KEY`로 관리하고 API 제한 설정. 쿼터·타임아웃·장애 대비 캐시/동기화와 관리자 제공 목록 사용. 공식 쿼터 문서에는 현재 기본 search.list 일 100회와 기타 API 일 10,000 단위 기본 한도가 안내되어 있으므로 배포 전 Google Cloud Console에서 실제 할당량을 다시 확인한다.

```ts
export function channelSearchUrl(channelId: string, topic: string): URL {
  const url = new URL('https://www.googleapis.com/youtube/v3/search');
  url.searchParams.set('part', 'snippet');
  url.searchParams.set('type', 'video');
  url.searchParams.set('channelId', channelId); // 서버에서 확인한 채널만 사용
  url.searchParams.set('q', topic); // 사전 정의된 일반 주제어만, 기도 원문 금지
  url.searchParams.set('maxResults', '10');
  return url;
}
```

API 호출은 서버에서 키를 추가하고 로그가 키 또는 개인 정보를 포함하지 않도록 처리한다. API 응답은 타입 검증 후 필요한 필드만 추출한다. 영상 재생과 말씀 추천은 각각 분리하여 외부 API 장애 시에도 말씀 참조 추천과 일지 작성이 동작한다.

추가 조사 공식 출처(2026-12-01):

- YouTube Data API [Channels: list / forHandle](https://developers.google.com/youtube/data/reference/rest/v3/channels/list)
- [Search: list / 채널 제한 검색](https://developers.google.com/youtube/data/reference/rest/v3/search/list)
- [PlaylistItems: list](https://developers.google.com/youtube/data/reference/rest/v3/playlistItems/list)
- [Quota Calculator](https://developers.google.com/youtube/data/determine_quota_cost)
- [YouTube Embedded Players](https://developers.google.com/youtube/player_parameters)
- [대한성서공회 성경플랫폼](https://bible.bskorea.or.kr/)

## 9. 구현 단계별 체크리스트 (전부 미완료)

완료한 단계는 실제 확인 결과와 명령·테스트 결과를 함께 기록하고 `[x]`로 갱신한다. 검증 실패나 외부 설정 미완료는 완료 표시하지 않는다. 단계의 각 소기능을 완료할 때도 typecheck를 실행한다.

### 0. 프로젝트 초기화

- [ ] P00-01 신규 프로젝트 저장 위치·Git 브랜치 확인. 기존 소스가 나타나면 먼저 읽고 계획 갱신.
- [ ] P00-02 Next.js/React/TS 설치, lockfile, 기본 실행, lint/typecheck/build/test 스크립트 설정.
- [ ] P00-03 TS strict, noImplicitAny, noUncheckedIndexedAccess 등을 활성화하고 자체 코드에서 금지 타입을 사용하는 AST 검사 또는 ESLint 규칙 작성. 외부 라이브러리 정의와 생성 타입은 별도 검토 대상.
- [ ] P00-04 공통 에러 결과·입력 스키마·환경변수 검증, `.env.example`, 비밀키 제외 `.gitignore`.
- [ ] P00-05 테스트 러너와 E2E 환경 초기화. 개발 서버·typecheck·lint 기본 확인.

### 1. DB·인증·교회 격리

- [ ] P01-01 Supabase 프로젝트/로컬 테스트 연결 방식 확인. DB 마이그레이션 및 seed 구성; 더미 교회 A/B 데이터만 사용.
- [ ] P01-02 교회, 사용자, 교회 멤버, 역할 및 초대 스키마, 제약, RLS 생성.
- [ ] P01-03 이메일 로그인·가입·세션·로그아웃·교회 승인 및 교회 전환 UI.
- [ ] P01-04 교회 개설·관리자 승인, 권한 분리 및 교회 상태 관리.
- [ ] P01-05 교회별 독립 조회/변경·서버 인가 테스트. 미승인/탈퇴 회원 차단.

### 2. 조직·보호자 관리

- [ ] P02-01 그룹 유형·그룹 CRUD 및 성도 복수 소속·관리자 배정.
- [ ] P02-02 그룹 리더 권한, 소속 변경 이력 조회.
- [ ] P02-03 아동 프로필 생성·보호자 연결 신청 및 관리자 승인, 철회·수정 흐름.
- [ ] P02-04 보호자 내/자녀 선택 컴포넌트 및 승인 여부 표시. 아동 직접 로그인 차단.
- [ ] P02-05 권한·복수 소속·교회 경계·아동 승인 테스트.

### 3. 미션·캠페인·연중 기록

- [ ] P03-01 캠페인, 기준 명단, 미션, 원본 활동, 완료·감사 테이블과 제약.
- [ ] P03-02 관리자 행사/기간/대상/배점/반복/승인 설정 및 시작 명단 확정.
- [ ] P03-03 미션 완료 트랜잭션·승인/반려/정정·서버 점수·중복 방지.
- [ ] P03-04 홈 요약/일별 미션·출석 스탬프/연중 활동 달력/기록 상태.
- [ ] P03-05 내·자녀 대리 기록 및 같은 아동 중복 입력 방지.
- [ ] P03-06 기간 종료/과거 행사 조회/리셋 아닌 기록 보관; 자정·중복·취소·그룹 이동 테스트.

### 4. 랭킹/하늘 시각화

- [ ] P04-01 개인·그룹 랭킹 DB 집계, 참가율/인당 평균/총점, 교회 고유 합계.
- [ ] P04-02 동점·0명·복수 소속·미참여·아동 이름 비노출·정정 후 순위 검증.
- [ ] P04-03 십자가 SVG/CSS, 반응형 좌표·목록/필터/탭/내 위치/내 목표 진행률.
- [ ] P04-04 시각화 디자인 품질·모션 감소·접근성/모바일 테스트.

### 5. 말씀·기도 일지·커뮤니티

- [ ] P05-01 성경 참조 관리, 오늘 말씀, 공식 연결·읽기 완료 미션. 본문 저장하지 않음.
- [ ] P05-02 일지 CRUD, 작성·임시 저장·편집, 날짜/검색, 비공개 기본과 공개 전환.
- [ ] P05-03 사진 업로드/재인코딩/비공개 저장/RLS, 만료 URL·삭제/실패 정리.
- [ ] P05-04 교회·그룹 피드, 글 상세, 댓글 CRUD, 공감 토글/카운트.
- [ ] P05-05 안전한 공유 링크, 신고/관리자 처리·알림/읽음 처리.
- [ ] P05-06 비공개 일지·미션 별개, 글 권한·사진 접근·공개 철회·공감 중복 테스트.

### 6. 말씀·설교 추천 (추가)

- [ ] P06-01 말씀 참조·주제 및 검토 가능한 매핑 카탈로그 생성, 참고 예시와 관리자 검토 UI.
- [x] P06-02 앱 내 기도문 주제 매칭, 빈 입력/관련 없음/다중 주제/부적절한 단정 자제, 원문 외부 전송 없음 테스트. 단위 테스트 및 코드 확인: 추천은 내부 참조 카탈로그이며 영상 요청에는 주제 ID만 포함한다. 실제 브라우저 네트워크 통합 검증은 P06-08에 남겨 둔다.
- [ ] P06-03 교회별 채널 승인 설정, 핸들→채널ID→업로드 플레이리스트 확인; 사용자 지정 `@msvchphoto` 연결 설정.
- [ ] P06-04 공식 YouTube API 메타데이터 동기화 및 제한된 채널 검색, API 키 서버 처리, 오류/쿼터/캐시 대응.
- [ ] P06-05 제목·태그·말씀 참조 매칭, 비공개/삭제 영상 제외, 관리자가 추천 영상 승인/태그 수정.
- [ ] P06-06 일지 추천 버튼, 말씀·설교 상세, 공식 성경/YouTube 이동 및 임베드 허용 시 재생 구현.
- [ ] P06-07 API 키 없는 환경에서도 추천 구절 및 관리자 등록 영상/채널 링크 안내 동작 확인. 실제 키와 채널 데이터 확인은 운영 연결 전 필수.
- [ ] P06-08 가짜/없는 영상 사용 금지, 교회 간 채널 분리, 일지 비공개·API 요청 데이터 최소화 테스트.

### 7. 반응형·관리 기능 통합

- [ ] P07-01 공통 레이아웃(모바일 하단 메뉴+PC 사이드바), 교회 로고/브랜딩, 로딩·빈 상태·오류 상태.
- [ ] P07-02 관리자 요약: 행사 참여 현황, 그룹/회원/아동 승인, 미션/신고/영상 설정.
- [ ] P07-03 개인 설정/별칭 공개/알림/탈퇴 및 동의·철회 안내, 개인정보 고지 화면(초안은 운영자 검토 표시).
- [ ] P07-04 360/390/768/1280px, 글자 확대·키보드·스크린 리더·긴 한국어 텍스트 확인.
- [ ] P07-05 선택적 PWA 기본 manifest 및 앱 아이콘 검토. 오프라인 민감정보 캐싱 없음.

### 8. 최종 검증·운영 준비

- [ ] P08-01 전체 단위·통합·E2E 및 DB 정책 테스트, typecheck/lint/build/금지 타입 검사 통과.
- [ ] P08-02 수백 명 사용 가정의 페이지네이션/랭킹 조회/사진 용량/서버 부하 점검. 개인정보가 로그/캐시/공유에 노출되지 않는지 방어적 검토.
- [ ] P08-03 테스트 환경에서 실제 사용 흐름 재현, 실패·빈 상태·느린 네트워크·외부 링크 장애 확인.
- [ ] P08-04 README: 설치·실행/환경변수/DB migration/운영·백업·복구/게시물 및 아동 관리/추천 채널 설정 절차.
- [ ] P08-05 실제 운영 설정(도메인, Supabase, 메일, OAuth, YouTube, 개인정보, 최초 관리자 등) 구분 및 후속 작업 안내. 권한·키 미제공 사항은 명시.
- [ ] P08-06 모든 실제 작업 항목과 검증 결과를 PLAN에 기록하고 완료된 PLAN을 `archive/PLAN_YYYY-MM-DD.md`로 보관. 완료 후 원본과 날짜별 보관본 상태를 확인한다.

## 10. 테스트 기준 및 품질 게이트

| 단계 | 핵심 재현 시나리오 | 기대 결과 |
|---|---|---|
| 인증 | 미승인/다른 교회/탈퇴 계정 | 해당 데이터 읽기·쓰기 금지 |
| 조직 | 여선교회+목장에 속한 한 사람 | 개인 1건, 각 그룹 1회, 교회 합계 1회 |
| 보호자 | 보호자 2명 동일 자녀·동일 일자 미션 동시 요청 | 승인 연결자만 가능, 점수 한 번 |
| 기간 | 23:59/00:00 KST 및 행사 종료 | 날짜·행사 유효성 정확, 기간별 기록 독립 |
| 랭킹 | 90%/90%/60% 참여율, 동점·0명 | 평균으로 두 번째 정렬, 동점 같은 등수, 0명 제외 |
| 일지 | 비공개 글·권한 없는 그룹·외부 링크 | 본문/사진/댓글 노출 없음 |
| 사진 | 잘못된 형식·큰 파일·실패 업로드 | 거부 또는 안전한 정리, EXIF 제거 |
| 댓글/공감 | 중복 요청, 삭제·비공개 전환 | 중복 없음, 카운트 및 권한 정확 |
| 추천 | 빈 내용, 키워드 0개, 여러 주제, 외부 장애 | 안전한 안내, 말씀 추천 독립 동작 |
| 영상 | 타 교회 채널·삭제 영상·검색 한도·제한 재생 | 허용된 출처만, 링크 대체/없음 안내 |
| 반응형 | 모바일·PC·키보드·글자 확대 | 메뉴/랭킹/폼 모두 사용 가능 |

구현 시 각 단계에서 실행 예정:

```bash
npm run typecheck
npm run lint
npm run test
# 기능별 통합 테스트 및 DB 정책 검증
npm run test:e2e
npm run build
```

실행 결과가 실패하면 계속 작업하여 원인 제거 후 재실행한다. 실제 환경의 제약 때문에 실행 자체가 불가능한 경우 해당 검증을 미완료로 남기고 이유 및 복구 요건을 적는다. 소스가 없으므로 지금은 이 명령을 실행하지 않았다.

## 11. 실제 운영 준비·사용자 후속 설정

| 영역 | 필요한 설정 |
|---|---|
| GitHub | 신규 저장소 명·소유자·가시성·브랜치 확정 |
| 인프라 | Supabase 서울 리전 등 선정, 프로젝트 URL/공개 키 및 안전한 서버 키 설정, 운영 DB 마이그레이션(실데이터 없는 테스트 먼저) |
| 로그인 | 운영 SMTP, 인증 리다이렉트, 선택 카카오 개발자 앱 설정 |
| YouTube | Google Cloud 프로젝트, YouTube Data API v3 활성화, 제한된 서버 API 키, 교회 채널 소유/승인 확인 |
| 콘텐츠 | 미션명/배점/기간, 참여 정책, 말씀 참조 카탈로그와 설교 태그 검토 |
| 교회 운영 | 최초 플랫폼/교회 관리자, 교회/그룹 생성, 보호자 승인 절차, 개인정보 고지 및 보관·삭제 정책 |
| 배포 | 배포 서비스와 도메인, HTTPS, 비밀키 관리, 비용/백업/오류 모니터링 |

로컬 Docker/CLI 미설치와 운영 API 키 미제공은 구현 전 해결하거나 실제 연동을 구분하여 테스트한다. 가상 데이터만 보는 데모와 실제 로그인·DB를 사용하는 운영 모드를 명확히 분리한다. API 키·계정 권한·실제 외부 배포 승인 없이 운영 준비가 끝났다고 주장하지 않는다.

## 12. 승인 및 아카이브

- [x] 기존 작업 위치·연구 문서 확인 및 신규 프로젝트임을 명시.
- [x] 구현 예정 파일 구조·데이터 모델·화면·API·코드 스니펫·테스트·체크리스트 작성.
- [x] 추가 요청인 기도문 기반 말씀 및 `@msvchphoto` 설교 추천 설계·공식 문서 조사.
- [x] 사용자 구현 지시/승인(2026-12-01).
- [ ] 구현 체크리스트 완료 및 실행 증거 기록.
- [ ] 완료 후 후속 설정 안내, 날짜별 아카이브.

## 13. 구현 진행 기록 — 2026-12-01

### 현재 산출물

- Next.js/React/TypeScript 프로젝트 초기 설정: `package.json`, `tsconfig.json`, ESLint 설정, `.env.example`, `next.config.ts`, 세션 프록시.
- 가상 체험 앱: `src/components/PrayerApp.tsx`, 기본 반응형 화면, 출석·미션·그룹/개인 랭킹·말씀·일지·사진·공감·댓글·자녀 대리 기록·관리자 가상 기능. 가상 데이터는 세션 상태로만 관리하며 운영 DB와 분리한다.
- 실제 운영용 화면/서버 기능: `/login`, `/church`, `/church/[slug]`, `/platform/churches`, 인증 갱신, 초대/가입·승인, 교회별 관리자, 미션·일지·사진·댓글·공감, 설교 채널 설정과 추천. 실제 실행과 DB 연결을 확인하지 못했으므로 완료로 처리하지 않는다.
- `supabase/migrations/202612010001_initial.sql`, `202612010002_admin.sql`: 교회·조직·보호자·활동·게시물·댓글 및 저장소 정책, 순위·미션 트랜잭션, 운영자 승인 등의 SQL 초안. 실제 Supabase에 적용/검증하기 전의 소스이며 운영 적용 금지.
- `src/lib/domain.ts`, `src/app/api/sermons/route.ts`: 순위와 내부 키워드 추천, 교회 승인 채널 한정 공식 YouTube 메타데이터 검색. 키가 없거나 권한이 없으면 결과 대신 상태 안내; 조회된 실제 영상은 아직 확인하지 못했다.
- `tests/unit/domain.test.ts`, `tests/e2e/demo.spec.ts`, `supabase/tests/README.md`: 단위 테스트, 예정 브라우저 검증, DB 정책 검증 시나리오.
- `outputs/prayer-app-preview.html`: 설치 없이 열 수 있는 별도 오프라인 체험 파일. 운영 구현 및 DB/YouTube 검증을 대체하지 않는다. 가상 데이터만 사용하고 새로 고침하면 초기화된다.
- `README.md`: 설치·실행 및 실제 서비스 연결 방법, 현재 제약 설명.

### 체크리스트 상태 설명

| 단계 | 상태 | 확인된 구현/남은 검증 |
|---|---|---|
| 0 | 소스 작성, 실행 차단 | npm 패키지 설치·lockfile·typecheck/lint/build 실행 환경 복구 필요 |
| 1 | 소스 작성, DB 검증 대기 | 마이그레이션 실제 적용, 교회 격리/RLS/세션 시험 필요 |
| 2 | 일부 소스 작성 | 그룹 소속·보호자 승인 연결 작성; 리더 권한, 변경 이력 및 대리 기록 통합 검증 필요 |
| 3 | 소스 작성, 통합 대기 | 미션 중복·기간 SQL 및 UI 작성; DB 트랜잭션 동시성/연중 기록/정정 통합 검증 필요 |
| 4 | 단위 검증 완료, 통합 대기 | 랭킹 산식 5개 테스트 통과; 실제 DB 집계, 시각화 및 반응형 브라우저 검증 필요 |
| 5 | 일부 소스 작성 | 공식 말씀 연결/일지/사진/공감/댓글/공유/신고 소스 작성; DB·파일·권한 및 세부 기능 검증 필요 |
| 6 | 내부 추천 테스트 통과 | 말씀 주제·참조 4개 테스트 통과; 실제 채널 ID·영상·쿼터·재생 및 관리자 큐레이션 연동 추가 필요 |
| 7 | 소스 작성, 실행 차단 | 공통 테마 및 반응형 CSS, 관리자 UI; 모바일/접근성 실제 확인과 세부 설정·고지 보완 필요 |
| 8 | 미완료 | 전체 typecheck/린트/빌드/E2E/DB 통합 인증 및 운영 검토, 이후 아카이브 |

### 실제 검증 결과

- `npm install --no-audit --no-fund --fetch-retries=0 --fetch-timeout=20000`: **실패** — `ENOTFOUND registry.npmjs.org` (DNS 조회 실패). 의존성 설치 및 lockfile 생성 불가.
- `npm run test`: **통과** — Node 내장 테스트 러너 11/11 성공, 실패 0. 그룹 참여율·평균·동점·빈 그룹, 기도문 추천, 구절 참조, 한국 시간 자정 및 멱등 키 테스트.
- 비 JSX TypeScript 파일 `node --experimental-strip-types --check`: **통과** — 11개, 실패 0건. 이것은 문법 검사이며 전체 TypeScript 타입 검사와 동일하지 않다.
- 자체 TS/TSX 소스에서 금지 타입 문자열 검색: 직접 사용 검출 없음. 설치 후 AST 기반 ESLint/typecheck로 재검증 필요.
- 독립 HTML 미리보기: CSS 내장 및 JavaScript 문법 검사 통과. 실제 브라우저 E2E는 미실행.
- `npm run typecheck`: **차단** — `tsc` 미설치.
- `npm run lint`: **차단** — `eslint` 미설치.
- `npm run build`: **차단** — `next` 미설치.
- `npm run test:e2e`: **차단** — `playwright` 미설치.
- Supabase DB 통합: 환경 URL/키 및 Docker/CLI 미제공, 실제 마이그레이션 미실행.
- YouTube 실제 설교: `YOUTUBE_API_KEY` 미제공, 채널 ID·실제 영상 목록 미검증.

### 재개 조건 및 남은 작업

1. npm 레지스트리 접근이 가능한 환경에서 의존성 설치를 완료하고 `package-lock.json`을 생성한다. 실제 TypeScript 오류가 있으면 수정한다.
2. 테스트 Supabase 설정과 마이그레이션을 검증하고, 실제 운영용 권한·교회 간 격리·사진 삭제·동시 미션 테스트를 수행한다.
3. 사용자가 지정한 채널의 API 키를 안전한 서버 환경변수로 설정하여 채널과 영상 확인 및 추천 품질을 검증한다.
4. 남은 세부 운영 기능과 UI 조정을 완료하고 전체 QA를 통과한 뒤 완료 체크박스를 갱신한다. 미완료 PLAN은 완료 아카이브로 옮기지 않는다.

**현재 상태: 구현 소스 및 가상 체험 산출물 제공, 운영 앱 통합 검증 완료되지 않음.**

### 2026-12-01 제공 명단 기반 조직 구성 변경

- 남선교회 4개(1~4), 여선교회 8개(1~8), 목장 32개(1~28 및 31~34)를 독립 그룹으로 반영했다. 29·30목장은 명단에 없어 생성하지 않는다. 그룹 유형은 남선교회, 여선교회, 목장으로 구분했다.
- React 체험 데이터, 오프라인 HTML 미리보기, 테스트 seed, 신규 교회 기본 조직 생성 SQL에 반영했다. 기존 부서(아동부·청소년부·청년부)는 유지했다. 목자·부목자 개인 성명은 조직 종류 설정에 포함하지 않았으며 실제 소속 및 역할 배정은 추후 권한 확인 후 관리한다.
- 실제 운영 DB는 아직 연결되지 않았으므로 마이그레이션 적용 및 운영 검증은 미완료다. 가상 인원수와 점수는 실제 교회 통계가 아니다.
- 변경 후 단위 테스트 13/13 통과(조직 명단 2개 포함), 독립 미리보기 JavaScript 문법 검사 통과. 전체 타입 검사는 `tsc` 미설치로 차단된 상태를 유지한다.

### 2026-12-01 QR 간편 참여 요청 반영

- 일반 성도는 기존 이메일·비밀번호 가입 및 개별 승인 대신 교회 관리자 발급 QR로 참여한다. 입력 필드는 닉네임, 소속 목장, 소속 선교회(여·남선교회, 소속 없음) 세 가지뿐이다. 관리자 인증은 유지한다.
- QR 유효 기간과 최대 참여 인원을 설정하고 QR 이미지 저장·링크 복사를 제공한다. 토큰의 해시만 DB에 저장한다. 운영 QR에는 배포된 HTTPS 주소가 필요하다.
- `202612010003_qr_join.sql`에서 QR 조회, 익명 인증 사용자 멤버십, 참여자·그룹·현재 진행 중인 캠페인 명단 등록을 트랜잭션으로 처리한다. 그룹은 초대한 교회 소유의 활성 그룹만 선택 가능하고 QR 재참여 시 기존 회원 기록 유지. 기존 캠페인 시작 명단 고정 정책은 신규 QR 참가자에 한하여 보완하여 가입 후 집계 분모에 포함한다.
- 가입 화면 `/join/[slug]`와 관리자 QR 발급, React 및 독립 HTML 체험 첫 화면을 수정했다. 기기/브라우저 세션 유지가 전제이며, 쿠키 삭제·로그아웃 시 기존 기록 복구가 어려울 수 있다. 실제 QR 발급 및 익명 로그인 검증에는 운영 DB·배포 주소·의존성 설치가 필요하다.
- Supabase Anonymous Sign-Ins를 테스트 환경에서 활성화하고 만료/소진/재참여/다른 교회 그룹 입력 거절/진행 행사 참여/익명 계정 남용 방지 검증 후 배포한다. 운영 연결이 없어 현재 완료 처리하지 않는다.
- 변경 후 단위 테스트 17/17 통과, 비 JSX TypeScript 문법 검사 14개 통과, 독립 HTML JavaScript 문법 검사 통과. 전체 타입 검사는 여전히 `tsc` 미설치로 실행 차단.
