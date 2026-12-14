import { useRef,useState } from 'react';
import {createProfile,lifeStages,careerGoals, memberHandle, memberName } from '../data/workspace';
import { ArrowRight, CircleUserRound, ImagePlus, LogOut, ShieldCheck } from 'lucide-react';
import { demoPasswordHash, readLocal, writeLocal } from '../data/storage';

const presets = ['🌙','🪐','🦊','🦉','🌿','⚡'];

export function Avatar({account,label = account.name}) {
  return <span className={'avatar ' + (account.admin ? 'admin-avatar' : '')} aria-hidden="true">
    {account.avatar?.startsWith('data:image/') ? <img src={account.avatar} alt=""/> : account.avatar || label.slice(0,1).toUpperCase()}
  </span>;
}

export function AuthPanel({onLogin}) {
  const [mode,setMode] = useState('login');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const form = useRef(null);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name')).trim();
    const password = String(data.get('password'));
    if (!/^[\p{L}\p{N}_.-]{2,24}$/u.test(name)) {
      setError('Никнейм должен содержать от 2 до 24 букв, цифр, точек, дефисов или подчёркиваний.');
      return;
    }
    if (password.length < 6) { setError('Введите пароль из 6 или более символов.'); return; }
    const id = name.toLowerCase();
    const accounts = readLocal('accounts',[]);
    const existing = accounts.find(account=>account.id === id);
    if (mode==='register' && existing) { setError('Этот никнейм уже зарегистрирован в браузере.'); return; }
    if (mode==='login' && !existing) { setError('Аккаунт не найден. Выберите «Регистрация».'); return; }
    setBusy(true);
    setError('');
    try {
      if (mode==='login') {
        const hash = await demoPasswordHash(password,existing.salt);
        if (hash !== existing.passwordHash) { setError('Неверный пароль.'); return; }
      } else {
        const salt = crypto.randomUUID();
        const passwordHash = await demoPasswordHash(password,salt);
        const values=Object.fromEntries(['email','age','stage','school','goal','location'].map(k=>[k,String(data.get(k)||'').trim()]));
        createProfile(id,values);
        writeLocal('accounts',[...accounts,{id,name,salt,passwordHash,avatar:'',status:0}]);
      }
      onLogin(id);
    } catch {
      setError('Не удалось сохранить или открыть профиль в этом браузере. Запустите проект через localhost.');
    } finally {
      setBusy(false);
    }
  }
  return <>
    <span className="glyph"><CircleUserRound size={22}/></span>
    <h2 id="dialog-title">{mode==='login' ? 'Вход в профиль' : 'Создать профиль'}</h2>
    <p className="dialog-lead">Данные остаются в этом браузере. Выберите отдельный пароль. Почта не подтверждается.</p>
    <div className="auth-options">{[['login','Вход'],['register','Регистрация']].map(([id,label])=><button className={'pill '+(mode===id?'active':'')} key={id}
      type="button" disabled={busy} aria-pressed={mode===id} onClick={()=>{setMode(id);setError('');form.current?.reset();}}>{label}</button>)}</div>
    <form className="auth-form" ref={form} onSubmit={submit}>
      <label>Никнейм<input name="name" autoComplete="username" maxLength="24" minLength="2" required placeholder="Например, beyond_24"/></label>
      <label>Пароль<input name="password" type="password" autoComplete={mode==='login'?'current-password':'new-password'} minLength="6" maxLength="128" required placeholder="От 6 символов"/></label>
      {mode==='register' && <>
      <label>Почта для связи · необязательно<input type="email" name="email" autoComplete="email" maxLength={180}/></label>
      <h3>Ваши планы</h3>
      <div className="form-split">
       <label>Возраст<input type="number" name="age" min={12} max={99} required/></label>
       <label>Город или страна<input name="location" maxLength={65}/></label>
      </div>
      <label>Чем вы сейчас занимаетесь?<select name="stage" required defaultValue=""><option value="">Выберите этап</option>{Object.entries(lifeStages).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <label>Где учитесь? · необязательно<input name="school" maxLength={100} placeholder="Школа, колледж или университет"/></label>
      <label>С чего хотите начать?<select name="goal" required defaultValue=""><option value="">Выберите цель</option>{Object.entries(careerGoals).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      </>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button primary" disabled={busy} type="submit">{busy ? 'Подождите…' : mode==='login' ? 'Войти' : 'Зарегистрироваться'} <ArrowRight size={17}/></button>
    </form>
  </>;
}

async function readAvatar(file) {
  const data = await new Promise((resolve,reject) => {
    const reader = new FileReader();
    reader.addEventListener('load',()=>resolve(reader.result),{once:true});
    reader.addEventListener('error',()=>reject(reader.error),{once:true});
    reader.readAsDataURL(file);
  });
  const image = new Image();
  image.src = data;
  await image.decode();
  return data;
}

export function ProfilePanel({account,profile,onUpdate,onLogout}) {
  const [status,setStatus] = useState('');
  const [uploading,setUploading] = useState(false);
  const fileInput = useRef(null);
  async function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/png','image/jpeg','image/webp','image/gif','image/avif'].includes(file.type) || file.size > 2*1024*1024) {
      setStatus('Выберите JPG, PNG, WebP, GIF или AVIF размером до 2 МБ.'); return;
    }
    setUploading(true);
    try {
      const avatar = await readAvatar(file);
      onUpdate({avatar});
      setStatus('Аватар обновлён.');
    } catch { setStatus('Не удалось загрузить аватар.'); }
    finally { setUploading(false); }
  }
  function update(patch) {
    try { onUpdate(patch); setStatus(''); } catch { setStatus('Не удалось сохранить изменения.'); }
  }
  return <>
    <h2 id="dialog-title">Профиль</h2>
    <div className="profile-identity"><Avatar account={account} label={memberName(account,profile)}/>
      <div><h3 className={account.admin ? 'admin-name' : ''}>{memberName(account,profile)} {account.admin && <ShieldCheck size={23} aria-label="Администратор"/>}</h3><span className="muted">@{memberHandle(account,profile)}{account.admin ? ' · Администратор' : ''}</span></div>
    </div>
    <section className="detail-section"><h3>Аватар</h3>
      <div className="presets">{presets.map((avatar,index)=><button className={'preset '+(account.avatar===avatar?'active':'')} key={avatar}
        disabled={uploading} onClick={()=>update({avatar})} aria-pressed={account.avatar===avatar} aria-label={'Выбрать аватар '+(index+1)}>{avatar}</button>)}</div>
      <input type="file" hidden ref={fileInput} accept="image/png,image/jpeg,image/webp,image/gif,image/avif" onChange={upload}/>
      <button className="button secondary" disabled={uploading} onClick={()=>fileInput.current.click()}><ImagePlus size={18}/> {uploading ? 'Загрузка…' : 'Загрузить фото'}</button>
    </section>
    {status && <p className="muted" role="status">{status}</p>}
    <button className="button secondary" onClick={onLogout}><LogOut size={17}/> Выйти</button>
  </>;
}
