import {questions,sections,options,traits,analyzeCareer} from '../data/career';
import {UniversityLink} from './details';
export const initialTest={answers:[],step:0,mode:'intro'};
export function CareerTest({state=initialTest,setState,onOpen}){
 const {step,answers,mode}=state;
 const section=Math.floor(step/30);
 function move(patch){setState({...state,...patch});window.scrollTo(0,0)}
 if(mode==='intro')return <section className="survey">
  <small className="eyebrow">Профориентация / 120 вопросов</small><h1>Что вам подходит?</h1>
  <p>Четыре раздела по 30 вопросов. Выбирайте, насколько каждое утверждение похоже на вас. Ответы сохраняются на этом устройстве.</p>
  {sections.map((s,i)=><div className="meter" key={s}><b>0{i+1}　{s}</b><span>{Math.min(30,Math.max(0,answers.length-i*30))} / 30</span></div>)}
  <button className="button primary" onClick={()=>move({mode:'quiz'})}>{answers.length?'Продолжить':'Начать'}</button>
 </section>
 if(mode==='result'){
  const {scores,ranked,parts,recommendations,places}=analyzeCareer(answers);
  const [first,second]=ranked;
  return <section className="survey">
   <small className="eyebrow">Ваш разбор / 120 из 120</small>
   <h1>{scores[first]-scores[ranked.at(-1)]<10?'Разносторонний профиль':traits[first].label}</h1>
   {new Set(answers).size===1&&<p role="status">Все ответы одинаковые, поэтому направления ниже — примеры для сравнения. Для более точного подбора пересмотрите ответы.</p>}
   <p>Это карта предпочтений по вашим ответам, а не измерение способностей. {scores[first]>=60?traits[first].what:'Нет явно выраженного ведущего интереса. Начните с двух разных проб.'} {scores[second]>=60&&traits[second].what}</p>
   {Object.entries(scores).map(([k,v])=><div className="meter" key={k}><span>{traits[k].label}</span><progress max="100" value={v}/><b>{v}/100</b></div>)}
   <h2>Как вам удобнее работать</h2>
   {parts.slice(0,3).map((part,i)=>{
    const keys=ranked.slice().sort((a,b)=>part[b]-part[a]);
    return <p key={i}><b>{sections[i]} · </b>{part[keys[0]]===part[keys.at(-1)]?'Нет выраженного приоритета':traits[keys[0]].label+' и '+traits[keys[1]].label.toLowerCase()}</p>
   })}
   <p>{scores.composure>=65?'Попробуйте короткий проект с меняющимися вводными и публичной защитой.':scores.composure<40?'Начните с проекта с понятным брифом, запасом времени и регулярной обратной связью.':'Попробуйте чередовать спокойную подготовку и короткие командные спринты.'}</p>
   <h2>Учебная среда</h2><p>{places.length?places.join(' · ')+'. При совпадении программы эти регионы показаны первыми.':'Явного предпочтения региона нет. Сравните страны по языку и учебным планам.'} Культурные интересы не влияют на выбор профессии.</p>
   <h2>Четыре направления для пробы</h2>
   {recommendations.map(({major,schools})=><article key={major.id} className="folio-box">
    <button className="text-link" onClick={()=>onOpen('major',major.id)}>{major.ru} ↗</button>
    <p>{major.description} Здесь пригодятся {major.traits.map(t=>traits[t].label.toLowerCase()).join(' и ')}.</p>
    {schools.map(u=><UniversityLink key={u.id} university={u} onOpen={onOpen}/>)}
   </article>)}
   <p>{traits[first].try}</p><div className="platform-actions"><a className="button primary" href="#lab">К практике</a>
   <button className="button secondary" onClick={()=>move({mode:'quiz',step:119})}>Изменить ответы</button>
   <button className="pill" onClick={()=>confirm('Начать заново и очистить ответы?')&&move(initialTest)}>Пройти заново</button></div>
  </section>
 }
 function answer(v){
  const next=[...answers]; next[step]=v;
  move({answers:next,step:Math.min(119,step+1),mode:step===119?'result':'quiz'});
 }
 return <section className="survey">
  <div className="meter"><b>{section+1} / 4 · {sections[section]}</b><span>{step%30+1} из 30</span></div>
  <progress value={step+1} max={120}/><h2 aria-live="polite">{questions[step][1]}</h2>
  <div className="answers">{options.map((o,i)=><button key={i} aria-pressed={answers[step]===i} onClick={()=>answer(i)}>{o}<span>{i+1}</span></button>)}</div>
  <div className="platform-actions"><button className="pill" disabled={!step} onClick={()=>move({step:step-1})}>Назад</button><button className="pill" onClick={()=>move({mode:'intro'})}>Сделать паузу</button>
  {answers.length===120&&<button className="pill" onClick={()=>move({mode:'result'})}>К результатам</button>}</div>
 </section>
}
