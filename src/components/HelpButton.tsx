'use client';

import { useId, useRef } from 'react';

export default function HelpButton() {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  return <>
    <button type="button" className="help-button" aria-label="사용 안내" aria-haspopup="dialog"
      onClick={() => dialog.current?.showModal()}>?</button>
    <dialog ref={dialog} className="app-dialog" aria-labelledby={title}>
      <div className="section-heading"><h2 id={title}>하늘빛 사용 안내</h2>
        <button type="button" className="button ghost small" onClick={() => dialog.current?.close()}>닫기</button>
      </div>
      <dl className="help-guide">
        <dt>참여와 팀 배정</dt>
        <dd>초대 QR에서 닉네임을 입력하면 참여할 수 있습니다. 관리자가 팀을 만들고 참가자를 배정합니다.</dd>
        <dt>미션 점수</dt>
        <dd>기도일지는 저장하면 20점이 기록됩니다. 말씀은 퀴즈를 맞혀야 인증됩니다. 현장 예배는 예배당 QR 스캔으로 20점, 온라인 예배는 참여 기록으로 10점입니다. 하루에 예배 방식 하나만 인정하며, 날짜는 한국 시간 기준입니다.</dd>
        <dt>팀·개인 순위</dt>
        <dd>개인은 누적점수순입니다. 팀은 조회 기간에 미션을 완료한 팀원의 비율을 먼저 보고, 같으면 인당 평균 점수를 비교합니다. 활동 당시 소속 팀에만 점수가 들어가며 동점은 공동 순위입니다.</dd>
        <dt>그래프와 엑셀</dt>
        <dd>하늘 랭킹에서 팀별·개인별 순위와 기간을 선택할 수 있습니다. 관리자 화면에서 누적 그래프, 날짜별 상세 점수, 엑셀 다운로드를 이용할 수 있습니다.</dd>
        <dt>개인 순위 공개</dt>
        <dd>관리자는 시상에 필요한 개인 점수를 볼 수 있습니다. 다른 참가자에게는 내 정보에서 별칭 공개에 동의한 사람의 점수만 보입니다.</dd>
      </dl>
    </dialog>
  </>;
}
