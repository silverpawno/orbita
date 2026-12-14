import {media} from '../data/media';
import {Plate} from './Plate';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Flame, GraduationCap, ImageIcon, MapPin, Trophy } from 'lucide-react';
import { fields, majorById } from '../data/majors';

import { careers } from '../data/platform';
import { countries, universitiesForMajor } from '../data/universities';
import campuses from '../data/campuses.json';
import { ArrowDot, MajorGlyph, campusAsset } from './ui';

export function UniversityLink({ university, onOpen }) {
  const country = countries[university.country];
  return <button className="university-link glass" data-spotlight onClick={() => onOpen('university',university.id)}>
    <span className="mini-flag" aria-hidden="true">{country.flag}</span>
    <span><b>{university.name}</b><small>{university.city}, {country.name} · {university.college?"Колледж":"Вуз"}</small></span>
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
  const slides = [...(campuses[university.id] ?? []),...media(university.id)];
  const [active,setActive] = useState(0);
  const [large,zoom]=useState(false);
  if (!slides.length) return <><Plate school={university}/><p className="muted">Архитектурная иллюстрация · <a className="text-link" target="_blank" rel="noreferrer" href={'https://www.google.com/search?tbm=isch&q='+encodeURIComponent(university.name+' '+university.city+' campus')}>Найти снимки кампуса ↗</a></p></>;
  const photo = slides[active];
  const move = direction => setActive(index => (index + direction + slides.length) % slides.length);
  return <figure className="gallery" aria-label="Фотогалерея кампуса"
    onKeyDown={event => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1); } }}>
    <div className={"gallery-photo "+(large?"enlarged":"")}>
      <button className="zoom" onClick={()=>zoom(!large)} aria-label={large?'Уменьшить':'Увеличить'}><img src={photo.image||campusAsset(photo.file)} alt={photo.caption + ' — ' + university.name}/><span>{large?'−':'＋'}</span></button>
      {slides.length > 1 && <div className="gallery-controls">
        <button className="icon-btn" aria-label="Предыдущая фотография" onClick={() => move(-1)}><ArrowLeft size={19}/></button>
        <button className="icon-btn" aria-label="Следующая фотография" onClick={() => move(1)}><ArrowRight size={19}/></button>
      </div>}
    </div>
    <figcaption><span aria-live="polite">{photo.caption} · {active+1} / {slides.length}</span>
      <span><a href={photo.source} target="_blank" rel="noreferrer">{photo.author || 'Wikimedia Commons'}</a>
        {photo.license && <> · <a href={photo.license} target="_blank" rel="noreferrer">Лицензия</a></>}</span>
    </figcaption>
    {slides.length > 1 && <div className="gallery-thumbnails">{slides.map((slide,index)=><button key={index} className={active === index ? 'active' : ''}
      aria-pressed={active === index} aria-label={'Показать: '+slide.caption} onClick={() => setActive(index)}><img src={slide.image||campusAsset(slide.file)} alt="" loading="lazy"/></button>)}</div>}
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
    <section className="detail-section"><h3>Что можно изучать</h3><p className="muted">Примеры направлений. Название и доступность программы проверьте в учебном плане.</p>
      {u.programs.map(id=><button className="program-link" key={id} onClick={()=>onOpen('major',id)}><b>{majorById[id].ru} ↗</b><span>{majorById[id].description}</span></button>)}
    </section>
    <section className="detail-section"><h3><MapPin size={19}/> Местоположение</h3><p>{u.address}</p>
      <a className="text-link" href={mapUrl} target="_blank" rel="noreferrer">Открыть на карте <ArrowUpRight size={16}/></a></section>
    <section className="detail-section"><h3><GraduationCap size={21}/> Гранты и требования</h3><p><b>{u.funding}.</b></p>
      <ul className="requirements">{u.requirements.map(requirement=><li key={requirement}>{requirement}</li>)}</ul>
    </section>
    <a className="button secondary" target="_blank" rel="noreferrer" href={'https://www.google.com/search?q='+encodeURIComponent(u.name+' '+u.city+' admissions официальный сайт')}>Найти сайт приёмной комиссии ↗</a>
  </>;
}

export function AwardDetail({award,onOpen}) {
  return <>
    {media(award.id).length?<Gallery key={award.id} university={award}/>:<div className="award-print">{award.short}</div>}
    <div className="eyebrow detail-kicker">{award.kind} · {award.level}</div>
    <h2 id="dialog-title">{award.name}</h2><p className="dialog-lead">{award.description}</p>
    <section className="detail-section"><h3><CalendarDays size={19}/> Сроки и участие</h3><p>{award.window}</p><p className="muted">{award.next} Подтвердите точную дату на странице организатора.</p>
      <a className="text-link" href={award.site} target="_blank" rel="noreferrer">Сайт организатора <ArrowUpRight size={16}/></a></section>
    <section className="detail-section"><h3>С чего начать</h3>
     <p>{preparation[award.id]}</p><p>В портфолио сохраните условие, собственное решение, роль в команде и подтверждение результата. Уточните правила публикации материалов.</p></section>
    <section className="detail-section"><h3>Для каких специальностей</h3>
      <div className="tag-list">{award.fields.map(id=><button className="pill" key={id} onClick={()=>onOpen('major',id)}>{majorById[id].name} <ArrowUpRight size={14}/></button>)}</div>
    </section>
  </>;
}

const preparation={
 imo:'Возьмите задачу прошлых лет и напишите доказательство так, чтобы одноклассник мог проверить каждый переход.',
 ioi:'Разберите архивную задачу, оцените сложность алгоритма и проверьте граничные случаи.',
 ipho:'Отдельно потренируйтесь решать задачи и оформлять эксперимент с оценкой погрешности.',
 isef:'Подготовьте исследовательский вопрос, план работы и журнал наблюдений. Заранее проверьте правила допуска проекта.',
 breakthrough:'Выберите сложное понятие и объясните его в коротком ролике. Проверьте на зрителе, что он понял без подсказок.',
 ieo:'Сравните два рынка по открытой статистике и защитите решение перед командой.',
 igem:'Определите общественную проблему и распределите роли по исследованию потребностей, коммуникации и документации.',
 icpc:'Проведите тренировочный тур с командой. Обсудите распределение задач, время на проверку и причины ошибок.',
 james:'Сделайте прототип, покажите его пользователям и задокументируйте изменения после обратной связи.',
 hult:'Запишите проблему, целевую аудиторию и стоимость решения. Проведите первые интервью и обновите презентацию.',
 moot:'Разберите фабулу, составьте аргументы обеих сторон и проведите пробное выступление с вопросами.'
};
