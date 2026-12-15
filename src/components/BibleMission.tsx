'use client';

import { useActionState, useId, useRef, useState } from 'react';
import { answerScripture, type Quiz, type VerificationState } from '../app/church/actions';
import { ScripturePassage } from './ScriptureLibrary';

export type QuizFields = Omit<Quiz,'id'>;
const initial: VerificationState = {ok:false,message:''};

export function ScriptureQuestion({quiz,showReading=true}: {quiz:QuizFields;showReading?:boolean}) {
  return <>
    {showReading&&<ScripturePassage reference={quiz.reference} summary={quiz.summary}/>}
    <h3>오늘의 말씀 퀴즈 · {quiz.reference}</h3>
    <p>세 문제를 모두 맞히면 말씀 읽기가 인증됩니다.</p>
    {[quiz,...quiz.extra].map((item,questionIndex)=><fieldset className="quiz-choices" key={item.question}>
      <legend>{questionIndex+1}. {item.question}</legend>
      {item.choices.map((choice,index)=><label key={choice}>
        <input type="radio" name={'choice'+questionIndex} value={index} required/>{choice}
      </label>)}
    </fieldset>)}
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
