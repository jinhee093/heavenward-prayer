import type {ReactNode} from 'react';

const icons = {
  home: <><path d="m3 11 9-8 9 8M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></>,
  missions: <><rect x="5" y="4" width="14" height="17" rx="3"/><path d="m8 13 3 3 5-6M9 4V3h6v1"/></>,
  bible: <><path d="M12 20c-3-2-6-3-10-2V5c4-1 7 0 10 2 3-2 6-3 10-2v13c-4-1-7 0-10 2V7"/><path d="M5 9c2 0 3 0 4 1m6 0c1-1 2-1 4-1"/></>,
  rankings: <><path d="M8 4h8v5a4 4 0 0 1-8 0V4Zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 1v5m-4 2h8"/></>,
  settings: <><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/></>,
  journal: <><path d="M11 5H5v15h15v-6M9 15l1-4L19 2l3 3-9 9-4 1Z"/></>,
  community: <path d="M12 20 4 12a4.8 4.8 0 0 1 7-7l1 1 1-1a4.8 4.8 0 0 1 7 7l-8 8Z"/>,
  children: <><circle cx="12" cy="8" r="4"/><path d="M8 21v-4m8 4v-4M4 16l4-3h8l4 3"/></>,
  admin: <><path d="M12 3 4 6v6c0 5 5 8 8 10 3-2 8-5 8-10V6l-8-3Z"/><path d="m9 12 2 2 4-4"/></>,
};

export type Destination=keyof typeof icons;
export const mobileTabs = [
  ['home','홈'],['bible','말씀'],['missions','미션'],['rankings','랭킹'],['settings','내 정보'],
] as const;

const shortcuts = [
  ['missions','오늘의 미션','오늘 참여할 활동 확인'],
  ['bible','말씀 읽기','성경 본문과 설교 보기'],
  ['journal','묵상 일지','기도와 묵상 기록'],
  ['rankings','하늘 랭킹','팀·개인 순위 확인'],
] as const;

const extraLinks = [
  ['community','공동체'],['children','자녀 기록'],['admin','관리자'],
] as const;

function icon(id:Destination) {
  return <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">{icons[id]}</svg>;
}

function item(id:Destination,content:ReactNode,onNavigate?: (id:Destination)=>void,active?:Destination) {
  const props={className:'destination destination-'+id,'aria-current':active===id?'page' as const:undefined};
  return onNavigate
    ? <button key={id} type="button" {...props} onClick={()=>onNavigate(id)}>{content}</button>
    : <a key={id} {...props} href={'#'+(id==='home'?'overview':id)}>{content}</a>;
}

export function MobileNavigation({active,onNavigate}:{active?:Destination;onNavigate?: (id:Destination)=>void}) {
  return <nav className="mobile-nav app-tabs" aria-label="주 메뉴">
    {mobileTabs.map(([id,label])=>item(id,<><span className="tab-icon">{icon(id)}</span>{label}</>,onNavigate,active))}
  </nav>;
}

export function HomeShortcuts({onNavigate,admin=false}:{onNavigate?: (id:Destination)=>void;admin?:boolean}) {
  return <nav className="home-shortcuts" aria-label="홈 바로가기">
    <div className="shortcut-grid">{shortcuts.map(([id,label,detail])=>item(id,<><span className="shortcut-icon">{icon(id)}</span><strong>{label}</strong><small>{detail}</small><span className="shortcut-arrow" aria-hidden="true">›</span></>,onNavigate))}</div>
    <div className="extra-shortcuts">{extraLinks.filter(([id])=>admin||id!=='admin').map(([id,label])=>item(id,<>{icon(id)}{label}</>,onNavigate))}</div>
  </nav>;
}
