'use client';

import { useActionState } from 'react';
import { createManagedChurch } from '../app/church/actions';

export default function AddChurchForm({slug}:{slug:string}) {
  const [state,action,pending]=useActionState(createManagedChurch,{ok:false,message:''});
  return <form action={action} className="card">
    <h3>교회 추가</h3>
    <p className="muted">새 교회 공간을 만들면 현재 계정이 그 교회의 관리자가 됩니다.</p>
    <input type="hidden" name="slug" value={slug}/>
    <div className="field"><label>교회 이름<input name="churchName" required maxLength={80}/></label></div>
    <div className="field"><label>교회 주소 이름<input name="churchSlug" required pattern="[a-z0-9][a-z0-9\-]{0,62}" maxLength={63} placeholder="예: my-church"/></label></div>
    <button className="button" disabled={pending}>교회 개설</button>
    {state.message&&<p role="status">{state.message}</p>}
  </form>;
}
