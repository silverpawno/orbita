import { useSyncExternalStore } from 'react';
import { readLocal, writeLocal } from './storage';

const empty = {
  version:1,
  saved:[],
  applications:{},
  drafts:{},
  runs:[],
  compare:[],
  profile:{age:'',bio:'',displayName:'',userHandle:'',location:'',stage:'',goal:'',interests:[],skills:[],works:[]},
};

const snapshots = new Map();
const listeners = new Set();
const prefix = 'workspace.v1.';
const storageKey = account => prefix + (account ? 'account.' + encodeURIComponent(account.id) : 'guest');

function get(key) {
  if (!snapshots.has(key)) {
    const stored = readLocal(key,null);
    const current = stored?.version === 1 ? {...empty,...stored,profile:{...empty.profile,...stored.profile}} : empty;
    snapshots.set(key,current);
  }
  return snapshots.get(key);
}

function subscribe(listener) {
  listeners.add(listener);
  const crossTab = event => {
    if (event.key === null) snapshots.clear();
    else if (event.key.startsWith('beyonders.' + prefix)) snapshots.delete(event.key.slice('beyonders.'.length));
    else return;
    listener();
  };
  window.addEventListener('storage',crossTab);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage',crossTab);
  };
}

// Components use workspace actions so a future backend can replace the persistence layer.
export function useWorkspace(account) {
  const key = storageKey(account);
  const workspace = useSyncExternalStore(subscribe,()=>get(key));
  function commit(change) {
    const latest = get(key);
    const next = change(latest);
    if (next === latest) return;
    try {
      writeLocal(key,next);
    } finally {
      // Keep the current session usable if browser persistence is unavailable.
      snapshots.set(key,next);
      listeners.forEach(notify=>notify());
    }
  }
  return [workspace,commit];
}

export function toggleValue(values, value) {
  return values.includes(value) ? values.filter(item=>item!==value) : [...values,value];
}


export const lifeStages = {school:'Школа',college:'Колледж',university:'Университет',work:'Работаю',exploring:'Выбираю направление'};
export const careerGoals = {explore:'Выбрать профессию',study:'Найти образовательную программу',practice:'Получить опыт',portfolio:'Собрать портфолио'};
export const applicationStages = {planning:'В планах',preparing:'Готовлю заявку',submitted:'Подано'};

export function memberHandle(account,profile) {
  return profile.userHandle || account?.name || '';
}

export function memberName(account,profile) {
  return profile.displayName || memberHandle(account,profile) || 'Моё портфолио';
}

// Local adapter. In production the server must enforce status and ownership.
export function createProfile(id,values){
 const key=storageKey({id});
 const next={...empty,profile:{...empty.profile,...values}};
 writeLocal(key,next);
 snapshots.set(key,next);
}
export function inbox(admin){
 if(admin?.status!==1)return [];
 return [null,...readLocal('accounts',[])].flatMap(owner=>{
  const {runs,tickets=[]}=get(storageKey(owner));
  return [...runs.filter(r=>r.state),...tickets].map(item=>({item,owner}));
 }).sort((a,b)=>b.item.completedAt.localeCompare(a.item.completedAt));
}
export function moderate(admin,owner,item,state,reply){
 if(admin?.status!==1||!reply.trim())throw Error('Нужны права администратора и комментарий.');
 const key=storageKey(owner),ws=get(key),field=item.labId?'runs':'tickets';
 const next={...ws,[field]:ws[field].map(r=>r.id===item.id?{...r,state,reply:reply.trim(),reviewer:admin.name}:r)};
 writeLocal(key,next);
 snapshots.set(key,next);
 listeners.forEach(fn=>fn());
}
