'use client';

import { useActionState } from 'react';
import { confirmOnlineWorship } from '../app/church/actions';

export default function OnlineWorship({slug,missionId,participants}:{
  slug:string;missionId:string;participants:{id:string;name:string}[];
}) {
  const [state,action,pending]=useActionState(confirmOnlineWorship,{ok:false,message:''});
  return <form action={action} className="toolbar">
    <input type="hidden" name="slug" value={slug}/>
    <input type="hidden" name="missionId" value={missionId}/>
    <label>참여자<select name="participantId" required>{participants.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <button className="button small" disabled={!participants.length||state.ok||pending}>온라인 예배 참여 기록</button>
    {state.message&&<span role="status">{state.message}</span>}
  </form>;
}
