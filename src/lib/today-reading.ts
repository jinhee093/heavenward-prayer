import extras from './scripture-questions.json';

export type TodayReading = { id: number; reference: string; summary: string; question: string; choices: string[]; answer: number };

const readings: TodayReading[] = [
  { id:0, reference:'마태복음 11:28–30', summary:'예수님은 무거운 짐으로 지친 사람들을 자신에게 부르십니다. 온유하고 겸손하신 예수님께 배울 때 마음에 쉼을 얻습니다.',
    question:'예수님은 무거운 짐을 지고 지친 사람들에게 무엇을 약속하시나요?', choices:['더 무거운 짐','마음의 쉼','높은 자리'], answer:1 },
  { id:1, reference:'요한복음 5:2–9', summary:'예수님은 오랫동안 병을 앓던 사람을 찾아가셨습니다. 예수님의 말씀을 들은 그는 자리에서 일어나 걸었습니다.',
    question:'예수님은 병이 오래된 사람에게 무엇을 하라고 하셨나요?', choices:['일어나 자리를 들고 걷기','물결이 일기를 기다리기','친구들을 찾아가기'], answer:0 },
  { id:2, reference:'이사야 41:10–14', summary:'하나님은 두려워하는 이들에게 함께하시겠다고 말씀하십니다. 그들을 굳세게 하시고 손을 붙들어 도우십니다.',
    question:'하나님은 두려워하는 이들에게 무엇을 약속하시나요?', choices:['혼자 견디게 두시기','어려움을 숨기라고 하시기','함께하시고 도와주시기'], answer:2 },
];

export function todayReading(day: string) {
  const offset=(Date.parse(day)-Date.parse('2026-12-01'))/86_400_000;
  const reading=readings[((offset % readings.length) + readings.length) % readings.length] ?? readings[0]!;
  return {...reading,extra:extras[reading.id]??[]};
}

const verifiedSermons: Record<string,{id:string;title:string}> = {
  '마태복음 11:28–30':{id:'9NAoC5FPolM',title:'나는 마음이 온유하고 겸손하니'},
  '요한복음 5:2–9':{id:'o36zPCaoL7g',title:'38년의 기다림'},
  '이사야 41:10–14':{id:'WdEPB-H_5dw',title:'세상이 나를 작게 만들 때'},
};

export function sermonForPassage(reference:string) {
  return Object.hasOwn(verifiedSermons,reference) ? verifiedSermons[reference] : undefined;
}
