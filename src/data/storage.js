export function readLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem('beyonders.'+key)) ?? fallback; }
  catch { return fallback; }
}

export function writeLocal(key,value) {
  localStorage.setItem('beyonders.'+key,JSON.stringify(value));
}

export async function demoPasswordHash(password, salt) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
  const bits = await crypto.subtle.deriveBits({name:'PBKDF2',salt:encoder.encode(salt),iterations:120000,hash:'SHA-256'},key,256);
  return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2,'0')).join('');
}
