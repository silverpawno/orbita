import {media} from '../data/media';
import {useState,useEffect} from 'react';
import {Plate} from './Plate';
import { ArrowRight, BookOpen, BriefcaseBusiness, Compass, Flame, GraduationCap, MapPin, Trophy } from 'lucide-react';
import { fields, majors, majorById } from '../data/majors';
import { countries, universities, universitiesForMajor } from '../data/universities';
import { awards } from '../data/awards';
import campuses from '../data/campuses.json';
import { ArrowDot, EmptyState, MajorGlyph, Reveal, campusAsset, matches } from './ui';

export const pages = {
  majors:{label:'Специальности',title:'Найдите своё направление',description:'Изучите программы, профессии и университеты по всему миру.',search:'Поиск специальности или профессии', icon:BookOpen},
  universities:{label:'Университеты',title:'Университеты мира',description:'Изучайте кампусы и программы. Уточняйте условия приёма у организаторов.',search:'Поиск по вузу, стране или программе…', icon:GraduationCap},
  colleges:{label:'Колледжи',title:'Колледжи и политехникумы',description:'Изучите прикладные направления. Уровень образования и условия поступления различаются по странам.',search:'Колледж, город или специальность…',icon:GraduationCap},
  awards:{label:'Олимпиады',title:'Награды и олимпиады',description:'Международные соревнования и проекты для школьников и студентов.',search:'Поиск по названию, уровню или специальности…', icon:Trophy},
  test:{label:'Профориентация',title:'Профориентация',icon:Compass},
};

const atlasMetrics = [
  [majors.length, 'Специальностей'],
  [universities.filter(u=>!u.college).length, 'Вузов'],
  [universities.filter(u=>u.college).length,'Колледжей'],
  [new Set(universities.map(university => university.country)).size, 'Стран'],
];
const russianPlural = new Intl.PluralRules('ru');

function countLabel(count, labels) {
  return count + ' ' + labels[russianPlural.select(count)];
}

function averageSalary(roles) {
  const totals = roles.reduce(([lower,upper], role) => {
    const [min,max] = role.salary.split('–').map(Number);
    return [lower + min,upper + max];
  }, [0,0]);
  return totals.map(total => Math.round(total / roles.length)).join('–');
}

export function AtlasHero({ onExplore, onTest, search, onOpportunities }) {
  const [index,slide]=useState(0);
  const frames=[['bologna',0],['delft',1],['eth',1],['tokyo',0]];
  const [id,n]=frames[index],photo=campuses[id][n],place=universities.find(u=>u.id===id);
  return <>
   <section className="feature" aria-labelledby="hero-title">
    <img key={photo.file} className="feature-art" fetchPriority="high" src={campusAsset(photo.file)} alt={photo.caption}/>
    <div className="feature-copy">
     <div className="eyebrow"><i/> Атлас образования и карьеры</div>
     <h1 id="hero-title">Найди своё<br/><em>направление.</em></h1>
     <p>Сравни программы, примерь профессию и собери первый проект для портфолио.</p>
     <div className="platform-actions">
      <button className="button primary" onClick={onTest}>Пройти тест <ArrowRight size={17}/></button>
      <button className="button secondary" onClick={onExplore}>Специальности</button>
     </div>
    </div>
    <div className="slide-bar">
     <div aria-live="polite"><b>{place.city} · {place.name}</b><small><a href={photo.source} target="_blank" rel="noreferrer">{photo.author||'Wikimedia Commons'}</a> {photo.license&&<a href={photo.license} target="_blank" rel="noreferrer">Лицензия</a>}</small></div>
     <button aria-label="Предыдущий кампус" onClick={()=>slide((index+3)%4)}>←</button>
     <button aria-label="Следующий кампус" onClick={()=>slide((index+1)%4)}>→</button>
    </div>
   </section>
   <div className="index-bar">{search}<div>{atlasMetrics.map(([n,label],i)=><a href={['#majors','#universities','#colleges','#universities'][i]} key={label}><b>{n}</b> {label}</a>)}</div></div>
  </>;
}

export function PageHero({ page }) {
  const { icon:Icon,title,description } = pages[page];
  return <section className="page-hero glass" data-spotlight>
    <div>
      <div className="eyebrow"><Icon size={15}/> Атлас образования</div>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  </section>;
}

export function MajorCard({major,onOpen}) {
  const field = fields[major.field];
  const count = universitiesForMajor(major.id).length;
  return <button className="major-card glass" data-spotlight onClick={() => onOpen('major',major.id)}>
    <div className="card-top">
      <MajorGlyph major={major}/>
      <span className="card-category">{field.label}</span>
      <ArrowDot/>
    </div>
    <h3>{major.name}</h3><small className="atlas-ru">{major.ru}</small>
    <p>{major.description}</p>
    <div className="card-foot major-foot">
      <div className="salary-stat">
        <strong>${averageSalary(major.roles)} тыс.</strong>
        <small>USD/год · пример</small>
      </div>
      <div className="major-counts">
        <span><BriefcaseBusiness size={14}/>{countLabel(major.roles.length,{one:'профессия',few:'профессии',many:'профессий'})}</span>
        <span><GraduationCap size={14}/>{countLabel(count,{one:'место учёбы',few:'места учёбы',many:'мест учёбы'})}</span>
      </div>
    </div>
  </button>;
}

function UniversityCard({university,onOpen}) {
  const country = countries[university.country];
  const cover = campuses[university.id]?.[0]||media(university.id)[0];
  return <button className={'university-card glass ' + (country.hot ? 'hot' : '')} data-spotlight onClick={() => onOpen('university',university.id)}>
    <div className="campus-cover">
      {cover ? <img src={cover.image||campusAsset(cover.file)} alt="" loading="lazy"/> : <Plate school={university}/>}
    </div>
    <div className="university-card-body">
      <div className="university-heading">
        <span className="campus-city"><MapPin size={14}/>{university.city}, {country.name}</span>
        {country.hot && <span className="popular-mark" title="Популярное направление"><Flame size={15} aria-label="Популярное направление"/></span>}
        <ArrowDot/>
      </div>
      <h3>{university.name}</h3>
      <div className="tag-list university-programs">
        {university.programs.slice(0,3).map(id => <span className="tag" key={id}>{majorById[id].name}</span>)}
        {university.programs.length > 3 && <span className="tag">+{university.programs.length-3}</span>}
      </div>
      <div className="university-metrics"><span>Программ в атласе · {university.programs.length}</span><span>{cover?'Фотогалерея':'Подробнее'} ↗</span></div>
    </div>
  </button>;
}

function AwardCard({award,onOpen}) {
  return <button className="award-card glass" data-spotlight onClick={() => onOpen('award',award.id)}>
    <div className="award-print">{award.short}<ArrowDot/></div>
    <span className="card-category">{award.kind} · {award.level}</span>
    <h3>{award.name}</h3>
    <p>{award.description}</p>
    <div className="tag-list">{award.fields.slice(0,2).map(id => <span className="tag" key={id}>{majorById[id].name}</span>)}</div>
    <div className="card-foot">{award.window}</div>
  </button>;
}

export function Catalog({ page, query, category, sort, setCategory, setSort, reset, onOpen }) {
  const [limit,more]=useState(18);
  const [subject,setSubject]=useState('');
  const schools=page==='universities'||page==='colleges';
  const pool=schools?universities.filter(u=>!!u.college===(page==='colleges')):[];
  const clear=()=>{reset();setSubject('')};
  useEffect(()=>more(18),[page,query,category,sort,subject]);
  let items, options, render;
  if (page === 'majors') {
    items = majors.filter(major => (category === 'all' || major.field === category) &&
      matches(query, major.name,major.ru,major.description,fields[major.field].label,...major.roles.map(role=>role.title)));
    options = Object.entries(fields).map(([value,field]) => ({value,label:field.label}));
    render = major => <MajorCard major={major} onOpen={onOpen}/>;
  } else if (schools) {
    items = pool.filter(u => (!subject||u.programs.includes(subject)) && (category === 'all' || (category === 'hot' && countries[u.country].hot) || category === u.country) &&
      matches(query,u.name,u.short,u.city,countries[u.country].name,...u.programs.flatMap(id => [majorById[id].name,majorById[id].ru])));
    if(sort==='name') items.sort((a,b)=>a.name.localeCompare(b.name,'ru'));
    if(sort==='count') items.sort((a,b)=>b.programs.length-a.programs.length);
    options = [{value:'hot',label:'Популярные',hot:true}];
    render = university => <UniversityCard university={university} onOpen={onOpen}/>;
  } else {
    items = awards.filter(award => (category === 'all' || (category === 'school' && /Школьники|Подростки/.test(award.level)) ||
      (category === 'student' && /студенты/i.test(award.level))) &&
      matches(query,award.name,award.short,award.kind,award.level,award.description,...award.fields.flatMap(id => [majorById[id].name,majorById[id].ru])));
    options = [{value:'school',label:'Школьникам'},{value:'student',label:'Студентам'}];
    render = award => <AwardCard award={award} onOpen={onOpen}/>;
  }
  return <>
    <div className="filters">
      <div className="filter-buttons" aria-label="Фильтры каталога">
        {[{value:'all',label:'Все'},...options].map(({value,label,hot}) =>
          <button key={value} className={'pill ' + (hot ? 'warm ' : '') + (category === value ? 'active' : '')}
            aria-pressed={category === value} onClick={() => setCategory(value)}>{hot && <Flame size={15}/>} {label}</button>)}
      </div>
      {schools && <div className="selects">
        <select aria-label="Страна" value={['all','hot'].includes(category) ? 'all' : category} onChange={event=>setCategory(event.target.value)}>
          <option value="all">Все страны</option>
          {Object.entries(countries).filter(([id])=>pool.some(u=>u.country===id)).sort((a,b)=>a[1].name.localeCompare(b[1].name,"ru")).map(([id,country])=><option key={id} value={id}>{country.name}</option>)}
        </select>
        <select aria-label="Специальность" value={subject} onChange={e=>setSubject(e.target.value)}>
          <option value="">Все специальности</option>
          {majors.filter(m=>pool.some(u=>u.programs.includes(m.id))).sort((a,b)=>a.ru.localeCompare(b.ru,'ru')).map(m=><option key={m.id} value={m.id}>{m.ru}</option>)}
        </select>
        {schools && <select aria-label="Сортировка вузов"  value={sort} onChange={event=>setSort(event.target.value)}>
          <option value="default">По умолчанию</option><option value="name">По названию</option><option value="count">По числу программ</option>
        </select>}
      </div>}
      <span className="result-count" aria-live="polite">Найдено {items.length}</span>
    </div>
    {items.length ? <div className="catalog-grid">
      {items.slice(0,limit).map(item => <Reveal key={item.id}>{render(item)}</Reveal>)}
    </div> : <EmptyState onReset={clear}/>}
    {items.length>limit && <button className="button secondary atlas-more" onClick={()=>more(limit+18)}>Показать ещё · {items.length-limit}</button>}
  </>;
}

export function TestCallout({onTest}) {
  return <Reveal><div className="test-callout glass" data-spotlight>
    <span className="glyph"><Compass size={21}/></span>
    <div><h3>С чего начать?</h3><p>Ответьте на 120 вопросов и получите четыре направления для изучения.</p></div>
    <button className="button secondary" onClick={onTest}>Открыть профориентацию <ArrowRight size={17}/></button>
  </div></Reveal>;
}
