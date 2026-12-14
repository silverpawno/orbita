import {useState} from 'react';
import {universities} from '../data/universities';
import {awards} from '../data/awards';
import {readLocal,writeLocal} from '../data/storage';
import {resize} from './Journal';
import defaults from '../data/gallery.json';
const records=[...universities,...awards];
export default function MediaDesk(){
 const [id,setId]=useState(records[0].id),[q,search]=useState(''),[note,set]=useState(''),[busy,load]=useState(false);
 const [all,update]=useState(()=>readLocal('galleries.v1',defaults));
 const found=records.filter(r=>(r.name+' '+(r.city||'')+' '+r.short).toLowerCase().includes(q.toLowerCase()));
 const slides=all[id]||[];
 function save(list){
  const next={...all,[id]:list};
  try{writeLocal('galleries.v1',next);update(next);set('Сохранено на устройстве.')}
  catch{set('Недостаточно места. Уменьшите фото или удалите ненужные снимки.')}
 }
 async function submit(e){
  e.preventDefault();const form=e.target,data=new FormData(form),file=data.get('photo');
  if(!file.size||file.size>8000000)return set('Выберите фото до 8 МБ.');
  load(true);
  try{
   const image=await resize(file);
   save([...slides,{image,caption:data.get('caption'),author:data.get('author')}]);form.reset();
  }catch{set('Не удалось обработать это фото.')}finally{load(false)}
 }
 function download(){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(all)],{type:'application/json'}));a.download='gallery.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
 }
 return <section className="folio-box">
 <h2>Фото для каталога</h2><p>Используйте свои снимки или фото с разрешением на публикацию. Для общего доступа экспортируйте файл в src/data/gallery.json и пересоберите сайт.</p>
 <form className="editor" onSubmit={submit}>
  <label>Поиск карточки<input disabled={busy} value={q} onChange={e=>{
   const v=e.target.value;search(v);set('');
   setId(records.find(r=>(r.name+' '+(r.city||'')+' '+r.short).toLowerCase().includes(v.toLowerCase()))?.id||'');
  }}/></label>
  <label className="platform-field">Карточка<select required disabled={busy} value={id} onChange={e=>{setId(e.target.value);set('')}}>{found.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
  {!found.length&&<span>Не найдено</span>}
  <label>Фото<input required name="photo" type="file" accept="image/png,image/jpeg,image/webp"/></label>
  <label>Подпись<input required name="caption" maxLength={130}/></label>
  <label>Автор<input required name="author" maxLength={80}/></label>
  <button className="button primary" disabled={!id||busy}>Добавить фото</button>
  <span role="status">{note}</span>
 </form>
 {slides.map((s,i)=><div key={i} className="meter"><img src={s.image} width="72" alt={s.caption}/><span>{s.caption}</span><button className="pill" disabled={busy} onClick={()=>confirm('Убрать фото?')&&save(slides.filter((_,n)=>n!==i))}>Удалить</button></div>)}
 <button className="button secondary" onClick={download}>Экспорт JSON</button>
 </section>
}
