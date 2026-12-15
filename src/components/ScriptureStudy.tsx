const studies:Record<string,{background:string;summary:string;notes:[string,string][];book:string;map?:[string,string]}> = {
  '마태복음 11:28–30':{
    background:'마태복음 11장은 세례 요한의 질문과 예수님의 응답에서 시작합니다. 장 끝에서 예수님은 지친 사람들에게 자신에게 와서 배우라고 초대합니다.',
    summary:'온유하고 겸손하신 예수님께 배우는 사람은 마음에 쉼을 얻습니다.',
    notes:[['28절','예수님은 무거운 짐에 지친 사람을 직접 부르시며 쉼을 약속하십니다.'],['29절','멍에는 짐을 끌 때 쓰는 도구입니다. 여기서는 예수님의 가르침을 받아 그분께 배우는 삶을 비유합니다.'],['30절','가벼운 짐이라는 말은 예수님의 초대가 지친 사람에게 어떤 의미인지 설명합니다.']],
    book:'mat',
  },
  '요한복음 5:2–9':{
    background:'유대인의 명절에 예수님이 예루살렘에 오십니다. 양문 근처 베데스다 연못에서 오래 병을 앓던 사람을 만나는 장면입니다.',
    summary:'예수님은 오랫동안 기다려 온 사람을 만나, 일어나 자리를 들고 걸으라고 말씀하십니다.',
    notes:[['2–4절','연못과 그곳에서 기다리는 사람들이 사건의 배경입니다. 4절은 일부 현대 번역에서 각주로 처리됩니다.'],['5–7절','삼십팔 년은 그 사람이 겪은 병의 길이를 보여 줍니다. 그는 연못에 들어갈 때 도와줄 사람이 없다고 말합니다.'],['8–9절','그가 자리를 들고 걷는 모습이 회복을 보여 줍니다. 안식일이었다는 사실은 이어지는 논쟁과 연결됩니다.']],
    book:'jhn',
    map:['예수님 시대의 예루살렘','https://bible.bskorea.or.kr/resources/study/nkt_maps/kidron_valley_nkt_m2'],
  },
  '이사야 41:10–14':{
    background:'이사야 40–55장은 예루살렘이 무너진 뒤 바빌론에 끌려간 유다 백성을 향한 위로의 말씀을 담고 있습니다.',
    summary:'하나님은 두려워하는 백성과 함께하시며, 그들을 붙들고 도우시겠다고 약속하십니다.',
    notes:[['10절','두려워하지 말라는 권면의 근거는 하나님이 함께하신다는 약속입니다.'],['11–12절','백성을 압박하는 대적의 힘이 오래가지 않을 것이라고 말합니다.'],['13–14절','손을 붙든다는 표현은 도움을 가까이서 주시는 모습을 그립니다. 구속자는 위협에서 건져내시는 분을 가리킵니다.']],
    book:'isa',
  },
};

export default function ScriptureStudy({reference}:{reference:string}) {
  const study=Object.hasOwn(studies,reference)?studies[reference]:undefined;
  const root='https://bible.bskorea.or.kr/resources/study';
  if(!study)return <aside className="scripture-study" aria-label="성경 탐구자료">
    <h3>본문 이해하기</h3>
    <a href={root} target="_blank" rel="noopener noreferrer">대한성서공회 성경탐구자료</a>
  </aside>;
  return <aside className="scripture-study" aria-label="성경 배경과 주석">
    <h3>본문 이해하기</h3>
    <h4>시대와 장소</h4><p>{study.background}</p>
    <h4>핵심 요약</h4><p>{study.summary}</p>
    <h4>절별 읽기 주석</h4>
    <dl>{study.notes.map(([verses,note])=><div key={verses}><dt>{verses}</dt><dd>{note}</dd></div>)}</dl>
    <h4>대한성서공회 자료</h4>
    <ul>
      {study.map&&<li><a href={study.map[1]} target="_blank" rel="noopener noreferrer">성경지도 · {study.map[0]}</a></li>}
      <li><a href={root+'/nkt_intro/'+study.book} target="_blank" rel="noopener noreferrer">성경책 서문 읽기</a></li>
      <li><a href={root} target="_blank" rel="noopener noreferrer">성경탐구자료 더 보기</a></li>
    </ul>
  </aside>;
}
