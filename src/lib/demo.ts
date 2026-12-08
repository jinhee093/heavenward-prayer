import type { Campaign, Entry, GroupScore, Mission, Person } from './domain';
import { koreanDate, missionaryGroups, shepherdGroups } from './domain';

export const demoCampaign:Campaign={id:'campaign-1',name:'2026 특별기도회',description:'말씀과 기도로 함께 걸어가는 21일',start:'2026-12-01',end:'2026-12-21',status:'active'};
export const demoMissions:Mission[]=[
 {id:'attendance',title:'오늘의 출석',description:'오늘도 함께 기도의 자리에 나아가요.',icon:'✓',points:10,approval:false,completed:false,status:null},
 {id:'prayer',title:'하루 기도',description:'잠시 멈추고 하나님께 마음을 전해요.',icon:'✦',points:5,approval:false,completed:false,status:null},
 {id:'bible',title:'말씀 읽기',description:'오늘의 성경 말씀을 묵상해요.',icon:'▤',points:5,approval:false,completed:false,status:null},
 {id:'journal',title:'기도 일지',description:'감사와 기도의 마음을 기록해요.',icon:'✎',points:5,approval:false,completed:false,status:null},
 {id:'service',title:'특별 예배 참여',description:'예배에 함께 참여한 마음을 남겨요.',icon:'♧',points:10,approval:true,completed:false,status:null},
];
export const demoPeople:Person[]=[{id:'me',name:'은혜의 걸음',child:false,groups:['1여선교회','1목장'],points:65,rankOptIn:true},{id:'child1',name:'하늘이',child:true,groups:['아동부'],points:25,rankOptIn:false},{id:'p2',name:'믿음의 씨앗',child:false,groups:['청년부'],points:95,rankOptIn:true},{id:'p3',name:'빛의 여정',child:false,groups:['1남선교회','1목장'],points:80,rankOptIn:true},{id:'p4',name:'평안한 마음',child:false,groups:['2여선교회','2목장'],points:65,rankOptIn:true}];
// 아래 인원과 점수는 조직별 화면을 확인하기 위한 가상 수치이며 실제 교회 통계가 아니다.
export const demoGroups:GroupScore[]=[...missionaryGroups.map((g,i)=>{
  const size=18+i%5; const active=size-2-i%4;
  return {id:`missionary-${i+1}`,name:g.name,size,active,total:active*(52+i%4*3)};
}),...shepherdGroups.map((g,i)=>{const size=10+i%5;const active=size-1-i%3;return {id:`shepherd-${i+1}`,name:g.name,size,active,total:active*(48+i%5*2)};}),{id:'g3',name:'청년부',size:30,active:25,total:1560},{id:'g5',name:'아동부',size:15,active:12,total:600},{id:'g6',name:'청소년부',size:14,active:10,total:420}];
export const demoEntries:Entry[]=[{id:'e1',author:'빛의 여정',authorId:'p3',title:'오늘도 감사한 하루',body:'작은 일상 속에서 사랑을 발견한 하루였습니다. 우리 모두의 가정에 평안이 가득하기를 기도합니다.',date:koreanDate(),visibility:'church',groups:[],images:[],likes:8,liked:false,comments:[{id:'c1',author:'믿음의 씨앗',body:'함께 기도할게요!'}]},{id:'e2',author:'믿음의 씨앗',authorId:'p2',title:'함께 걷는 믿음',body:'새롭게 시작하는 일에 주님의 인도하심을 구합니다. 서로 격려하며 오늘도 한 걸음 나아가요.',date:koreanDate(),visibility:'church',groups:[],images:[],likes:5,liked:false,comments:[]}];
