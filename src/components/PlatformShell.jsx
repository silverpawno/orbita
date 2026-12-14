import { useDeferredValue, useEffect, useRef, useState } from 'react';
import { Newspaper, School, ArrowRight, ArrowUpRight, Bookmark, BookOpen, CalendarDays, Compass, FlaskConical, GraduationCap, House, LayoutGrid, Search, Target, Trophy, UserRound } from 'lucide-react';
import { m } from 'framer-motion';
import { awards } from '../data/awards';
import { majors } from '../data/majors';
import { countries, universities } from '../data/universities';
import { personalList, careers, dateLabel, eligible, fields, opportunities, opportunityStatus, rankMatches } from '../data/platform';
import { labs } from '../data/labs';
import { applicationStages, careerGoals, memberName } from '../data/workspace';
import { campusAsset, matches } from './ui';
import { Empty, LinkRow } from './platform-ui';

export const platformNav = [
  ['home','Главная',House], ['opportunities','Возможности',LayoutGrid], ['lab','Практика',FlaskConical],
  ['careers','Карьера',Compass], ['portfolio','Портфолио',UserRound], ['discussion','Обсуждение',Newspaper],
];

export function PlatformNav({page,onNavigate}) {
  const menu = useRef(null);
  const nav=useRef(null);
  useEffect(()=>{
    const bar=nav.current, current=bar?.querySelector('a.active');
    if(current && bar.scrollWidth>bar.clientWidth)
      bar.scrollLeft+=current.getBoundingClientRect().left-bar.getBoundingClientRect().left-(bar.clientWidth-current.offsetWidth)/2;
  },[page]);
  useEffect(()=>{
    const outside = event=>{if(menu.current?.open && !menu.current.contains(event.target)) menu.current.open=false;};
    const escape = event=>{
      if(event.key==='Escape' && menu.current?.open) {
        menu.current.open=false;
        menu.current.querySelector('summary')?.focus();
      }
    };
    document.addEventListener('pointerdown',outside);
    document.addEventListener('keydown',escape);
    return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
  },[]);
  const library = ['majors','universities','colleges','awards','test'].includes(page);
  return <div className="platform-nav-row">
    <nav ref={nav} aria-label="Главная навигация" className="platform-nav">
      {platformNav.map(([id,label,Icon])=><a key={id} href={'#'+id} className={page===id?'active':''}
        aria-current={page===id?'page':undefined} onClick={event=>onNavigate(event,id)}>
        <Icon size={16}/><span>{label}</span>{page===id && <m.span className="nav-marker" layoutId="platform-nav-marker"/>}
      </a>)}
    </nav>
    <details className="library-menu" ref={menu}>
      <summary aria-label="Меню и библиотека" className={library?'selected':''}><BookOpen size={16}/><span>Библиотека</span><b className="mobile-label">Меню</b></summary>
      <div className="library-options glass">
        {platformNav.map(([id,label,Icon])=><a className="mobile-nav-link" key={id} href={'#'+id} aria-current={page===id?'page':undefined} onClick={event=>{menu.current.open=false;onNavigate(event,id)}}><Icon size={16}/>{label}</a>)}
        {[['majors','Специальности',BookOpen],['universities','Университеты',GraduationCap],['colleges','Колледжи',School],['awards','Олимпиады',Trophy],['test','Профориентация',Target],['contact','Связь с администрацией',Newspaper]].map(([id,label,Icon])=>
          <a key={id} href={'#'+id} aria-current={page===id?'page':undefined} onClick={event=>{event.currentTarget.closest('details').open=false;onNavigate(event,id);}}><Icon size={16}/> {label}</a>
        )}
      </div>
    </details>
  </div>;
}

const hits = [
  ...platformNav.map(([id,title,icon])=>({id,kind:'page',title,note:'Раздел',icon})),
  {id:'profile',kind:'page',title:'Мой профиль',note:'Раздел · личные данные и фото',icon:UserRound},
  ...[['majors','Специальности',BookOpen],['universities','Университеты',GraduationCap],['colleges','Колледжи',School],['awards','Олимпиады',Trophy],['test','Профориентация',Target],['contact','Связь с администрацией',Newspaper]]
    .map(([id,title,icon])=>({id,kind:'page',title,note:'Библиотека',icon})),
  ...opportunities.map(record=>({id:record.id,kind:'opportunity',title:record.title,note:'Возможность · '+record.country,extra:record.summary,icon:LayoutGrid})),
  ...labs.map(record=>({id:record.id,kind:'lab',title:record.title,note:'Кейс · '+fields[record.field],extra:record.role+' '+record.scenario,icon:FlaskConical})),
  ...careers.map(record=>({id:record.id,kind:'career',title:record.title,note:'Профессия · '+fields[record.field],extra:record.summary,icon:Compass})),
  ...majors.map(record=>({id:record.id,kind:'major',title:record.name,note:'Специальность · '+record.ru,icon:BookOpen})),
  ...universities.map(record=>({id:record.id,kind:'university',title:record.name,note:(record.college?'Колледж':'Университет')+' · '+record.city,extra:record.short+' '+countries[record.country].name,icon:GraduationCap})),
  ...awards.map(record=>({id:record.id,kind:'award',title:record.name,note:'Олимпиада · '+record.level,extra:record.short,icon:Trophy})),
];

export function GlobalSearch({onOpen,onNavigate,rememberedQuery}) {
  const [query,setQuery] = useState(rememberedQuery.current);
  const deferred = useDeferredValue(query);
  const input = useRef(null);
  useEffect(()=>{const frame=requestAnimationFrame(()=>input.current?.focus());return ()=>cancelAnimationFrame(frame);},[]);
  const normalized = deferred.trim().toLocaleLowerCase('ru');
  const filtered = normalized ? hits.filter(item=>matches(deferred,item.title,item.note,item.extra ?? '')).sort((a,b)=>{
    const rank = item => item.title.toLocaleLowerCase('ru')===normalized ? 2 : Number(item.title.toLocaleLowerCase('ru').includes(normalized));
    return rank(b)-rank(a);
  }) : hits.filter(item=>item.kind==='page');
  const items = filtered.slice(0,normalized?40:16);
  function choose(item) {if(item.kind==='page') onNavigate(item.id); else onOpen(item.kind,item.id);}
  return <>
    <h2 id="dialog-title">Поиск по Beyonders</h2>
    <form className="filter-search global-filter" onSubmit={event=>{event.preventDefault();if(items[0] && query===deferred)choose(items[0]);}}>
      <Search size={19}/><input ref={input} type="search" aria-label="Глобальный поиск" placeholder="Профессия, возможность, вуз или кейс…" value={query} onChange={event=>{rememberedQuery.current=event.target.value;setQuery(event.target.value);}}
        onKeyDown={event=>{if(event.key==='ArrowDown'){event.preventDefault();event.currentTarget.form.nextElementSibling?.querySelector('button')?.focus();}}}/>
    </form>
    {items.length ? <div className="global-results" aria-label="Результаты поиска"
      onKeyDown={event=>{
        if(!['ArrowDown','ArrowUp'].includes(event.key))return;
        const controls=[...event.currentTarget.querySelectorAll('button')];
        const next=controls.indexOf(document.activeElement)+(event.key==='ArrowDown'?1:-1);
        event.preventDefault();
        if(next<0)input.current?.focus();else controls[next]?.focus();
      }}>
      {items.map(item=><LinkRow key={item.kind+item.id} title={item.title} note={item.note} icon={item.icon} onClick={()=>choose(item)}/>)}
    </div> : <Empty title="Совпадений нет" text="Попробуйте часть названия на русском или английском."/>}
    <p className="platform-note global-count" aria-live="polite">{query!==deferred?'Поиск…':normalized?`Найдено ${filtered.length} · показано ${items.length}`:'Быстрые переходы'}</p>
  </>;
}

function Panel({title,action,onAction,children}) {
  return <section className="dashboard-panel glass">
    <div className="panel-heading"><h2>{title}</h2>{action && <button className="text-link" onClick={onAction}>{action} <ArrowUpRight size={15}/></button>}</div>
    {children}
  </section>;
}

export function Dashboard({account,workspace,onNavigate,onOpen,guestLanding}) {
  const {profile,saved,drafts,runs,applications} = workspace;
  const opportunities=personalList(workspace);
  const active = opportunities.filter(item=>eligible(item,profile.age) && !opportunityStatus(item).closed);
  const recommended = rankMatches(active,profile);
  const fresh = active.filter(item=>opportunityStatus(item).fresh).sort((a,b)=>b.published.localeCompare(a.published));
  const nearDeadlines = opportunities.filter(item=>saved.includes(item.id) && opportunityStatus(item).closing).sort((a,b)=>(a.deadline||'z').localeCompare(b.deadline||'z'));
  const savedItems = opportunities.filter(item=>saved.includes(item.id));
  const planned = opportunities.filter(item=>applications[item.id]).sort((a,b)=>(a.deadline||'z').localeCompare(b.deadline||'z'));
  const nextPlanned = planned.find(item=>applications[item.id]!=='submitted' && !opportunityStatus(item).closed);
  const unfinished = labs.filter(lab=>drafts[lab.id]).sort((a,b)=>drafts[b.id].updatedAt.localeCompare(drafts[a.id].updatedAt));
  const suggestedCareers = rankMatches(careers,profile);
  const nextLab = unfinished[0] ?? rankMatches(labs,profile).find(lab=>!runs.some(run=>run.labId===lab.id));
  const featured = nextPlanned ?? nearDeadlines[0] ?? recommended[0] ?? fresh[0] ?? active[0];
  if (!account) return guestLanding;
  return <div className="platform-page dashboard-page">
    <header className="dashboard-hero glass">
      <div className="dashboard-copy">
        <div className="eyebrow">Личная главная</div>
        <h1>Привет, {memberName(account,profile)}.</h1>
        <p>{unfinished.length ? 'Продолжите практику с того этапа, где остановились.' : nearDeadlines.length ? 'У сохранённых программ скоро личные сроки. Сверьте материалы с требованиями организатора.' : profile.goal ? careerGoals[profile.goal]+'. Ниже ваш план и подходящие возможности.' : 'Соберите свой следующий шаг из возможностей, карьерных направлений и практики.'}</p>
        <div className="platform-actions">
          {nextLab ? <button className="button primary" onClick={()=>onOpen('lab',nextLab.id)}>{unfinished.length?'Продолжить кейс':'Попробовать кейс'} <ArrowRight size={16}/></button>
            : <button className="button primary" onClick={()=>onNavigate('opportunities')}>Найти возможность <ArrowRight size={16}/></button>}
          <button className="button secondary" onClick={()=>onNavigate('test')}>{workspace.assessment?.mode==='result'?'Мой разбор':'Профориентация'}</button>
        </div>
      </div>
      <button className="dashboard-feature" onClick={()=>featured ? onOpen('opportunity',featured.id) : onNavigate('careers')}>
        <img src={campusAsset('oxford-1.webp')} alt="" fetchPriority="high"/>
        <span className="feature-overlay">
          <span className="eyebrow">{featured ? nextPlanned ? 'Следующая заявка' : nearDeadlines.length ? 'Ближайший сохранённый срок' : 'В фокусе' : 'Career Explorer'}</span>
          <strong>{featured?.title ?? 'Выберите направление'}</strong>
          {featured && <small>{dateLabel(featured.deadline)}</small>}
        </span>
        <ArrowUpRight size={20} className="feature-arrow"/>
      </button>
    </header>

    <div className="dashboard-stats">
      <button onClick={()=>onNavigate('opportunities','saved')}><Bookmark size={18}/><strong>{savedItems.length}</strong><span>Сохранено</span></button>
      <button onClick={()=>onNavigate('lab','drafts')}><FlaskConical size={18}/><strong>{unfinished.length}</strong><span>В работе</span></button>
      <button onClick={()=>onNavigate('portfolio','lab')}><Target size={18}/><strong>{runs.length}</strong><span>Кейсов сдано</span></button>
    </div>
    <div className="dashboard-columns">
      <Panel title="Продолжить практику" action="В лабораторию" onAction={()=>onNavigate('lab')}>
        {unfinished.length ? unfinished.slice(0,4).map(lab=><LinkRow key={lab.id} title={lab.title} note={`Этап ${drafts[lab.id].step+1} из ${lab.steps.length} · ${lab.role}`} icon={FlaskConical} onClick={()=>onOpen('lab',lab.id)}/>)
          : <p className="panel-empty">Откройте кейс, чтобы начать. Здесь будет виден этап, на котором вы остановились.</p>}
      </Panel>
      <Panel title="Мой план" action="К заявкам" onAction={()=>onNavigate('opportunities','plan')}>
        {planned.length ? planned.slice(0,4).map(item=><LinkRow key={item.id} title={item.title}
          note={applicationStages[applications[item.id]]+' · '+dateLabel(item.deadline)} icon={CalendarDays} onClick={()=>onOpen('opportunity',item.id)}/>)
          : <p className="panel-empty">Выберите статус в карточке возможности. Здесь будут срок и следующий шаг.</p>}
      </Panel>
      <Panel title="Сохранённые возможности" action="Избранное" onAction={()=>onNavigate('opportunities','saved')}>
        {savedItems.length ? [...new Set([...nearDeadlines,...savedItems])].slice(0,4).map(item=><LinkRow key={item.id} title={item.title}
          note={opportunityStatus(item).closed?'Мой срок прошёл':`Моя дата · ${dateLabel(item.deadline)}`} icon={CalendarDays} onClick={()=>onOpen('opportunity',item.id)}/>)
          : <p className="panel-empty">Добавьте программы в избранное, чтобы видеть ближайшие сроки в одном месте.</p>}
      </Panel>
      <Panel title="Подборка для вас" action="Настроить интересы" onAction={()=>onNavigate('portfolio','profile')}>
        {recommended.length ? recommended.slice(0,4).map(item=><LinkRow key={item.id} title={item.title} note={fields[item.areas[0]]+' · '+dateLabel(item.deadline)}
          icon={LayoutGrid} onClick={()=>onOpen('opportunity',item.id)}/>) : <p className="panel-empty">Добавьте интересы и возраст, чтобы увидеть актуальные программы по вашему профилю.</p>}
      </Panel>
      <Panel title="Новые возможности" action="Открыть подборку" onAction={()=>onNavigate('opportunities','new')}>
        {fresh.length ? fresh.slice(0,4).map(item=><LinkRow key={item.id} title={item.title} note={item.country+' · '+dateLabel(item.deadline)}
          icon={LayoutGrid} onClick={()=>onOpen('opportunity',item.id)}/>) : <p className="panel-empty">За последние семь дней новых подходящих записей нет. Все программы доступны в каталоге.</p>}
      </Panel>
      <div className="dashboard-wide"><Panel title="Карьерные направления" action="Сравнить профессии" onAction={()=>onNavigate('careers')}>
        {(suggestedCareers.length ? suggestedCareers : careers).slice(0,3).map(career=><LinkRow key={career.id} title={career.title} note={career.summary}
          icon={Compass} onClick={()=>onOpen('career',career.id)}/>)}
      </Panel></div>
    </div>
  </div>;
}
