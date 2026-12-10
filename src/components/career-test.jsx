import { useEffect,useRef } from 'react';
import { ArrowLeft, ArrowRight, Compass, RotateCcw, Sparkles } from 'lucide-react';
import { analyzeCareer, options, questions, traits } from '../data/career';
import { ArrowDot, MajorGlyph, Reveal } from './ui';
import { UniversityLink } from './details';

export const initialTest = {stage:'intro',step:0,answers:[]};

export function CareerTest({ state,setState,onOpen }) {
  const {stage,step,answers} = state;
  const title = useRef(null);
  const navigated = useRef(false);
  useEffect(() => {
    if (navigated.current) title.current?.focus({preventScroll:true});
    navigated.current = true;
  },[stage,step]);

  if (stage === 'intro') return <section className="career-intro glass" data-spotlight>
    <div className="test-intro-art" aria-hidden="true"><Compass strokeWidth={0.55}/></div>
    <div className="career-intro-content">
      <div className="eyebrow"><Compass size={16}/> БЕСПЛАТНАЯ ПРОФОРИЕНТАЦИЯ</div>
      <h1 ref={title} tabIndex={-1}>Какое направление<br/>подходит вам?</h1>
      <p>Разберите свои интересы, стиль мышления и реакцию на неопределённость. В конце получите четыре специальности и список университетов по каждой.</p>
      <button className="button primary" onClick={()=>setState({...state,stage:'questions'})}>Начать тест <ArrowRight size={18}/></button>
      <div className="test-intro-meta"><span>24 вопроса</span><span>Около 7 минут</span><span>Без регистрации</span></div>
    </div>
  </section>;
  if (stage === 'result') {
    const result = analyzeCareer(answers);
    return <Results result={result} title={title} onOpen={onOpen} onRestart={()=>setState(initialTest)}/>;
  }
  const next = () => {
    if (answers[step] == null) return;
    if (step + 1 === questions.length) {
      setState({...state,stage:'result'});
      window.scrollTo(0,0);
    } else setState({...state,step:step+1});
  };
  const choose = value => {
    const updated = [...answers];
    updated[step] = value;
    setState({...state,answers:updated});
  };
  const completed = answers.filter(value => value != null).length;
  return <section className="question-panel glass" data-spotlight>
    <div className="eyebrow"><Compass size={16}/> ПРОФОРИЕНТАЦИЯ</div>
    <div className="progress-label"><span>Вопрос {step+1} из {questions.length}</span><span>Отвечено {completed} из {questions.length}</span></div>
    <progress value={completed} max={questions.length} aria-label="Доля отвеченных вопросов"/>
    <h1 ref={title} tabIndex={-1} id="question-title" key={step}>{questions[step][1]}</h1>
    <div className="answer-list" role="radiogroup" aria-labelledby="question-title">{options.map((option,index)=>
      <label className={'answer ' + (answers[step] === index ? 'chosen' : '')} key={option}>
        <input type="radio" name={'question-'+step} checked={answers[step] === index} onChange={() => choose(index)}/>
        <span className="answer-mark" aria-hidden="true"/>{option}</label>)}</div>
    <div className="question-actions">
      <button className="button secondary" disabled={step===0} onClick={()=>setState({...state,step:step-1})}><ArrowLeft size={18}/> Назад</button>
      <button className="button primary" disabled={answers[step] == null} onClick={next}>{step+1===questions.length ? 'Показать результат' : 'Далее'} <ArrowRight size={18}/></button>
    </div>
  </section>;
}

function Results({result,title,onRestart,onOpen}) {
  const {best,second,scores,balanced,recommendations} = result;
  const pressure = scores.composure < 38
    ? 'При жёстких сроках вам может помочь заранее разбить работу на этапы и договориться о поддержке.'
    : scores.composure > 67
      ? 'По вашим ответам, вам довольно комфортно перестраивать план под давлением и действовать без полной информации.'
      : 'По вашим ответам, реакция на давление зависит от ситуации. Понятные приоритеты могут облегчить работу при резких изменениях.';
  return <>
    <section className="results-hero glass" data-spotlight>
      <div className="eyebrow"><Sparkles size={16}/> РЕЗУЛЬТАТ ПРОФОРИЕНТАЦИИ</div>
      <h1 tabIndex={-1} ref={title}>{balanced ? 'Гибкий профиль интересов' : traits[best].label}</h1>
      <p>{balanced ? 'Ваши ответы показывают близкий интерес к нескольким типам задач. Попробуйте сопоставить занятия по рекомендованным программам.' : traits[best].what}</p>
      <p><b>{traits[second].label}.</b> {traits[second].what}</p>
      <p>{pressure}</p>
      <p><b>Что попробовать.</b> {traits[best].try}</p>
      <button className="button secondary" onClick={onRestart}><RotateCcw size={17}/> Пройти заново</button>
    </section>
    <Reveal><section className="score-section glass" data-spotlight>
      <h2>Ваши интересы и стиль работы</h2>
      <div className="score-grid">{Object.entries(traits).map(([key,trait])=><div key={key}>
        <div className="score-label"><span>{trait.label}</span><b>{scores[key]} / 100</b></div>
        <progress max="100" value={scores[key]} aria-label={trait.label}/>
      </div>)}</div>
      <p className="muted">Самооценка по вашим ответам. Баллы показывают предпочтения, а не уровень способностей.</p>
    </section></Reveal>
    <div className="section-heading"><h2>Подходящие специальности</h2><p>По каждой специальности можно открыть программы и кампусы.</p></div>
    <div className="recommendations">{recommendations.map(({major,schools})=><Reveal key={major.id}>
      <article className="recommendation glass" data-spotlight>
        <button className="recommendation-title" onClick={()=>onOpen('major',major.id)}><MajorGlyph major={major}/><h3>{major.name}</h3><ArrowDot/></button>
        <p>{major.description}</p><h4>Где учиться</h4>
        <div className="detail-links">{schools.map(university=><UniversityLink key={university.id} university={university} onOpen={onOpen}/>)}</div>
      </article>
    </Reveal>)}</div>
  </>;
}
