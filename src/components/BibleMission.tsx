'use client';

import { useActionState, useId, useRef, useState } from 'react';
import { answerScripture, type Quiz, type VerificationState } from '../app/church/actions';
import { bibleUrl } from '../lib/domain';
import TodaySermon from './TodaySermon';

export type QuizFields = Omit<Quiz,'id'>;
const initial: VerificationState = {ok:false,message:''};

export function ScriptureReading({quiz}: {quiz:QuizFields}) {
  return <>
    <h3>오늘의 말씀 · {quiz.reference}</h3>
    <p>{quiz.summary}</p>
    <p><a href={bibleUrl} target="_blank" rel="noopener noreferrer">공식 성경에서 본문 읽기</a></p>
    <TodaySermon key={quiz.reference} reference={quiz.reference}/>
  </>;
}

export function ScriptureQuestion({quiz}: {quiz:QuizFields}) {
  return <>
    <ScriptureReading quiz={quiz}/>
    <fieldset className="quiz-choices">
      <legend>{quiz.question}</legend>
      {quiz.choices.map((choice,index)=><label key={choice}>
        <input type="radio" name="choice" value={index} required/>{choice}
      </label>)}
    </fieldset>
  </>;
}

export default function BibleMission({slug,missionId,quiz,participants}:{
  slug:string;missionId:string;quiz:Quiz;participants:{id:string;name:string}[];
}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const title=useId();
  const [state,action,pending]=useActionState(answerScripture,initial);
  const [opened,setOpened]=useState(false);
  return <>
    <button type="button" className="button small" disabled={!participants.length} onClick={()=>{
      setOpened(true);
      dialog.current?.showModal();
    }}>참여</button>
    <dialog className="app-dialog" ref={dialog} aria-labelledby={title} onClose={()=>setOpened(false)}>
      <div className="section-heading"><h2 id={title}>말씀 읽기 인증</h2>
        <button type="button" className="button ghost small" onClick={()=>dialog.current?.close()}>닫기</button></div>
      {opened&&<form action={action}>
        <input type="hidden" name="slug" value={slug}/>
        <input type="hidden" name="missionId" value={missionId}/>
        <input type="hidden" name="quizId" value={quiz.id}/>
        <label>참여자<select name="participantId" required>{participants.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <ScriptureQuestion quiz={quiz}/>
        <button className="button" disabled={pending||state.ok}>정답 확인</button>
        {state.message&&<p role="status">{state.message}</p>}
      </form>}
    </dialog>
  </>;
}
