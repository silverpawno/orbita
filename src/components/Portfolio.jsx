import { useState } from 'react';
import { ArrowUpRight, Eye, EyeOff, FileText, Pin, Plus, Printer, Trash2 } from 'lucide-react';
import { labs } from '../data/labs';
import { dateLabel, fields, skills } from '../data/platform';
import { Avatar } from './account';
import { lifeStages, memberHandle, memberName } from '../data/workspace';
import { Empty, Intro, LinkRow, Sections } from './platform-ui';

const types = { project:'Проект', achievement:'Достижение', certificate:'Сертификат', research:'Исследование' };
const emptyWork = {type:'project',title:'',description:'',date:'',url:''};

function WorkForm({work,onSave,onCancel}) {
  const [form,setForm] = useState(()=>work ? {
    id:work.id,type:work.type,title:work.title,description:work.description,date:work.date,url:work.url,
  } : emptyWork);
  const [error,setError] = useState('');
  function handle(event) {
    event.preventDefault();
    const title = form.title.trim();
    const description = form.description.trim();
    const url = form.url.trim();
    if (!title || !description) {setError('Добавьте название и описание.');return;}
    if (url) {
      try {if (!['http:','https:'].includes(new URL(url).protocol)) throw new Error();}
      catch {setError('Введите ссылку в формате https://example.com.');return;}
    }
    onSave({...form,title,description,url});
  }
  return <form className="portfolio-form glass" onSubmit={handle}>
    <h3>{work?'Редактировать работу':'Новая работа'}</h3>
    <div className="form-split">
      <label className="platform-field"><span>Раздел</span><select aria-label="Раздел" value={form.type} onChange={event=>setForm({...form,type:event.target.value})}>
        {Object.entries(types).map(([key,value])=><option key={key} value={key}>{value}</option>)}
      </select></label>
      <label className="platform-field"><span>Дата</span><input type="date" value={form.date} onChange={event=>setForm({...form,date:event.target.value})}/></label>
    </div>
    <label className="platform-field"><span>Название работы</span><input required maxLength="110" value={form.title} onChange={event=>setForm({...form,title:event.target.value})}/></label>
    <label className="platform-field"><span>Ваша роль, вклад и результат</span><textarea required rows="4" maxLength="1600" value={form.description} onChange={event=>setForm({...form,description:event.target.value})}/></label>
    <label className="platform-field"><span>Ссылка на работу или подтверждение</span><input type="url" maxLength="350" placeholder="https://" value={form.url} onChange={event=>setForm({...form,url:event.target.value})}/></label>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="platform-actions"><button className="button primary" type="submit">Сохранить работу</button><button type="button" className="button secondary" onClick={onCancel}>Отмена</button></div>
  </form>;
}

function ProfileFields({profile,onUpdate}) {
  const [age,setAge] = useState(profile.age);
  const [bio,setBio] = useState(profile.bio);
  const [saved,setSaved] = useState(false);
  return <form className="portfolio-form glass" onSubmit={event=>{
      event.preventDefault();
      onUpdate({age,bio:bio.trim()});
      setSaved(true);
    }}>
    <h2>О себе и карьерные интересы</h2>
    <div className="form-split">
      <label className="platform-field"><span>Возраст для рекомендаций</span><input aria-label="Возраст для рекомендаций" type="number" min="12" max="99" value={age} onChange={event=>{setAge(event.target.value);setSaved(false);}}/></label>
      <label className="platform-field"><span>Коротко о себе</span><textarea rows="2" maxLength="480" value={bio} onChange={event=>{setBio(event.target.value);setSaved(false);}}/></label>
    </div>
    <div className="platform-actions"><button className="button primary" type="submit">Сохранить профиль</button>{saved && <span role="status" className="platform-note">Данные сохранены</span>}</div>
  </form>;
}

function Choices({title,items,selected,onToggle}) {
  return <section className="portfolio-form glass">
    <h2>{title}</h2>
    <div className="tag-list">{Object.entries(items).map(([key,label])=><button className={'pill '+(selected.includes(key)?'active':'')}
      key={key} aria-pressed={selected.includes(key)} onClick={()=>onToggle(key)}>{label}</button>)}</div>
  </section>;
}

function orderedWorks(works) {
  return [...works].sort((a,b)=>Number(Boolean(b.pinned))-Number(Boolean(a.pinned)));
}

function WorkCard({work,children}) {
  return <article className="work-card glass">
    <div className="eyebrow">{types[work.type]}{work.date && ' · '+dateLabel(work.date)}</div>
    {work.pinned && <span className="platform-note portfolio-pin"><Pin size={12}/> Закреплено</span>}
    <h3>{work.title}</h3><p>{work.description}</p>
    {work.url && <a className="text-link" href={work.url} target="_blank" rel="noreferrer">Открыть материалы <ArrowUpRight size={14}/></a>}
    {children}
  </article>;
}

export function Portfolio({initialTab,account,workspace,onProfile,onInterest,onSkill,onWork,onDelete,onOpen,onAuth}) {
  const [tab,setTab] = useState(initialTab ?? 'build');
  const [form,setForm] = useState(null);
  const [confirm,setConfirm] = useState('');
  const {profile,runs} = workspace;
  return <div className="platform-page">
    <Intro label="Мастерская" title="Портфолио" description="Превратите опыт в короткие кейсы для резюме, заявки или своего сайта. Скачайте подборку без публичного профиля."
      aside={<div className="platform-actions"><button className="button secondary" onClick={()=>onOpen('portfolio-preview','preview')}>Собрать PDF <ArrowUpRight size={16}/></button>
        <button className="button secondary" onClick={onAuth}>{account?'Мой профиль':'Войти'}</button></div>}/>
    {!account && <p className="guest-note">Вы редактируете гостевое портфолио. Профиль аккаунта хранится отдельно.</p>}
    <Sections group="portfolio-tab" label="Разделы портфолио" tabs={[['build','Мастерская'],['profile','Навыки'],['works',`Работы · ${profile.works.length}`],['lab',`Симуляции · ${runs.length}`]]}
      value={tab} onChange={setTab}/>
    {tab==='build'&&<Builder profile={profile} onProfile={onProfile} onWork={onWork} runs={runs} show={setTab}/>}
    {tab==='profile' && <div className="portfolio-columns">
      {account?<section className="folio-box"><h2>Какие навыки показать?</h2><p>Оставьте только те, которые можете подтвердить примером из работ. Отмеченные навыки войдут в PDF.</p></section>:<ProfileFields profile={profile} onUpdate={onProfile}/>}
      <div className="portfolio-stack">
        <Choices title="Карьерные интересы" items={fields} selected={profile.interests} onToggle={onInterest}/>
        <Choices title="Навыки" items={skills} selected={profile.skills} onToggle={onSkill}/>
      </div>
    </div>}
    {tab==='works' && <div className="portfolio-stack">
      <div className="section-toolbar"><h2>Мои работы</h2><button className="button primary" onClick={()=>setForm({id:'new'})}><Plus size={16}/> Добавить работу</button></div>
      {form && <WorkForm key={form.id} work={form.id==='new'?null:form} onCancel={()=>setForm(null)} onSave={work=>{onWork(work);setForm(null);}}/>}
      {profile.works.length ? <div className="work-grid">{orderedWorks(profile.works).map(work=><WorkCard key={work.id} work={work}>
        <div className="work-actions">
          <button className="button secondary" onClick={()=>setForm(work)}>Редактировать</button>
          <button className="icon-btn" aria-pressed={Boolean(work.pinned)} aria-label={work.pinned?'Открепить '+work.title:'Закрепить '+work.title}
            onClick={()=>onWork({id:work.id,pinned:!work.pinned})}><Pin size={15}/></button>
          <button className="icon-btn" aria-pressed={Boolean(work.hidden)} aria-label={(work.hidden?'Показать в превью ':'Скрыть из превью ')+work.title}
            onClick={()=>onWork({id:work.id,hidden:!work.hidden})}>{work.hidden?<EyeOff size={15}/>:<Eye size={15}/>}</button>
          {confirm===work.id ? <>
            <button className="button secondary" onClick={()=>{onDelete(work.id);setConfirm('');if(form?.id===work.id)setForm(null);}}>Подтвердить удаление</button>
            <button className="button secondary" onClick={()=>setConfirm('')}>Отмена</button>
          </> : <button className="icon-btn" aria-label={'Удалить '+work.title} onClick={()=>setConfirm(work.id)}><Trash2 size={16}/></button>}
        </div>
        {work.hidden && <span className="platform-note">Скрыто из превью</span>}
      </WorkCard>)}</div> : !form && <Empty title="Добавьте первую работу" text="Подойдут проект, достижение, сертификат или исследование, где можно показать ваш вклад."/>}
    </div>}
    {tab==='lab' && <div className="portfolio-stack">
      {runs.length ? <div className="dashboard-panel glass">{runs.map(run=>{
        const lab = labs.find(item=>item.id===run.labId);
        return lab && <LinkRow key={run.id} title={lab.title} note={(run.state||'Архив')+' · '+lab.role+' · '+dateLabel(run.completedAt)} icon={FileText} onClick={()=>onOpen('lab-run',run.id)}/>;
      })}</div> : <Empty title="Завершённых работ пока нет" text="После сдачи выберите кейс в мастерской и оформите его для экспорта."/>}
    </div>}
  </div>;
}

export function PortfolioPreview({account,workspace,onOpen}) {
  const {profile,runs} = workspace;
  const visibleWorks = orderedWorks(profile.works).filter(work=>!work.hidden);
  return <div className="portfolio-preview-print">
    <div className="preview-toolbar"><div className="eyebrow">Портфолио · Beyonders</div>
      <button className="button secondary no-print" onClick={()=>window.print()}><Printer size={16}/> Печать / PDF</button></div>
    <div className="preview-identity">{account && <Avatar account={account} label={memberName(account,profile)}/>}<h2 id="dialog-title">{memberName(account,profile)}</h2></div>
    {account && <p className="preview-handle">@{memberHandle(account,profile)}{profile.location && ' · '+profile.location}{profile.stage && ' · '+lifeStages[profile.stage]}</p>}
    {profile.bio && <p className="dialog-lead">{profile.bio}</p>}
    {profile.interests.length>0 && <section className="detail-section"><h3>Интересы</h3><div className="tag-list">{profile.interests.map(key=><span className="tag" key={key}>{fields[key]}</span>)}</div></section>}
    {profile.skills.length>0 && <section className="detail-section"><h3>Навыки</h3><div className="tag-list">{profile.skills.map(key=><span className="tag" key={key}>{skills[key]}</span>)}</div></section>}
    {visibleWorks.length>0 && <section className="detail-section"><h3>Работы</h3><div className="work-grid">{visibleWorks.map(work=><WorkCard key={work.id} work={work}/>)}</div></section>}
    {!profile.bio && !visibleWorks.length && !profile.skills.length && !profile.interests.length &&
      <p className="dialog-lead">Добавьте описание, навыки или первую работу, чтобы заполнить портфолио.</p>}
  </div>;
}

const prompts=[
 ['title','Название проекта','Например, фестиваль колледжа'],
 ['task','Задача','Какую проблему и для кого вы решали?'],
 ['action','Личный вклад','Что сделали именно вы? Какие инструменты использовали?'],
 ['result','Результат','Что изменилось? Если нет метрик, опишите готовый материал и ограничения.'],
 ['url','Подтверждение · необязательно','https://…']
];
function Builder({profile,onProfile,onWork,runs,show}){
 const draft=profile.caseDraft||{};
 const patch=(key,value)=>onProfile({caseDraft:{...draft,[key]:value}});
 const [error,set]=useState('');
 const description=prompts.slice(1,4).map(([k,t])=>draft[k]?.trim()?t+' — '+draft[k].trim():'').filter(Boolean).join('\n\n');
 const works=orderedWorks(profile.works).filter(w=>!w.hidden);
 function save(e){
  e.preventDefault();
  if(prompts.slice(0,4).some(([k])=>!draft[k]?.trim()))return set('Заполните все части кейса.');
  if(draft.url&&!/^https?:\/\//i.test(draft.url))return set('Ссылка должна начинаться с https:// или http://');
  onWork({type:'project',date:'',title:draft.title.trim(),description,url:draft.url||''});
  onProfile({caseDraft:{}});show('works');
 }
 function download(){
  const body=works.map(w=>[w.title,w.date,w.description,w.url].filter(Boolean).join('\n')).join('\n\n———\n\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));a.download='Portfolio.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
 }
 return <div className="portfolio-columns">
 <form className="portfolio-form glass" onSubmit={save}>
  <h2>Соберите кейс</h2>
  {!!runs.length&&<label className="platform-field">Начать с практики<select value="" onChange={e=>{
   const r=runs.find(r=>r.id===e.target.value),lab=labs.find(l=>l.id===r?.labId);
   if(lab&&(!Object.values(draft).some(Boolean)||confirm('Заменить черновик?')))onProfile({caseDraft:{title:lab.title,task:lab.scenario.slice(0,480),action:r.answers.map(a=>a.note).join(' ').slice(0,480)}});
  }}><option value="">Выбрать работу</option>{runs.map(r=><option key={r.id} value={r.id}>{labs.find(l=>l.id===r.labId)?.title} · {r.state||'Архив'} · {dateLabel(r.completedAt)}</option>)}</select></label>}
  {prompts.map(([k,t,p])=><label className="platform-field" key={k}><span>{t}</span>
   {k==='title'||k==='url'?<input type={k==='url'?'url':'text'} required={k==='title'} maxLength={k==='title'?110:350} value={draft[k]||''} placeholder={p} onChange={e=>patch(k,e.target.value)}/>:<textarea rows="3" required maxLength={480} placeholder={p} value={draft[k]||''} onChange={e=>patch(k,e.target.value)}/>}
  </label>)}
  {error&&<p role="alert">{error}</p>}<button className="button primary">Добавить в подборку</button>
 </form>
 <div className="portfolio-stack">
  <article className="folio-box"><small className="eyebrow">Как это будет выглядеть</small><h2>{draft.title||'Ваш проект'}</h2><p style={{whiteSpace:'pre-wrap'}}>{description||'Заполните поля, чтобы увидеть готовое описание. Черновик сохраняется автоматически.'}</p></article>
  <article className="folio-box"><h3>В подборке · {works.length}</h3><p>Кейсы из практики попадают в экспорт после добавления через мастерскую. Включайте только завершённые работы. В разделе «Работы» можно скрыть лишнее или закрепить лучший проект.</p>
   <button className="button secondary" disabled={!works.length} onClick={download}>Скачать текст</button>
  </article>
 </div></div>
}
