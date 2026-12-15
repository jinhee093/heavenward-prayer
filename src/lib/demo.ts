import type { Campaign, Entry, GroupScore, Mission, Person } from './domain';
import { koreanDate } from './domain';

export const demoCampaign:Campaign={id:'campaign-1',name:'2026 특별기도회',description:'말씀과 기도로 함께 걸어가는 21일',start:'2026-12-01',end:'2026-12-21',status:'active'};
export const demoMissions:Mission[]=[
 {id:'attendance',title:'오늘의 출석',description:'오늘도 함께 기도의 자리에 나아가요.',icon:'✓',points:10,approval:false,completed:false,status:null},
 {id:'prayer',title:'하루 기도',description:'잠시 멈추고 하나님께 마음을 전해요.',icon:'✦',points:5,approval:false,completed:false,status:null},
 {id:'bible',title:'말씀 읽기',description:'오늘의 성경 말씀을 묵상해요.',icon:'▤',points:5,approval:false,completed:false,status:null},
 {id:'journal',title:'묵상 일지',description:'감사와 기도의 마음을 기록해요.',icon:'✎',points:20,approval:false,completed:false,status:null},
 {id:'service-qr',title:'현장 예배 참여',description:'예배당의 QR을 스캔하면 인증됩니다.',icon:'♧',points:20,approval:false,completed:false,status:null},
 {id:'service-online',title:'온라인 예배 참여',description:'온라인으로 예배를 드린 뒤 참여를 기록하세요.',icon:'▷',points:10,approval:false,completed:false,status:null},
];
export const demoPeople:Person[]=[{id:'me',name:'은혜의 걸음',child:false,groups:[],points:0,rankOptIn:true},{id:'child1',name:'하늘이',child:true,groups:['아동부'],points:25,rankOptIn:false},{id:'p2',name:'믿음의 씨앗',child:false,groups:['은혜팀'],points:95,rankOptIn:true},{id:'p3',name:'빛의 여정',child:false,groups:['소망팀'],points:80,rankOptIn:true},{id:'p4',name:'평안한 마음',child:false,groups:['소망팀'],points:65,rankOptIn:true}];
// 아래 인원과 점수는 조직별 화면을 확인하기 위한 가상 수치이며 실제 교회 통계가 아니다.
export const demoGroups:GroupScore[]=[{id:'grace',name:'은혜팀',size:1,active:1,total:95},{id:'hope',name:'소망팀',size:2,active:2,total:145}];
export const demoEntries:Entry[]=[{id:'e1',author:'빛의 여정',authorId:'p3',title:'오늘도 감사한 하루',body:'작은 일상 속에서 사랑을 발견한 하루였습니다. 우리 모두의 가정에 평안이 가득하기를 기도합니다.',date:koreanDate(),visibility:'church',groups:[],images:[],likes:8,liked:false,comments:[{id:'c1',author:'믿음의 씨앗',body:'함께 기도할게요!'}]},{id:'e2',author:'믿음의 씨앗',authorId:'p2',title:'함께 걷는 믿음',body:'새롭게 시작하는 일에 주님의 인도하심을 구합니다. 서로 격려하며 오늘도 한 걸음 나아가요.',date:koreanDate(),visibility:'church',groups:[],images:[],likes:5,liked:false,comments:[]}];
