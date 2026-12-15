'use client';

import { useEffect, useRef, useState } from 'react';
import { redeemWorshipQr, type VerificationState } from '../../actions';

export default function ScanResult({slug}:{slug:string}) {
  const [result,setResult]=useState<VerificationState|null>(null);
  const attempted=useRef(false);
  useEffect(()=>{
    if(attempted.current)return;
    attempted.current=true;
    const token=window.location.hash.slice(1);
    if(token) window.history.replaceState(window.history.state,'',window.location.pathname);
    void redeemWorshipQr(slug,token).then(setResult).catch(()=>{
      setResult({ok:false,message:'연결을 확인한 뒤 QR을 다시 스캔해 주세요.'});
    });
  },[slug]);
  return <main className="card auth">
    <h1>현장 예배 인증</h1>
    <p role="status">{result?.message??'예배 참여를 확인하고 있습니다.'}</p>
    <a className="button" href={'/church/'+slug+'#missions'}>내 참여 기록 보기</a>
  </main>;
}
