'use client';

import { useActionState } from 'react';
import { createWorshipQr, type InviteState } from '../app/church/actions';

const initial:InviteState={code:'',message:'',url:'',qr:''};

export default function WorshipQrForm({slug,missions}:{slug:string;missions:{id:string;name:string}[]}) {
  const [state,action,pending]=useActionState(createWorshipQr,initial);
  return <form action={action} className="card">
    <h3>현장 예배 인증 QR</h3>
    <p className="muted">예배 시간에만 작동하는 QR입니다. 이미지를 저장해 예배당에 붙여 주세요.</p>
    <input type="hidden" name="slug" value={slug}/>
    {missions.length?<>
      <div className="field"><label>행사<select name="missionId" required>{missions.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label></div>
      <div className="field"><label>인증 시작 (한국 시간)<input name="beginsAt" type="datetime-local" required/></label></div>
      <div className="field"><label>인증 종료 (한국 시간)<input name="endsAt" type="datetime-local" required/></label></div>
      <button className="button" disabled={pending}>현장 예배 QR 생성</button>
    </>:<p className="notice">행사를 먼저 등록해 주세요.</p>}
    {state.message&&<p role="status">{state.message}</p>}
    {state.qr&&<>
      {/* The QR is already rendered at print resolution by the server. */}
      <img src={state.qr} alt="현장 예배 인증 QR 코드" width={300} height={300} style={{maxWidth:'100%',height:'auto'}}/>
      <p><a className="button secondary" href={state.qr} download="heavenward-worship-qr.png">인쇄용 QR 이미지 저장</a></p>
    </>}
  </form>;
}
