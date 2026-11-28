import { S } from './schema.js';
export const P=(function persistence(S){
 const DB='rpg-organizador-combate-v2',KEY='rpg-organizador-combate:v1',STORE='workspace',ID='current',BACKUP='legacy-source';
 function open(factory=globalThis.indexedDB,name=DB){return new Promise((resolve,reject)=>{if(!factory)return reject(Error('IndexedDB indisponível.'));const r=factory.open(name,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE)};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Banco bloqueado por outra aba.'));r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>db.close();resolve(db)}})}
 function tx(db,work){return new Promise((resolve,reject)=>{const t=db.transaction(STORE,'readwrite'),o=t.objectStore(STORE);let result,reason;t.oncomplete=()=>resolve(result);t.onabort=()=>reject(reason||t.error||Error('Transação cancelada.'));t.onerror=()=>{reason=reason||t.error};const fail=e=>{reason=e;try{t.abort()}catch{reject(e)}};try{work(o,v=>result=v,fail)}catch(e){fail(e)}})}
 function load(db,read=()=>localStorage.getItem(KEY)){return tx(db,(o,done,fail)=>{const r=o.get(ID);r.onsuccess=()=>{try{if(r.result!==undefined){done(S.validate(r.result));return}const raw=read(),d=S.migrate(raw);if(raw!==null)o.add({schemaVersion:1,sourceKey:KEY,raw},BACKUP);o.add(d,ID);done(d)}catch(e){fail(e)}}})}
 function commit(db,revision,a){return tx(db,(o,done,fail)=>{const r=o.get(ID);r.onsuccess=()=>{try{const d=S.validate(r.result);if(d.revision!==revision){const e=Error('Outra aba alterou o combate. Recarregue os dados.');e.code='CONFLICT';throw e}const next=S.change(d,a);o.put(next,ID);done(next)}catch(e){fail(e)}}})}
 return {open,load,commit,DB,KEY,STORE,ID,BACKUP}
})(S);
