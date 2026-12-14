import { useState } from 'react';
import { m } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, BriefcaseBusiness, Clock3, FileText } from 'lucide-react';
import { labs } from '../data/labs';
import { dateLabel, fields, rankMatches, skills } from '../data/platform';
import { Empty, Intro, LinkRow, Sections, SelectField } from './platform-ui';

export function Experiences({initialTab,workspace,onOpen}) {
  const [tab,setTab] = useState(initialTab ?? 'cases');
  const [field,setField] = useState('');
  const drafts = labs.filter(lab=>workspace.drafts[lab.id]);
  const recommended = rankMatches(labs,workspace.profile);
  const ordered = [...new Set([...recommended,...labs])].filter(lab=>!field || lab.field===field);
  const finished = workspace.runs.map(run=>({run,lab:labs.find(lab=>lab.id===run.labId)})).filter(({lab})=>lab);
  return <div className="platform-page">
    <Intro label="Experience Lab" title="Попробуйте профессию" description="Соберите решение по брифу и отправьте на ручную проверку. Работы и отзывы остаются в этом браузере."/>
    <div className="section-toolbar">
      <Sections group="lab-tab" label="Разделы лаборатории" tabs={[['cases','Все кейсы'],['drafts',`В работе · ${drafts.length}`],['history',`Мои решения · ${finished.length}`]]} value={tab} onChange={setTab}/>
      {tab==='cases' && <SelectField label="Направление" value={field} onChange={setField} options={ [['','Все направления'],...Object.entries(fields)] }/>}
    </div>
    {tab==='history' ? finished.length ? <div className="dashboard-panel glass">
      {finished.map(({run,lab})=><LinkRow key={run.id} title={lab.title} note={`${run.state||"Архив"} · ${lab.role} · ${dateLabel(run.completedAt)}`} icon={FileText} onClick={()=>onOpen('lab-run',run.id)}/>)}
    </div> : <Empty title="История пока пуста" text="После сдачи кейса здесь будет работа с решениями и разбором." action="Выбрать кейс" onAction={()=>setTab('cases')}/>
    : tab==='drafts' && !drafts.length ? <Empty title="Кейсов в работе нет" text="Первое решение можно попробовать за одну короткую сессию." action="Выбрать кейс" onAction={()=>setTab('cases')}/>
    : <div className="lab-list">{(tab==='drafts' ? drafts : ordered).map((lab,index)=>{
      const draft = workspace.drafts[lab.id];
      return <m.article className="lab-card glass" key={lab.id} data-spotlight whileHover={{x:2}} transition={{duration:.16}}>
        <span className="lab-index" aria-hidden="true">{String(index+1).padStart(2,'0')}</span>
        <div><div className="eyebrow">{fields[lab.field]} · {lab.role}</div><h3>{lab.title}</h3><p>{lab.scenario}</p>
          <div className="tag-list">{lab.skills.slice(0,3).map(key=><span className="tag" key={key}>{skills[key]}</span>)}</div></div>
        <div className="lab-meta"><span><Clock3 size={15}/>{lab.minutes} мин. · {lab.level}</span>
          {draft && <span className="status-new">Этап {draft.step+1} из {lab.steps.length}</span>}
          <button className="button secondary" onClick={()=>onOpen('lab',lab.id)}>{draft?'Продолжить':'Открыть кейс'} <ArrowUpRight size={15}/></button></div>
      </m.article>;
    })}</div>}
  </div>;
}

function Materials({lab}) {
  return <dl className="lab-materials">{lab.materials.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

function valid(answer){
 const words=answer?.note?.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
 return words.length>=8 && new Set(words).size>=6;
}
export function LabDetail({lab,draft,onDraft,onFinish,onReview}) {
  const [result,setResult] = useState(null);
  const [started,setStarted] = useState(Boolean(draft));
  const step = draft?.step ?? 0;
  const answers = draft?.answers ?? [];
  const current = lab.steps[step];
  const answer = answers[step] ?? {choice:null,note:''};
  const completed = answers.filter(valid).length;
  const ready = valid(answer);

  function updateAnswer(patch) {
    const next = [...answers];
    next[step] = {...answer,...patch};
    onDraft(lab.id,{step,answers:next});
  }
  function nextStep() {
    if (!ready) return;
    if (step + 1 < lab.steps.length) {
      onDraft(lab.id,{step:step+1,answers});
    } else if (completed === lab.steps.length) {
      const run = onFinish(lab.id,answers);
      setResult(run);
    }
  }
  if (result) return <RunDetail lab={lab} run={result}/>;

  return <>
    <div className="eyebrow detail-kicker"><BriefcaseBusiness size={15}/> {fields[lab.field]} · {lab.role}</div>
    <h2 id="dialog-title">{lab.title}</h2>
    {!started ? <>
      <p className="dialog-lead">{lab.scenario}</p>
      <div className="tag-list lab-tags"><span className="tag">{lab.level}</span><span className="tag">≈ {lab.minutes} минут</span>
        {lab.skills.map(key=><span className="tag" key={key}>{skills[key]}</span>)}</div>
      <section className="detail-section"><h3>Материалы для работы</h3><Materials lab={lab}/></section>
      <section className="detail-section">
        <p className="muted">На каждом этапе предложите своё решение. Используйте данные из брифа, объясните компромисс и укажите риск. Автоматических оценок нет. Проверка доступна только локальному администратору.</p>
        <button className="button primary" onClick={()=>{onDraft(lab.id,{step:0,answers:[]});setStarted(true);}}>Начать кейс <ArrowRight size={17}/></button>
        {onReview && <button className="button secondary lab-review-shortcut" onClick={onReview}>Прошлая работа</button>}
      </section>
    </> : <>
      <details className="lab-source"><summary>Бриф и материалы</summary><p>{lab.scenario}</p><Materials lab={lab}/></details>
      <div className="lab-progress"><span>Этап {step+1} из {lab.steps.length}</span><span>{completed} готово</span></div>
      <progress max={lab.steps.length} value={completed} aria-label="Завершённые этапы"/>
        <m.section className="lab-step" key={step} initial={{opacity:0,y:4}} animate={{opacity:1,y:0}} transition={{duration:.12}}>
          <h3>{current.title}</h3><p>{current.brief}</p>
          <details className="lab-source"><summary>Сравнить возможные подходы</summary>
            <ul className="requirements">{current.choices.map(c=><li key={c.label}>{c.label}</li>)}</ul>
          </details>
          <label className="platform-field"><span>{current.prompt}</span>
            <textarea rows="6" maxLength="1200" placeholder="Что вы предлагаете? На какие факты опираетесь? Как проверите результат?" value={answer.note} onChange={event=>updateAnswer({note:event.target.value})}/>
          </label>
          <small className="platform-note">Не менее 8 слов, из них 6 разных. Черновик сохраняется на устройстве.</small>
        </m.section>
      {step===lab.steps.length-1 && <p className="platform-note">Решение попадёт в очередь этого браузера. Смотреть отзыв можно в разделе «Мои решения».</p>}
      <div className="lab-controls">
        <button className="button secondary" disabled={step===0} onClick={()=>onDraft(lab.id,{step:step-1,answers})}><ArrowLeft size={16}/> Назад</button>
        <button className="button primary" disabled={!ready || (step===lab.steps.length-1 && completed!==lab.steps.length)} onClick={nextStep}>{step+1===lab.steps.length?'На проверку':'Следующий этап'} <ArrowRight size={16}/></button>
      </div>
    </>}
  </>;
}

export function RunDetail({lab,run,revise,reviewing=false}) {
 return <>
  <div className="eyebrow detail-kicker">{run.state||'Архив'} · {dateLabel(run.completedAt)}</div>
  <h2 id={reviewing?undefined:'dialog-title'}>{lab.title}</h2>
  {run.reply?<blockquote className="lab-note">Комментарий · {run.reply}</blockquote>:<p className="dialog-lead">{run.state?'Решение сохранено в локальной очереди. Автоматическая оценка не выставляется.':'Работа из предыдущей версии.'}</p>}
  {run.state==='На доработку'&&revise&&<button className="button primary" onClick={revise}>Доработать решение</button>}
  {reviewing&&<Materials lab={lab}/>}
  {lab.steps.map((step,i)=><section className="detail-section" key={i}>
    <h3>{i+1}. {step.title}</h3><p>{step.brief} {step.prompt}</p>
    {run.answers[i]?.choice!=null&&<p>{step.choices[run.answers[i].choice]?.label}</p>}
    <blockquote className="lab-note">{run.answers[i]?.note}</blockquote>
  </section>)}
 </>
}
