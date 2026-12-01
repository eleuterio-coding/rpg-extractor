/* Two on-device providers. No text is sent to a translation service. */
(function(root){'use strict';
const info=Object.freeze({library:'@huggingface/transformers@3.8.1',model:'Xenova/opus-mt-en-ROMANCE',revision:'9d2ba69ac80c8e8453c3d9a1e2323a0e7b8ca3cd',target:'pt_br',device:'wasm',dtype:'q8'});
const cfg={sourceLanguage:'en',targetLanguage:'pt'};
const message=e=>String(e?.message||e||'Erro desconhecido').slice(0,1000);
function timeout(p,ms,stop,description){let timer;return Promise.race([Promise.resolve(p),new Promise((_,reject)=>{timer=setTimeout(()=>{try{stop?.();}finally{reject(Error(description));}},ms);})]).finally(()=>clearTimeout(timer));}
async function native(progress){
 if(!root.Translator||typeof root.Translator.create!=='function')throw Error('API Translator indisponível');
 const availability=await root.Translator.availability(cfg);if(availability==='unavailable')throw Error('Inglês → português indisponível');
 const controller=new AbortController();
 const t=await timeout(root.Translator.create({...cfg,signal:controller.signal,monitor(m){m.addEventListener('downloadprogress',e=>progress({provider:'chrome',stage:'download',percent:Math.round(e.loaded*100)}));}}),900000,()=>controller.abort(),'Tempo limite preparando Chrome');
 let closed=false;return {id:'chrome',label:'Chrome nativo',metadata:{source:'en',target:'pt'},get ready(){return !closed;},async translate(text){if(closed)throw Error('Motor encerrado');const ac=new AbortController();return timeout(t.translate(text,{signal:ac.signal}),30000,()=>ac.abort(),'Tempo limite da tradução Chrome');},destroy(){closed=true;t.destroy?.();}};
}
async function independent(progress){
 if(typeof root.Worker!=='function'||typeof root.WebAssembly==='undefined')throw Error('Navegador sem suporte a Worker/WebAssembly');
 const w=new root.Worker('./translation-worker.mjs',{type:'module',name:'rpg-local-translation'});
 let seq=0,waiting=null,closed=false;
 function end(err){if(closed)return;closed=true;w.terminate();if(waiting){const p=waiting;waiting=null;clearTimeout(p.timer);p.reject(Error(err));}}
 w.onmessage=e=>{const d=e.data;if(!waiting||d?.id!==waiting.id)return;
 if(d.type==='progress'){try{progress({provider:'transformers',...d});}catch{}return;}
 const p=waiting;waiting=null;clearTimeout(p.timer);
 if(d.type==='error')p.reject(Error(d.message||'Falha do modelo'));
 else if(d.type===p.expected)p.resolve(d);else p.reject(Error('Resposta inesperada do Worker'));};
 w.onerror=e=>{e.preventDefault?.();end(e.message||'Falha ao iniciar módulo/Worker');};w.onmessageerror=()=>end('Mensagem inválida do Worker');
 function request(command,expected,ms,text){if(closed)return Promise.reject(Error('Motor interrompido; prepare novamente para retomar'));if(waiting)return Promise.reject(Error('Motor ocupado'));return new Promise((resolve,reject)=>{
 const id=++seq,timer=setTimeout(()=>end('Tempo limite do motor local; prepare novamente para retomar'),ms);
 waiting={id,timer,resolve,reject,expected};try{w.postMessage({id,command,...(text===undefined?{}:{text})});}catch(e){end(message(e));}
 });}
 try{const ready=await request('init','ready',900000);if(typeof ready.sample!=='string'||!/\bgato\b/iu.test(ready.sample))throw Error('Autoteste do modelo não confirmado');return {id:'transformers',label:'Transformers.js (Firefox / Chrome)',metadata:{...info,selfTest:ready.sample},get ready(){return !closed;},async translate(text){const d=await request('translate','result',120000,text);if(typeof d.text!=='string'||!d.text.trim())throw Error('Resposta vazia do modelo');return d.text;},destroy(){end('Motor encerrado');}};
 }catch(e){end(message(e));throw e;}
}
async function create(mode='auto',progress=()=>{}){
 if(!['auto','chrome','transformers'].includes(mode))throw Error('Motor desconhecido');
 if(mode!=='transformers'){try{return await native(progress);}catch(e){if(mode==='chrome')throw e;progress({provider:'chrome',stage:'fallback',message:message(e)});}}
 return independent(progress);
}
root.RPGTranslationProviders=Object.freeze({create,info});
})(globalThis);
