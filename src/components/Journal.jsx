import {useState,useRef} from 'react';
import published from '../data/discussion.json';
import campuses from '../data/campuses.json';
import {campusAsset,matches} from './ui';
import {readLocal,writeLocal} from '../data/storage';

function Cover({post,credit=false}){
 const photo=campuses[post.campus]?.[0];
 if(!photo&&!post.image)return null;
 return <figure><img src={post.image||campusAsset(photo.file)} alt={photo?.caption||''}/>
  {credit&&photo&&<figcaption><a href={photo.source} target="_blank" rel="noreferrer">{photo.author||'Wikimedia Commons'}</a> {photo.license&&<a href={photo.license} target="_blank" rel="noreferrer">Лицензия</a>}</figcaption>}
 </figure>
}
function Reader({post}){
 return <article className="reading folio-box">
  <div className="eyebrow">Beyonders / {post.tag}</div><h1>{post.title}</h1>
  <Cover post={post} credit/>
  {post.body.split('\n').map((line,i)=>{
   const Tag=line.startsWith('## ')?'h2':'p';
   return <Tag key={i}>{line.replace(/^## /,'').replace(/^- /,'• ').split(/(\*\*.+?\*\*|_.+?_)/g).map((part,j)=>j%2===0?part:part.startsWith('_')?<em key={j}>{part.slice(1,-1)}</em>:<strong key={j}>{part.slice(2,-2)}</strong>)}</Tag>
  })}
  {post.photos?.map((src,i)=><img key={i} src={src} alt={'Иллюстрация '+(i+1)}/>)}
 </article>
}
export async function resize(file){
 const bitmap=await createImageBitmap(file);
 const canvas=document.createElement('canvas');
 const scale=Math.min(1,1300/Math.max(bitmap.width,bitmap.height));
 canvas.width=bitmap.width*scale; canvas.height=bitmap.height*scale;
 canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
 bitmap.close();
 return canvas.toDataURL('image/jpeg',.8);
}
export default function Journal({account,editing=false}){
 const admin=editing && account?.status===1;
 const key='edition.shared.v1';
 const [list,setList]=useState(()=>readLocal(key,admin?readLocal('edition.'+account.id,published):published));
 const [draft,edit]=useState(null),[post,open]=useState(null),[query,search]=useState('');
 const [error,warn]=useState(''),[busy,load]=useState(false);
 const ref=useRef();
 const patch=fields=>edit(old=>({...old,...fields}));
 function save(next){
  try{writeLocal(key,next);setList(next);edit(null);warn('');search('');window.scrollTo(0,0)}
  catch{warn('Не хватает места. Уменьшите количество фотографий.')}
 }
 function format(mark,end=''){
  const {selectionStart:a,selectionEnd:b,value}=ref.current;
  const start=end?'':(a && value[a-1]!=='\n'?'\n':'');
  const text=value.slice(a,b)||'Текст';
  patch({body:value.slice(0,a)+start+mark+text+end+value.slice(b)});
  const pos=a+start.length+mark.length;
  requestAnimationFrame(()=>{ref.current?.focus();ref.current?.setSelectionRange(pos,pos+text.length)});
 }
 async function attach(e){
  const files=Array.from(e.target.files);
  e.target.value='';
  if(!files.length)return;
  if(files.length>4||files.some(f=>f.size>8000000))return warn('До 4 фото, каждое до 8 МБ.');
  load(true);warn('');
  try{
   const [image,...photos]=await Promise.all(files.map(resize));
   patch({image,photos,campus:null});
  }catch{warn('Не удалось прочитать фото. Попробуйте JPEG или PNG.')}
  finally{load(false)}
 }
 function download(){
  const url=URL.createObjectURL(new Blob([JSON.stringify(list,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='discussion.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
 }
 if(admin&&draft)return <section className="journal">
  <form className="editor glass" onSubmit={e=>{
   e.preventDefault();
   if(!draft.title.trim()||!draft.body.trim()||!draft.tag.trim())return warn('Заполните заголовок, рубрику и текст.');
   const {original,...item}=draft;
   save([item,...list.filter(p=>p!==original)]);
  }}>
   <h1>Материал редакции</h1>
   <label>Заголовок<input required maxLength={130} value={draft.title} onChange={e=>patch({title:e.target.value})}/></label>
   <label>Рубрика<input required maxLength={45} value={draft.tag} onChange={e=>patch({tag:e.target.value})}/></label>
   <div className="tag-list">{[['Жирный','**','**'],['Курсив','_','_'],['Подзаголовок','## '],['Список','- ']].map(([name,m,end])=><button type="button" className="pill" key={name} onClick={()=>format(m,end)}>{name}</button>)}</div>
   <textarea ref={ref} aria-label="Текст темы" required rows={10} value={draft.body} onChange={e=>patch({body:e.target.value})}/>
   <label>Заменить фото · первое будет обложкой<input type="file" multiple disabled={busy} accept="image/jpeg,image/png,image/webp" onChange={attach}/></label>
   <div className="tag-list">
    <button className="button primary" disabled={busy}>Сохранить локально</button>
    <button className="pill" type="button" disabled={busy} onClick={()=>patch({photos:[],image:null,campus:null})}>Убрать фото</button>
    <button className="pill" type="button" disabled={busy} onClick={()=>{edit(null);warn('')}}>Отмена</button>
   </div><span role="alert">{error}</span>
  </form>
  <div className="eyebrow">Предпросмотр</div><Reader post={draft}/>
 </section>
 if(post)return <section className="journal"><button className="button secondary" onClick={()=>open(null)}>← Все темы</button><Reader post={post}/></section>
 const results=list.filter(p=>matches(query,p.title,p.body,p.tag));
 return <section className="journal">
  <header className="platform-intro"><div><div className="eyebrow">Beyonders / Journal</div><h1>Обсуждение</h1><p>Разборы от редакции о выборе профессии и первых проектах. </p></div></header>
  {admin&&<div className="editor glass"><p>Локальная редакция. Для публикации замените src/data/discussion.json экспортом и обновите сайт.</p>
   <div className="tag-list"><button className="button primary" onClick={()=>edit({title:'',tag:'Практика',body:''})}>Новая тема</button><button className="button secondary" onClick={download}>Экспорт JSON</button></div>{error}</div>}
  <input type="search" aria-label="Поиск тем" placeholder="Поиск по темам и рубрикам" value={query} onChange={e=>search(e.target.value)}/>
  {!results.length&&<p>Тем не найдено. Попробуйте другой запрос.</p>}
  {results.map((p,i)=><div className="journal-item glass" key={i}>
   <button className="story" onClick={()=>{open(p);window.scrollTo(0,0)}}>
    <Cover post={p}/><div><span className="eyebrow">{p.tag} / {Math.ceil(p.body.length/900)} мин</span><h2>{p.title}</h2><p>{p.body.replace(/[#*_]/g,'')}</p></div>
   </button>
   {admin&&<div className="tag-list"><button className="pill" onClick={()=>{edit({...p,original:p});window.scrollTo(0,0)}}>Изменить</button><button className="pill" onClick={()=>{if(confirm('Удалить тему из локальной редакции?'))save(list.filter(x=>x!==p))}}>Удалить</button></div>}
  </div>)}
 </section>
}
