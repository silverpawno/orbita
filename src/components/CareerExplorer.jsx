import { useState } from 'react';
import { ArrowUpRight, BriefcaseBusiness, Check, GitCompareArrows, GraduationCap, Search, Target } from 'lucide-react';
import { m } from 'framer-motion';
import { careers, eligible, fields, opportunities, opportunityStatus, rankMatches, skills } from '../data/platform';
import { labs } from '../data/labs';
import { majorById } from '../data/majors';
import { matches } from './ui';
import { Empty, Intro, LinkRow, Sections, SelectField } from './platform-ui';

export function CareerExplorer({workspace,onCompare,onOpen,onMajors,onTest}) {
  const [query,setQuery] = useState('');
  const [field,setField] = useState('');
  const items = careers.filter(career=>(!field || career.field===field) && matches(query,career.title,career.summary,fields[career.field],...career.skills.map(key=>skills[key])));
  const selected = workspace.compare.map(id=>careers.find(career=>career.id===id)).filter(Boolean);
  return <div className="platform-page">
    <Intro label="Career Explorer" title="Карьера изнутри" description="Сравните профессии, посмотрите типичный рабочий день и определите, каких навыков вам сейчас не хватает."
      aside={<div className="platform-actions"><button className="button secondary" onClick={onMajors}>Специальности <GraduationCap size={16}/></button><button className="button secondary" onClick={onTest}>Профориентация <Target size={16}/></button></div>}/>
    <div className="section-toolbar career-toolbar">
      <label className="filter-search"><Search size={17}/><input type="search" aria-label="Поиск профессий" placeholder="Профессия или навык" value={query} onChange={event=>setQuery(event.target.value)}/></label>
      <SelectField label="Направление" value={field} onChange={setField} options={ [['','Все направления'],...Object.entries(fields)] }/>
    </div>
    {items.length ? <div className="career-list">{items.map(career=>{
      const added = workspace.compare.includes(career.id);
      const have = career.skills.filter(key=>workspace.profile.skills.includes(key)).length;
      return <m.article className="career-card glass" data-spotlight key={career.id} whileHover={{x:2}} transition={{duration:.16}}>
        <button className="career-title" onClick={()=>onOpen('career',career.id)}>
          <span className="row-icon"><BriefcaseBusiness size={18}/></span>
          <span><small>{fields[career.field]}</small><strong>{career.title}</strong><span>{career.summary}</span></span>
          <ArrowUpRight size={17} className="row-arrow"/>
        </button>
        <div className="career-actions"><span>Отмечено {have} / {career.skills.length} навыков</span>
          <button className="button secondary" aria-pressed={added} disabled={!added && selected.length>=3} onClick={()=>onCompare(career.id)}>
            {added?<Check size={15}/>:<GitCompareArrows size={15}/>} {added?'В сравнении':'Сравнить'}
          </button>
        </div>
      </m.article>;
    })}</div> : <Empty title="Профессии не найдены" text="Измените запрос или направление." action="Сбросить" onAction={()=>{setQuery('');setField('');}}/>}
    {selected.length>0 && <div className="comparison-bar glass">
      <div><strong>Выбрано {selected.length} из 3</strong><span>{selected.map(career=>career.title).join(' · ')}</span></div>
      <button className="button primary" disabled={selected.length<2} onClick={()=>onOpen('comparison','careers')}>Сравнение <GitCompareArrows size={16}/></button>
    </div>}
  </div>;
}

export function CareerChooser({items,onOpen,title}) {
  return <>
    <h2 id="dialog-title">{title}</h2>
    <div className="detail-section">{items.map(career=><LinkRow key={career.id} title={career.title} note={career.summary} icon={BriefcaseBusiness} onClick={()=>onOpen('career',career.id)}/>)}</div>
  </>;
}

export function CareerDetail({career,profile,toggleSkill,onOpen}) {
  const [tab,setTab] = useState('work');
  const missing = career.skills.filter(key=>!profile.skills.includes(key));
  const focus = {...profile,interests:[career.field],skills:[]};
  const addressesGap = item=>!missing.length || item.skills.some(key=>missing.includes(key));
  const relatedLabs = rankMatches(labs.filter(addressesGap),focus,missing).slice(0,3);
  const relatedOps = rankMatches(opportunities.filter(item=>addressesGap(item) && eligible(item,profile.age) && !opportunityStatus(item).closed),focus,missing).slice(0,3);
  return <>
    <div className="eyebrow detail-kicker">{fields[career.field]}</div>
    <h2 id="dialog-title">{career.title}</h2><p className="dialog-lead">{career.summary}</p>
    <Sections group="career-detail-tab" label="О профессии" tabs={ [['work','Работа и рост'],['gap','Skill Gap']] } value={tab} onChange={setTab}/>
    {tab==='work' ? <>
      <section className="detail-section"><h3>Чем вы будете заниматься</h3><ul className="requirements">{career.duties.map(duty=><li key={duty}>{duty}</li>)}</ul></section>
      <section className="detail-section"><h3>Типичный рабочий день</h3><ol className="career-day">{career.day.map(item=><li key={item}>{item}</li>)}</ol></section>
      <section className="detail-section"><h3>Карьерная траектория</h3>
        <ol className="career-path">{career.path.map((item,index)=><li key={item}><span>{index+1}</span>{item}</li>)}</ol>
      </section>
      <section className="detail-section"><h3>Связанные специальности</h3>
        <p className="muted">{career.field==='law' ? 'Близкие направления из каталога. Для практики отдельно проверьте требования к юридическому образованию в своей стране.' : 'Направления, которые помогают подготовиться к этой работе.'}</p>
        <div className="tag-list">{career.majors.map(id=><button className="pill" key={id} onClick={()=>onOpen('major',id)}>{majorById[id].name}<ArrowUpRight size={13}/></button>)}</div>
      </section>
    </> : <>
      <section className="detail-section"><h3>Что вы уже умеете</h3><p className="muted">Отметьте навыки, которые уже применяли. Выбор сохранится в рабочем профиле.</p>
        <div className="skill-options">{career.skills.map(key=><label className="skill-option" key={key}>
          <input type="checkbox" checked={profile.skills.includes(key)} onChange={()=>toggleSkill(key)}/>{skills[key]}
        </label>)}</div>
        <p className="skill-gap-note"><strong>{missing.length ? 'Стоит развить' : 'Все ключевые навыки отмечены'}</strong>{missing.length ? ' · '+missing.map(key=>skills[key]).join(', ') : ''}</p>
      </section>
      <section className="detail-section"><h3>{missing.length?'Практика для этих навыков':'Практика по направлению'}</h3>
        {relatedLabs.map(lab=><LinkRow key={lab.id} title={lab.title} note={lab.role} icon={Target} onClick={()=>onOpen('lab',lab.id)}/>)}
        {relatedOps.map(item=><LinkRow key={item.id} title={item.title} note="Программа или конкурс" icon={BriefcaseBusiness} onClick={()=>onOpen('opportunity',item.id)}/>)}
        {!relatedOps.length && <p className="muted">Открытых возможностей по текущему возрасту и профилю пока нет.</p>}
      </section>
    </>}
  </>;
}

export function CareerComparison({items,onOpen}) {
  const rows = [
    ['Задачи', item=>item.duties],
    ['Навыки', item=>item.skills.map(key=>skills[key])],
    ['Траектория', item=>item.path],
    ['Специальности', item=>item.majors.map(id=>majorById[id].name)],
  ];
  return <>
    <h2 id="dialog-title">Сравнение профессий</h2>
    <div className="compare-scroll" tabIndex={0} role="region" aria-label="Таблица сравнения">
      <table className="career-compare"><thead><tr><th scope="col">Параметр</th>{items.map(item=><th scope="col" key={item.id}><button className="text-link" onClick={()=>onOpen('career',item.id)}>{item.title}<ArrowUpRight size={14}/></button></th>)}</tr></thead>
        <tbody>{rows.map(([label,list])=><tr key={label}><th scope="row">{label}</th>{items.map(item=><td key={item.id}><ul>{list(item).map(value=><li key={value}>{value}</li>)}</ul></td>)}</tr>)}</tbody></table>
    </div>
  </>;
}
