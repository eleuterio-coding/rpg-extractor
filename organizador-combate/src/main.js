import { P } from './storage.js';
import { $ } from './dom.js';
import { createView } from './view.js';
let db=null,doc=null,busy=false,blocked=false;const ctx={doc:()=>doc,busy:()=>busy||blocked,pending:()=>busy,dispatch};const view=createView(ctx);
function status(t){$('status').textContent=t}
function lock(x){busy=x;$('workspace').setAttribute('aria-busy',String(x));$('workspace').inert=x||blocked||!doc;$('reload').disabled=x}
function fail(e){status(e?.message||'Falha no armazenamento.');$('reload').hidden=false}
async function load(){if(busy)return;lock(true);try{if(!db)db=await P.open();doc=await P.load(db);blocked=false;$('reload').hidden=true;view.followActive();view.render();status('')}catch(e){blocked=true;fail(e)}finally{lock(false)}}
async function dispatch(a){if(busy||blocked||!doc)return false;lock(true);try{doc=await P.commit(db,doc.revision,a);if(['start','next','undo','previous','defeat','restore','remove','resume'].includes(a.type))view.followActive();view.render();status('');return true}catch(e){if(e.code==='CONFLICT')blocked=true;fail(e);return false}finally{lock(false)}}
$('reload').onclick=()=>{if($('editor').open){if(!confirm('Descartar edição não salva?'))return;$('editor').close()}load()};load();
