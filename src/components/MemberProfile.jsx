import { useState } from 'react';
import { ArrowUpRight, Bookmark, Camera, Compass, FlaskConical, UserRound } from 'lucide-react';
import { Avatar } from './account';
import { Intro, LinkRow } from './platform-ui';
import { memberName, memberHandle, lifeStages, careerGoals } from '../data/workspace';
import { fields, skills, opportunities } from '../data/platform';

export function MemberEditor({ profile, account, onSave }) {
  const [draft,setDraft] = useState({
    email:profile.email??"",school:profile.school??"",displayName:profile.displayName,userHandle:profile.userHandle,location:profile.location,
    stage:profile.stage,goal:profile.goal,bio:profile.bio,age:profile.age,
  });
  const [status,setStatus] = useState('');
  const change = key => event => { setDraft({...draft,[key]:event.target.value}); setStatus(''); };
  function save(event) {
    event.preventDefault();
    const values = Object.fromEntries(Object.entries(draft).map(([key,value])=>[key,String(value ?? '').trim()]));
    values.userHandle = values.userHandle.replace(/^@/,'');
    if (values.userHandle && !/^[\p{L}\p{N}_.-]{2,24}$/u.test(values.userHandle)) {
      setStatus('Никнейм должен содержать от 2 до 24 букв, цифр, точек, дефисов или подчёркиваний.');
      return;
    }
    const saved = onSave(values);
    setStatus(saved===false?'Изменения действуют до перезагрузки.':'Профиль сохранён.');
  }
  return <form className="portfolio-form glass member-form" onSubmit={save}>
    <h2>Личные данные</h2>
    <div className="member-fields">
      <label className="platform-field"><span>Имя для отображения</span><input value={draft.displayName} onChange={change('displayName')} maxLength={55} autoComplete="name" placeholder={account.name}/></label>
      <label className="platform-field"><span>Никнейм профиля</span><input value={draft.userHandle} onChange={change('userHandle')} maxLength={25} placeholder={'@'+account.name}/></label>
      <label className="platform-field"><span>Учебное заведение</span><input value={draft.school} onChange={change('school')} maxLength={100}/></label>
      <label className="platform-field"><span>Почта</span><input type="email" value={draft.email} onChange={change('email')} maxLength={180}/></label>
      <label className="platform-field"><span>Город или страна</span><input value={draft.location} onChange={change('location')} maxLength={65} placeholder="Например, Алматы, Казахстан"/></label>
      <label className="platform-field"><span>Возраст</span><input type="number" min="12" max="99" value={draft.age} onChange={change('age')} /></label>
      <label className="platform-field"><span>Где учитесь или работаете</span><select aria-label="Где учитесь или работаете" value={draft.stage} onChange={change('stage')}><option value="">Укажите этап</option>{Object.entries(lifeStages).map(([key,label])=><option value={key} key={key}>{label}</option>)}</select></label>
      <label className="platform-field"><span>Текущая цель</span><select aria-label="Текущая цель" value={draft.goal} onChange={change('goal')}><option value="">Укажите цель</option>{Object.entries(careerGoals).map(([key,label])=><option value={key} key={key}>{label}</option>)}</select></label>
    </div>
    <label className="platform-field"><span>О себе</span><textarea value={draft.bio} onChange={change('bio')} maxLength={480} rows={3} placeholder="Что изучаете и чем хотите заниматься?"/></label>
    <div className="platform-actions"><button type="submit" className="button primary">Сохранить профиль</button>{status && <small className="platform-note" role="status">{status}</small>}</div>
    <p className="platform-note">Никнейм отображается в профиле и портфолио. Логин для входа — {account.name}.</p>
  </form>;
}

export function ProfilePage({account,workspace,onSave,onSettings,onAuth,onNavigate}) {
  const {profile,saved,runs} = workspace;
  if (!account) return <div className="platform-page">
    <Intro label="Аккаунт" title="Ваш профиль" description="Войдите, чтобы редактировать личные данные и сохранять свой прогресс в этом браузере."
      aside={<button className="button primary" onClick={onAuth}>Войти <ArrowUpRight size={16}/></button>}/>
  </div>;
  return <div className="platform-page member-page">
    <header className="member-hero glass">
      <div className="member-identity">
        <Avatar account={account} label={memberName(account,profile)}/>
        <div><div className="eyebrow">Мой профиль</div><h1>{memberName(account,profile)}</h1>
          <p>@{memberHandle(account,profile)}{profile.location && ' · '+profile.location}{profile.stage && ' · '+lifeStages[profile.stage]}</p></div>
      </div>
      <div className="platform-actions">
        {account.admin&&<a className="button primary" href="#admin">Панель администратора</a>}
        <a className="button secondary" href="#contact">Связь с администрацией</a>
        <button className="button secondary" onClick={onSettings}><Camera size={16}/> Фото и аккаунт</button>
        <button className="button secondary" onClick={()=>onNavigate('portfolio')}>Моё портфолио <ArrowUpRight size={16}/></button>
      </div>
    </header>
    <div className="member-layout">
      <MemberEditor key={account.id} account={account} profile={profile} onSave={onSave}/>
      <div className="portfolio-stack">
        <section className="portfolio-form glass">
          <div className="section-toolbar"><h2>Интересы и навыки</h2><button className="text-link" onClick={()=>onNavigate('portfolio','profile')}>Изменить <ArrowUpRight size={15}/></button></div>
          <div className="tag-list">
            {[...profile.interests.map(key=>fields[key]),...profile.skills.map(key=>skills[key])].filter(Boolean).map((label,index)=><span className="tag" key={index}>{label}</span>)}
          </div>
          {profile.goal && <p className="platform-note">{careerGoals[profile.goal]}</p>}
          {!profile.interests.length && !profile.skills.length && <p className="platform-note">Добавьте интересы, чтобы подобрать практику и возможности.</p>}
        </section>
        <section className="dashboard-panel glass">
          <div className="panel-heading"><h2>Активность</h2><UserRound size={16}/></div>
          <LinkRow title="Сохранённые возможности" note={String(saved.filter(id=>opportunities.some(o=>o.id===id)).length)} icon={Bookmark} onClick={()=>onNavigate('opportunities','saved')}/>
          <LinkRow title="Сданные кейсы" note={String(runs.length)} icon={FlaskConical} onClick={()=>onNavigate('lab','history')}/>
          <LinkRow title="Мой план" icon={Compass} onClick={()=>onNavigate('opportunities','plan')}/>
        </section>
      </div>
    </div>
  </div>;
}

