import {Plate} from './Plate';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Flame, GraduationCap, ImageIcon, MapPin, Trophy } from 'lucide-react';
import { fields, majorById } from '../data/majors';
import { sampleDeadlines } from '../data/awards';
import { careers } from '../data/platform';
import { countries, universitiesForMajor } from '../data/universities';
import campuses from '../data/campuses.json';
import { ArrowDot, MajorGlyph, campusAsset } from './ui';

export function UniversityLink({ university, onOpen }) {
  const country = countries[university.country];
  return <button className="university-link glass" data-spotlight onClick={() => onOpen('university',university.id)}>
    <span className="mini-flag" aria-hidden="true">{country.flag}</span>
    <span><b>{university.name}</b><small>{university.city}, {country.name} · {university.college?"Колледж":"Вуз"} {university.rank && `· #${university.rank} · ${university.acceptance}%`}</small></span>
    <ArrowDot/>
  </button>;
}

export function MajorDetail({major,onOpen}) {
  const [kind,setKind]=useState('all');
  const schools = [...universitiesForMajor(major.id)].sort((a,b) => (a.rank??Infinity)-(b.rank??Infinity));
  return <>
    <MajorGlyph major={major}/>
    <div className="eyebrow detail-kicker">{fields[major.field].label}</div>
    <h2 id="dialog-title">{major.name}</h2><p className="dialog-lead">{major.ru}. {major.description}</p>
    <section className="detail-section">
      <h3>Кем можно работать</h3><p className="muted">Примеры профессий и годовых зарплат в USD на разных рынках. Диапазоны демонстрационные.</p>
      <ul className="role-list">{major.roles.map(role=><li key={role.title}><span>{role.title}</span><b>${role.salary} тыс.</b></li>)}</ul>
      {careers.some(career=>career.majors.includes(major.id)) && <button className="button secondary major-career-link"
        onClick={()=>onOpen('career-major',major.id)}>Рабочий день и карьерные траектории <ArrowUpRight size={15}/></button>}
    </section>
    <section className="detail-section"><h3>Где учиться</h3>
      <div className="tag-list">{[['all','Все'],['uni','Вузы'],['college','Колледжи']].map(([id,title])=>{
        const count=schools.filter(u=>id==='all'||!!u.college===(id==='college')).length;
        return <button key={id} disabled={!count} className={'pill '+(kind===id?'active':'')} onClick={()=>setKind(id)}>{title} · {count}</button>
      })}</div>
      <div className="detail-links">{schools.filter(u=>kind==='all'||!!u.college===(kind==='college')).map(university=><UniversityLink key={university.id} university={university} onOpen={onOpen}/>)}</div>
    </section>
  </>;
}

function Gallery({ university }) {
  const slides = campuses[university.id] ?? [];
  const [active,setActive] = useState(0);
  if (!slides.length) return <Plate school={university}/>;
  const photo = slides[active];
  const move = direction => setActive(index => (index + direction + slides.length) % slides.length);
  return <figure className="gallery" aria-label="Фотогалерея кампуса"
    onKeyDown={event => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1); } }}>
    <div className="gallery-photo">
      <img src={campusAsset(photo.file)} alt={photo.caption + ' — ' + university.name}/>
      {slides.length > 1 && <div className="gallery-controls">
        <button className="icon-btn" aria-label="Предыдущая фотография" onClick={() => move(-1)}><ArrowLeft size={19}/></button>
        <button className="icon-btn" aria-label="Следующая фотография" onClick={() => move(1)}><ArrowRight size={19}/></button>
      </div>}
    </div>
    <figcaption><span aria-live="polite">{photo.caption} · {active+1} / {slides.length}</span>
      <span><a href={photo.source} target="_blank" rel="noreferrer">{photo.author || 'Wikimedia Commons'}</a>
        {photo.license && <> · <a href={photo.license} target="_blank" rel="noreferrer">Лицензия</a></>}</span>
    </figcaption>
    {slides.length > 1 && <div className="gallery-thumbnails">{slides.map((slide,index)=><button key={slide.file} className={active === index ? 'active' : ''}
      aria-pressed={active === index} aria-label={'Показать: '+slide.caption} onClick={() => setActive(index)}><img src={campusAsset(slide.file)} alt="" loading="lazy"/></button>)}</div>}
  </figure>;
}

export function UniversityDetail({university,onOpen}) {
  const u = university;
  const country = countries[u.country];
  const mapUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(u.address);
  return <>
    <div className="eyebrow detail-kicker">{country.flag} {country.name} · {u.city} {country.hot && <Flame className="warm-text" size={16}/>}</div>
    <h2 id="dialog-title">{u.name}</h2><p className="dialog-lead">{u.known}</p>
    <Gallery key={u.id} university={u}/>
    {u.rank && <><div className="detail-metrics">
      <div><b>#{u.rank}</b><span>Мировой рейтинг</span></div>
      <div><b>{u.acceptance}%</b><span>Поступление</span></div>
      <div><b>{u.competition}</b><span>Конкурс</span></div>
    </div>
    <p className="muted">Рейтинг, процент поступления и конкурс — тестовые показатели. Доступность зависит от программы и года.</p></>}
    <section className="detail-section"><h3><MapPin size={19}/> Местоположение</h3><p>{u.address}</p>
      <a className="text-link" href={mapUrl} target="_blank" rel="noreferrer">Открыть на карте <ArrowUpRight size={16}/></a></section>
    <section className="detail-section"><h3><GraduationCap size={21}/> Гранты и требования</h3><p><b>{u.funding}.</b></p>
      {u.rank && <p className="muted"><b>Шансы в демо:</b> {u.funding.startsWith('Помощь по') ? 'зависят прежде всего от подтверждённой финансовой потребности' : u.funding.startsWith('Региональная') ? 'выше при выполнении критериев региональной программы поддержки' : 'зависят от соответствия условиям отдельной стипендии'}. Для вашей ситуации важны гражданство, уровень программы и документы.</p>}
      <ul className="requirements">{u.requirements.map(requirement=><li key={requirement}>{requirement}</li>)}</ul>
    </section>
    <section className="detail-section"><h3><BookOpen size={19}/> Направления из каталога</h3>
      <div className="tag-list">{u.programs.map(id=><button className="pill" key={id} onClick={()=>onOpen('major',id)}>{majorById[id].name} <ArrowUpRight size={14}/></button>)}</div>
    </section>
  </>;
}

export function AwardDetail({award,onOpen}) {
  return <>
    <span className="glyph" data-color="amber"><Trophy size={22}/></span>
    <div className="eyebrow detail-kicker">{award.kind} · {award.level}</div>
    <h2 id="dialog-title">{award.name}</h2><p className="dialog-lead">{award.description}</p>
    <section className="detail-section"><h3><CalendarDays size={19}/> Сроки и участие</h3><p>{award.window}</p><p>Демо-дедлайн · {sampleDeadlines[award.id]}</p><p className="muted">{award.next} Подтвердите точную дату на странице организатора.</p>
      <a className="text-link" href={award.site} target="_blank" rel="noreferrer">Сайт организатора <ArrowUpRight size={16}/></a></section>
    <section className="detail-section"><h3>Для каких специальностей</h3>
      <div className="tag-list">{award.fields.map(id=><button className="pill" key={id} onClick={()=>onOpen('major',id)}>{majorById[id].name} <ArrowUpRight size={14}/></button>)}</div>
    </section>
  </>;
}
