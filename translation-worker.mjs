/* Local inference only. Versioned library/model; no inference endpoint. */
const libraryURL='https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
const model='Xenova/opus-mt-en-ROMANCE',revision='9d2ba69ac80c8e8453c3d9a1e2323a0e7b8ca3cd',prefix='>>pt_br<< ';
let pipe=null,busy=false;
const send=(id,type,data={})=>self.postMessage({id,type,...data});
async function translate(text){
 if(typeof text!=='string'||text.length>1200)throw Error('Trecho inválido ou acima de 1200 caracteres');
 if(!text.trim())return text;
 if(pipe.tokenizer.encode(prefix+text).length>450){
   const mid=Math.floor(text.length/2),spaces=[...text.matchAll(/\s+/gu)].filter(m=>m.index>0&&m.index+m[0].length<text.length);
   const split=spaces.sort((a,b)=>Math.abs(a.index-mid)-Math.abs(b.index-mid))[0];
   if(!split)throw Error('Trecho ultrapassa limite de tokens sem divisão segura');
   return await translate(text.slice(0,split.index))+split[0]+await translate(text.slice(split.index+split[0].length));
 }
 const out=await pipe(prefix+text,{max_new_tokens:512,num_beams:1,do_sample:false,truncation:false});
 const value=out?.[0]?.translation_text;
 if(typeof value!=='string'||!value.trim()||value.includes('>>pt_br<<'))throw Error('Resposta do modelo inválida');
 if(pipe.tokenizer.encode(value).length>=510)throw Error('Possível truncamento da saída do modelo');
 return value;
}
async function init(id){
 if(!pipe){
 send(id,'progress',{stage:'library'});
 const {pipeline,env}=await import(libraryURL);
 env.allowLocalModels=false;env.allowRemoteModels=true;env.useBrowserCache=true;
 env.backends.onnx.wasm.numThreads=1;env.backends.onnx.wasm.proxy=false;
 pipe=await pipeline('translation',model,{revision,device:'wasm',dtype:'q8',progress_callback:p=>{
   send(id,'progress',{stage:p.status,file:p.file||null,loaded:Number.isFinite(p.loaded)?p.loaded:null,total:Number.isFinite(p.total)?p.total:null,percent:Number.isFinite(p.progress)?p.progress:null});
 }});
 }
 send(id,'progress',{stage:'smoke'});
 const sample=await translate('The cat is sleeping.');
 if(!/\bgato\b/iu.test(sample))throw Error('Autoteste inglês → português não confirmado: '+sample.slice(0,100));
 send(id,'ready',{sample});
}
self.onmessage=async e=>{
 const {id,command,text}=e.data||{};
 if(!Number.isSafeInteger(id))return;
 if(busy){send(id,'error',{message:'Motor ocupado'});return;}
 busy=true;
 try{
   if(command==='init')await init(id);
   else if(command==='translate'){if(!pipe)throw Error('Motor não preparado');send(id,'result',{text:await translate(text)});}
   else throw Error('Comando desconhecido');
 }catch(e){send(id,'error',{message:String(e?.message||e).slice(0,1000)});}
 finally{busy=false;}
};
