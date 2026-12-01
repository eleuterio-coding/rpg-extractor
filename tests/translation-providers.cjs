/* Mock browser APIs; not evidence of actual model inference. */
async function run(load,source,coreSource,workerSource,uiSource){
 const passed=[];const ok=(name,test)=>{if(!test)throw Error(name);passed.push(name);};
 const root={WebAssembly:{},Worker:null};let created=[],mode='success',last=null;
 class MockWorker{
 constructor(url,options){created.push({url:String(url),options});last=this;}
 postMessage(m){this.messages=(this.messages||[]).concat(m);Promise.resolve().then(()=>{
   if(mode==='crash'){this.onerror?.({message:'CDN blocked'});return;}
   if(m.command==='init'){this.onmessage?.({data:{id:m.id,type:'progress',stage:'progress',file:'model.onnx',percent:25}});this.onmessage?.({data:{id:m.id,type:mode==='bad-init'?'error':'ready',message:'Model unavailable',sample:mode==='bad-smoke'?'English':'O gato está dormindo.'}});}
   else this.onmessage?.({data:{id:m.id,type:mode==='bad-output'?'error':'result',message:'Rejected',text:'Texto traduzido.'}});
 });}
 terminate(){this.terminated=true;}
 }
 root.Worker=MockWorker;load(root,source);
 const P=root.RPGTranslationProviders,progress=[];
 let t=await P.create('auto',p=>progress.push(p));ok('Firefox auto fallback',t.id==='transformers'&&t.ready&&progress[0].stage==='fallback');ok('same origin relative module worker',created[0].url==='./translation-worker.mjs'&&created[0].options.type==='module');ok('model file progress forwarded',progress.some(p=>p.file==='model.onnx'&&p.percent===25));ok('local worker translate',await t.translate('A text')==='Texto traduzido.');ok('worker only receives local messages',last.messages.map(x=>x.command).join(',')==='init,translate');ok('model metadata',t.metadata.revision===P.info.revision&&t.metadata.target==='pt_br');t.destroy();ok('terminate worker and invalidate',last.terminated&&!t.ready);
 let rejected=false;try{await t.translate('After close');}catch{rejected=true;}ok('closed worker rejects',rejected);
 root.Translator={availability:async()=> 'available',create:async()=>({translate:async()=> 'Nativo',destroy(){}})};
 const count=created.length;t=await P.create('auto');ok('Chrome native preferred',t.id==='chrome'&&created.length===count&&await t.translate('text')==='Nativo');t.destroy();ok('native destroyed',!t.ready);
 t=await P.create('transformers');ok('force independent despite native available',t.id==='transformers');t.destroy();
 root.Translator.availability=async()=> 'unavailable';t=await P.create('auto');ok('Chrome unsupported language fallback',t.id==='transformers');t.destroy();
 rejected=false;try{await P.create('chrome');}catch{rejected=true;}ok('explicit Chrome mode does not silently switch',rejected);
 root.Translator.availability=async()=> 'available';root.Translator.create=async()=>{throw Error('native creation failed');};t=await P.create('auto');ok('native creation failure fallback',t.id==='transformers');t.destroy();
 for(const m of ['bad-init','bad-smoke','crash']){mode=m;rejected=false;try{await P.create('transformers');}catch{rejected=true;}ok('prepare failure cleans worker '+m,rejected&&last.terminated);}
 mode='bad-output';t=await P.create('transformers');rejected=false;try{await t.translate('invalid');}catch{rejected=true;}ok('worker error forwarded',rejected);t.destroy();
 root.Worker=null;rejected=false;try{await P.create('transformers');}catch{rejected=true;}ok('missing Worker clean failure',rejected);root.Worker=MockWorker;mode='success';
 const fakeRoot={};load(fakeRoot,coreSource);const L=fakeRoot.RPGL10n,cacheMap=new Map(),cache={get:async k=>cacheMap.get(k),set:async(k,v)=>cacheMap.set(k,v)};
 const f=[['registros.jsonl',JSON.stringify({id:'a',data:{entries:['The target moves 30 feet.','Another creature acts.']}})]],original=JSON.stringify(f),opt={system:'dnd',language:'both',metric:true},controls={allowPartial:true,providerInfo:{id:'transformers',...P.info}};
 t=await P.create('transformers');let a=await L.build(f,opt,text=>t.translate(text),cache,()=>{},()=>false,{...controls,providerAvailable:()=>t.ready}),m=JSON.parse(a[0][1]);ok('manifest contains provider and origins',m.translationProvider.id==='transformers'&&m.translationOrigins.transformers===m.localized);ok('source and all fields preserved',JSON.stringify(f)===original&&m.localized===m.eligible&&m.pending===0);t.destroy();
 a=await L.build(f,opt,()=>{throw Error('cache should be used');},cache,()=>{},()=>false,{allowPartial:true,providerInfo:{id:'chrome'},providerAvailable:()=>false});m=JSON.parse(a[0][1]);ok('cache reused across providers with truthful origin',m.cacheHits===m.eligible&&m.translationOrigins.transformers===m.eligible);
 a=await L.build(f,opt,()=>{throw Error('dead worker should not be called');},null,()=>{},()=>false,{...controls,providerAvailable:()=>false});m=JSON.parse(a[0][1]);ok('terminated worker exports partial without futile attempts',m.partial&&m.pending===m.eligible&&m.attempts===0);
 ok('pin library and model revision',workerSource.includes('@huggingface/transformers@3.8.1')&&workerSource.includes(P.info.revision)&&workerSource.includes('>>pt_br<< '));ok('WASM no cross origin isolation required',workerSource.includes("device:'wasm'")&&workerSource.includes('numThreads=1')&&workerSource.includes('proxy=false'));ok('model cache enabled',workerSource.includes('env.useBrowserCache=true'));ok('UI retains partial and provider options',uiSource.includes('Pausar e salvar ZIP parcial')&&uiSource.includes('l10nProvider')&&uiSource.includes('providerAvailable'));
 return {passed:passed.length,tests:passed,scope:'Mock browser APIs; no model downloaded or actual Firefox inference'};
}
if(typeof module!=='undefined'&&require.main===module){const fs=require('node:fs'),path=require('node:path'),read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');run((root,s)=>new Function('globalThis',s)(root),read('translation-providers.js'),read('localization.js'),read('translation-worker.mjs'),read('localization-ui.js')).then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error(e);process.exitCode=1;});}
