import { useSyncExternalStore } from 'react';
import { readLocal, writeLocal } from './storage';

const empty = {
  version:1,
  saved:[],
  drafts:{},
  runs:[],
  compare:[],
  profile:{age:'',bio:'',interests:[],skills:[],works:[]},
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
