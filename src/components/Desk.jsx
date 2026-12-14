import MediaDesk from './MediaDesk';
import {useState} from 'react';
import {inbox,moderate} from '../data/workspace';
import {labs} from '../data/labs';
import {Intro,Sections} from './platform-ui';
import {RunDetail} from './ExperienceLab';
import Journal from './Journal';
const notice='Локальный режим. Работы, сообщения и ответы видны только в этом браузере. Отправки на сервер нет.';
export function Contact({workspace,commit}){
 const [message,set]=useState('');
 function send(e){
  e.preventDefault();
  const data=new FormData(e.target);
  const body=data.get('body').trim();
  if(!body)return set('Опишите вопрос.');
  const item={id:crypto.randomUUID(),type:data.get('type'),body,state:'Новое',completedAt:new Date().toISOString()};
  if(commit(w=>({...w,tickets:[item,...w.tickets??[]]}))){
   e.target.reset();set('Обращение добавлено в локальную очередь.');
  }
 }
 return <div className="platform-page"><Intro label="Поддержка" title="Связь с администрацией" description={notice}/>
 <form className="folio-box editor" onSubmit={send}>
  <label className="platform-field">Тема<select name="type">{['Предложение','Жалоба','Ошибка на сайте','Добавить программу','Вопрос'].map(t=><option key={t}>{t}</option>)}</select></label>
  <label>Обращение<textarea name="body" rows="5" required maxLength={2400} placeholder="Что произошло или чего вам не хватает? Не указывайте личные данные."/></label>
  <button className="button primary">Оставить обращение</button><span role="status">{message}</span>
 </form>
 <h2>Мои обращения</h2>
 {(workspace.tickets||[]).map(t=><article key={t.id} className="folio-box"><small>{t.state} · {new Date(t.completedAt).toLocaleString('ru')}</small><h3>{t.type}</h3><p>{t.body}</p>{t.reply&&<blockquote>Ответ · {t.reply}</blockquote>}</article>)}
 {!workspace.tickets?.length&&<p>Здесь появятся ваши сообщения и ответы.</p>}</div>
}
export function Desk({account}){
 const [tab,select]=useState('practice'),[filter,change]=useState('new'),[msg,set]=useState('');
 if(account?.status!==1)return <p>Доступ только для администратора.</p>;
 const rows=inbox(account).filter(({item})=>Boolean(item.labId)===(tab==='practice'));
 const active=rows.filter(({item})=>filter==='all'||['Новое','На проверке'].includes(item.state));
 function respond(e,owner,item){
  e.preventDefault();const data=new FormData(e.target);
  try{moderate(account,owner,item,data.get('state'),data.get('reply'));set('Ответ сохранён · '+new Date().toLocaleTimeString('ru')+' '+item.id.slice(0,5))}
  catch(err){set(err.message)}
 }
 return <div className="platform-page"><Intro label="Beyonders / Управление" title="Панель администратора" description={notice}/>
 <Sections group="desk" tabs={[[ 'practice','Практика'],['messages','Обращения'],['posts','Редакция'],['photos','Галереи']]} value={tab} onChange={id=>{select(id);set('')}}/>
 {tab==='photos'?<MediaDesk/>:tab==='posts'?<Journal account={account} editing/>:<>
 <div className="platform-actions">{[['new','Ожидают ответа'],['all','Вся история']].map(([id,title])=><button key={id} className={'pill '+(filter===id?'active':'')} onClick={()=>change(id)}>{title}</button>)}</div>
 <span role="status">{msg}</span>
 {!active.length&&<p>В этой очереди пока пусто.</p>}
 {active.map(({owner,item})=>{
  const lab=labs.find(l=>l.id===item.labId);
  return <details className="folio-box" key={item.id}>
   <summary>{item.state} · {owner?.name||'Гость'} · {lab?.title||item.type} · {new Date(item.completedAt).toLocaleDateString('ru')}</summary>
   {lab?<><p>{lab.scenario}</p><RunDetail lab={lab} run={item} reviewing/></>:<p>{item.body}</p>}
   <form className="editor" onSubmit={e=>respond(e,owner,item)}>
    <label className="platform-field">Решение<select name="state">{(lab?['Принято','На доработку']:['В работе','Закрыто']).map(x=><option key={x}>{x}</option>)}</select></label>
    <label>Ответ<textarea rows="4" required maxLength="2400" name="reply" defaultValue={item.reply} placeholder={lab?'Связь с данными, обоснованность решения и риски. Что улучшить?':'Ответ пользователю'}/></label>
    <button className="button primary">Сохранить ответ</button>
   </form>
  </details>
 })}
 </>}</div>
}
