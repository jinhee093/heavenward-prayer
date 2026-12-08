'use client';
import { useState } from 'react';
export default function ShareButton({path}:{path:string}){const [status,setStatus]=useState('');async function share(){const url=new URL(path,window.location.origin).toString();try{if(navigator.share){await navigator.share({title:'하늘빛 · 공동체 기도 나눔',url});setStatus('공유했습니다.');}else{await navigator.clipboard.writeText(url);setStatus('링크를 복사했습니다.');}}catch{setStatus('공유하지 못했습니다. 링크를 직접 복사해 주세요.');}}return <span><button type="button" onClick={()=>void share()}>공유</button>{status&&<small role="status">{status}</small>}</span>}
