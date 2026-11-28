import { P } from './storage.js';
import { Q } from './encounter.js';
import { $ } from './dom.js';
import { createView } from './view.js';
const preset=Q.selected(location.search);let db=null,doc=null,busy=false,blocked=false,view=null;
const ctx={doc:()=>doc,busy:()=>busy||blocked,pending:()=>busy,dispatch};
function status(t){$('status').textContent=t}
function lock(x){busy=x;$('workspace').setAttribute('aria-busy',String(x));$('workspace').inert=x||blocked||!doc;$('reload').disabled=x}
function fail(e){status(e?.message||'Falha no armazenamento.');$('reload').hidden=false}
async function load(){if(busy)return;lock(true);status('Abrindo banco local…');try{if(!view)view=createView(ctx);if(db)db.close();db=await P.open(globalThis.indexedDB,preset?P.DB+'-'+Q.ID:P.DB);doc=preset?await P.load(db,()=>null,Q.seed):await P.load(db);blocked=false;view.followActive();view.render();$('reload').hidden=true;status('')}catch(e){blocked=true;fail(e)}finally{lock(false)}}
async function dispatch(a){if(busy||blocked||!doc)return false;lock(true);try{doc=await P.commit(db,doc.revision,a)}catch(e){if(e.code==='CONFLICT')blocked=true;fail(e);lock(false);return false}try{if(['start','next','undo','previous','defeat','restore','remove','resume'].includes(a.type))view.followActive();view.render();$('reload').hidden=true;status('');return true}catch(e){blocked=true;fail(Error('Alteração salva, mas a tela não pôde ser atualizada. Recarregue os dados. '+(e?.message||'')));return false}finally{lock(false)}}
$('encounter-preset').hidden=preset;$('encounter-main').hidden=!preset;
$('reload').onclick=()=>{if($('editor').open){if(!confirm('Descartar edição não salva?'))return;$('editor').close()}if(!view){location.reload();return}load()};load();
