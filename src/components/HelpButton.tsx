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
        <dd>완료된 미션의 배점을 합산합니다. 승인형 미션은 관리자가 승인한 뒤 활동한 날짜에 반영됩니다. 날짜는 한국 시간 기준입니다.</dd>
        <dt>팀·개인 순위</dt>
        <dd>개인은 누적점수순입니다. 팀은 조회 기간에 미션을 완료한 팀원의 비율을 먼저 보고, 같으면 인당 평균 점수를 비교합니다. 활동 당시 소속 팀에만 점수가 들어가며 동점은 공동 순위입니다.</dd>
        <dt>그래프와 엑셀</dt>
        <dd>하늘 랭킹에서 시작일과 종료일을 고르면 두 날짜를 포함해 집계합니다. 그래프의 점에 마우스를 올리거나 키보드로 이동하면 그날 점수와 누적점수가 보입니다. 점을 클릭하거나 탭하면 상세 내역을 볼 수 있습니다. 엑셀은 화면과 같은 조회 기간의 순위를 내려받습니다.</dd>
        <dt>개인 순위 공개</dt>
        <dd>관리자는 시상에 필요한 개인 점수를 볼 수 있습니다. 다른 참가자에게는 내 정보에서 별칭 공개에 동의한 사람의 점수만 보입니다.</dd>
      </dl>
    </dialog>
  </>;
}
