import { useDeferredValue, useState } from 'react';
import { ArrowUpRight, Bookmark, CalendarDays, MapPin, Search, SlidersHorizontal } from 'lucide-react';
import { m } from 'framer-motion';
import { fields, formats, personalList, eligible, dateLabel, opportunities, opportunityStatus, opportunityTypes, rankMatches } from '../data/platform';
import { matches } from './ui';
import { applicationStages } from '../data/workspace';
import { Empty, Intro, Sections, SelectField } from './platform-ui';

const initialFilters = {query:'',type:'',age:'',country:'',field:'',format:'',deadline:''};
const countries = [...new Set(opportunities.map(item=>item.country))].sort((a,b)=>a.localeCompare(b,'ru'));

export function OpportunityStatus({item}) {
  const {days, fresh, closing, closed} = opportunityStatus(item);
  return <span className="op-status">
    {fresh && !closed && <span className="status-new">Новое</span>}
    {closing && <span className="status-soon">{days === 0 ? 'Мой срок сегодня' : `Осталось ${days} дн.`}</span>}
    {closed && <span>Мой срок прошёл</span>}
  </span>;
}

function Save({saved,onClick}) {
  return <button type="button" className="icon-btn save-op" aria-pressed={saved}
    aria-label={saved ? 'Убрать из избранного' : 'Сохранить возможность'} onClick={onClick}>
    <Bookmark size={17} fill={saved ? 'currentColor' : 'none'}/>
  </button>;
}

function OpportunityCard({item,saved,application,onSave,onOpen}) {
  return <m.article className="op-card glass" data-spotlight whileHover={{y:-2}} transition={{duration:.16}}>
    <div className="op-card-top"><span className="eyebrow">{opportunityTypes[item.type]}</span><Save saved={saved} onClick={onSave}/></div>
    <button className="op-title" onClick={onOpen}><h3>{item.title}</h3><ArrowUpRight size={17}/></button>
    <p>{item.summary}</p>
    <div className="tag-list">{item.areas.map(area=><span className="tag" key={area}>{fields[area]}</span>)}</div>
    <div className="op-card-meta"><span><MapPin size={14}/>{item.country} · {formats[item.format]}</span><span>{item.level}</span></div>
    <div className="op-card-bottom"><span><CalendarDays size={15}/>{dateLabel(item.deadline)}</span><OpportunityStatus item={item}/></div>
    {application && <span className="plan-status">Мой план · {applicationStages[application]}</span>}
  </m.article>;
}

export function Opportunities({initialTab,workspace,onSave,onOpen,onPortfolio,onArchive}) {
  const opportunities=personalList(workspace);
  const [tab,setTab] = useState(initialTab ?? 'all');
  const [filters,setFilters] = useState(initialFilters);
  const [filtersOpen,setFiltersOpen] = useState(false);
  const query = useDeferredValue(filters.query);
  const filterCount = Object.entries(filters).filter(([key,value])=>key!=='query' && value).length;
  const legacy=workspace.saved.filter(id=>!opportunities.some(o=>o.id===id));
  const planCount = opportunities.filter(item=>workspace.applications[item.id]).length;
  const age = filters.age || (tab === 'for-you' ? workspace.profile.age : '');
  const recommended = rankMatches(opportunities.filter(item=>!opportunityStatus(item).closed),workspace.profile);
  const source = tab==='for-you' ? recommended : opportunities;
  const items = source.filter(item=>{
    const status = opportunityStatus(item);
    return (tab !== 'saved' || workspace.saved.includes(item.id))
      && (tab !== 'plan' || workspace.applications[item.id])
      && (tab !== 'new' || status.fresh && !status.closed)
      && eligible(item,age)
      && (!filters.type || filters.type === item.type)
      && (!filters.country || filters.country === item.country)
      && (!filters.field || item.areas.includes(filters.field))
      && (!filters.format || filters.format === item.format)
      && (!filters.deadline || filters.deadline === 'closing' && status.closing || filters.deadline === 'active' && item.deadline && !status.closed || filters.deadline === 'closed' && status.closed)
      && matches(query,item.title,item.summary,item.country,opportunityTypes[item.type],...item.areas.map(area=>fields[area]));
  });
  const shown = tab === 'for-you' ? items : [...items].sort((a,b)=>{
    const aStatus = opportunityStatus(a);
    const bStatus = opportunityStatus(b);
    return Number(aStatus.closed)-Number(bStatus.closed) || (a.deadline||'z').localeCompare(b.deadline||'z');
  });
  function change(key,value) { setFilters(previous=>({...previous,[key]:value})); }
  const noProfile = tab==='for-you' && !workspace.profile.interests.length && !workspace.profile.skills.length;

  return <div className="platform-page">
    <Intro label="Opportunities" title="Возможности" description="Найдите программы, стажировки и соревнования, которые подходят вашим целям."
      aside={<button className="button secondary" onClick={onArchive}>Каталог олимпиад <ArrowUpRight size={16}/></button>}/>
    <div className="section-toolbar">
      <Sections group="opportunity-tab" label="Подборки возможностей" value={tab} onChange={setTab}
        tabs={ [['all','Все'],['for-you','Для меня'],['new','Новые'],['saved',`Избранное · ${workspace.saved.filter(id=>opportunities.some(o=>o.id===id)).length}`],['plan',`Мой план · ${planCount}`]] }/>
      <span className="platform-note">Возрастной фильтр ориентировочный. Условия уточняйте у организатора.</span>
    </div>
    <div className={'op-filters glass '+(filtersOpen?'':'is-collapsed')}>
      <label className="filter-search"><Search size={17}/><input type="search" aria-label="Поиск возможностей" placeholder="Поиск по названию, теме или стране" value={filters.query} onChange={event=>change('query',event.target.value)}/></label>
      <button type="button" className="button secondary op-filter-toggle" aria-expanded={filtersOpen} onClick={()=>setFiltersOpen(!filtersOpen)}><SlidersHorizontal size={15}/> {filtersOpen?'Свернуть фильтры':'Фильтры'}{filterCount?' · '+filterCount:''}</button>
      <SelectField label="Тип" value={filters.type} onChange={value=>change('type',value)} options={ [['','Любой'],...Object.entries(opportunityTypes)] }/>
      <label className="platform-field"><span>Возраст</span><input type="number" aria-label="Возраст" min="12" max="99" placeholder={tab==='for-you' && workspace.profile.age || 'Любой'} value={filters.age} onChange={event=>change('age',event.target.value)}/></label>
      {countries.length>1&&<SelectField label="Страна" value={filters.country} onChange={value=>change('country',value)} options={ [['','Все страны'],...countries.map(country=>[country,country])] }/>}
      <SelectField label="Направление" value={filters.field} onChange={value=>change('field',value)} options={ [['','Все'],...Object.entries(fields)] }/>
      <SelectField label="Формат" value={filters.format} onChange={value=>change('format',value)} options={ [['','Любой'],...Object.entries(formats)] }/>
      <SelectField label="Мой срок" value={filters.deadline} onChange={value=>change('deadline',value)} options={ [['','Все даты'],['closing','В ближайшие 14 дней'],['active','Предстоящие'],['closed','Мой срок прошёл']] }/>
    </div>
    <div className="results-caption"><span aria-live="polite">{filters.query !== query ? 'Поиск…' : `Найдено ${shown.length}`}</span>
      {Object.values(filters).some(Boolean) && <button className="text-link" onClick={()=>setFilters(initialFilters)}>Сбросить фильтры</button>}
    </div>
    {tab==='saved'&&legacy.length>0&&<p>В архиве осталось старых учебных примеров · {legacy.length}. Они сохранены на устройстве и исключены из подборки реальных программ.</p>}
    {tab==='plan' && <p className="platform-note">Личный план заявок. Статусы меняются вручную в карточке возможности.</p>}
    {shown.length ? <div className="op-grid">{shown.map(item=><OpportunityCard key={item.id} item={item} saved={workspace.saved.includes(item.id)} application={workspace.applications[item.id]}
      onSave={()=>onSave(item.id)} onOpen={()=>onOpen('opportunity',item.id)}/>)}</div>
      : <Empty title={noProfile ? 'Добавьте интересы в профиль' : tab==='saved' && !workspace.saved.filter(id=>opportunities.some(o=>o.id===id)).length ? 'Избранное пока пусто' : tab==='plan' && !planCount ? 'План пока пуст' : 'Совпадений нет'}
        text={noProfile ? 'Подборка учитывает возраст, интересы и навыки.' : tab==='plan' && !planCount ? 'Откройте возможность и выберите статус «В планах», «Готовлю заявку» или «Подано».' : 'Попробуйте соседнюю подборку или измените фильтры.'}
        action={noProfile?'Открыть портфолио':'Показать все'} onAction={noProfile?onPortfolio:()=>{setTab('all');setFilters(initialFilters);}}/>}
  </div>;
}

export function OpportunityDetail({item,saved,onSave,application,onApplication,onOpen,onTarget}) {
  const {days,closed} = opportunityStatus(item);
  return <>
    <div className="eyebrow detail-kicker">{opportunityTypes[item.type]} · Каталог</div>
    <div className="detail-title-row"><h2 id="dialog-title">{item.title}</h2><Save saved={saved} onClick={onSave}/></div>
    <p className="dialog-lead">{item.summary}</p>
    <dl className="platform-metadata">
      <div><dt>Формат и страна</dt><dd>{formats[item.format]} · {item.country}</dd></div>
      <div><dt>Участие</dt><dd>{item.level}</dd></div>
      <div><dt>Мой срок</dt><dd>{dateLabel(item.deadline)}</dd></div>
    </dl>
    <div className="op-detail-status"><OpportunityStatus item={item}/>{!closed && days>14 && <span>До моей даты · {days} дн.</span>}</div>
    <label className="platform-field"><span>Личная дата подачи · официальный срок уточните у организатора</span><input type="date" value={item.deadline} onChange={e=>onTarget(e.target.value)}/></label>
    <div className="plan-field"><SelectField label="Статус в моём плане" value={application} onChange={onApplication} options={ [['','Без статуса'],...Object.entries(applicationStages)] }/></div>
    <section className="detail-section"><h3>Что понадобится</h3><ul className="requirements">{item.requirements.map(requirement=><li key={requirement}>{requirement}</li>)}</ul></section>
    <section className="detail-section"><h3>Связанные направления</h3><div className="tag-list">
      {item.areas.map(area=><button className="pill" key={area} onClick={()=>onOpen('career-field',area)}>{fields[area]} <ArrowUpRight size={13}/></button>)}</div></section>
    <section className="detail-section"><h3>Материалы по теме</h3><p className="muted">Ссылка ведёт на официальный ресурс. Наличие открытого набора не гарантируется.</p>
      <a className="text-link" href={item.url} target="_blank" rel="noreferrer">{item.resource}<ArrowUpRight size={16}/></a></section>
  </>;
}
