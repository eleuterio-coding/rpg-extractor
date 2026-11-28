import {readFileSync} from 'node:fs';
const names=["legacy-engine","initiative","abilities","weapons","sizes","engine","schema","storage","dom","drag","sheet","view","main"];
const bundle=function bundle(source,names){
 const mods=[];for(const n of names){let src=source['src/'+n+'.js'];const exports=[...src.matchAll(/\bexport\s+(?:const|function)\s+([\w$]+)/g)].map(m=>m[1]);src=src.replace(/^import\s+\{([^}]+)\}\s+from\s+'\.\/([^']+)\.js';\s*$/gm,(_,bindings,dep)=>'const {'+bindings.replace(/\s+as\s+/g,': ')+'} = modules['+JSON.stringify(dep)+'];').replace(/\bexport\s+(?=const|function)/g,'');mods.push('modules['+JSON.stringify(n)+'] = (()=>{\n'+src+'\nreturn {'+exports.join(',')+'};\n})();')}
 return '// Gerado por build.mjs — não editar manualmente.\n(()=>{"use strict";const modules=Object.create(null);try{\n'+mods.join('\n')+'\n}catch(e){const s=document.getElementById("status");if(s)s.textContent="Falha de inicialização: "+(e?.message||e);const r=document.getElementById("reload");if(r){r.hidden=false;r.disabled=false;}console.error(e)}})();\n';
};
const mockDOM=function mockDOM(html){
 class Node{constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.listeners={};this.value='';this.textContent='';this.open=false;this.disabled=false;this.hidden=false;this.classList={add(){},remove(){}}}get valueAsNumber(){return this.value===''?NaN:Number(this.value)}append(...n){this.children.push(...n);for(const x of n)x.parentElement=this}replaceChildren(...n){this.children=[];this.append(...n)}addEventListener(k,f){(this.listeners[k]??=[]).push(f)}async fire(k){const event={preventDefault(){}};for(const f of this.listeners[k]??[])await f(event);await this['on'+k]?.(event)}setAttribute(k,v){this[k]=v}focus(){}scrollIntoView(){}showModal(){this.open=true}close(){this.open=false}reset(){}querySelectorAll(q){const all=this.children.flatMap(n=>[n,...n.querySelectorAll(q)]);return all.filter(n=>q==='input'?n.tag==='input':q==='[data-weapon]'?n.dataset.weapon!==undefined:false)}remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(n=>n!==this)}}
 const nodes=Object.fromEntries([...html.matchAll(/<([a-z]+)[^>]*\bid="([^"]+)"/g)].map(m=>[m[2],new Node(m[1])]));
 return {nodes,document:{getElementById:id=>nodes[id]??null,createElement:tag=>new Node(tag)}}
};
const uiTest=async function uiTest(html,src,names,bundle){
 const {nodes,document}=mockDOM(html);const results=[];const ok=(n,b)=>{if(!b)throw Error(n);results.push(n)};const storage=`export const P={async open(){return {close(){}}},async load(){return saved??(saved=modules.schema.S.fresh())},async commit(db,revision,a){if(saved.revision!==revision)throw Error('conflict');return saved=modules.schema.S.change(saved,a)}};`;
 const script=bundle({...src,"src/storage.js":storage},names);
 const errors=[];new Function("document","console","confirm","location","prompt","saved",script)(document,{error:e=>errors.push(String(e))},()=>true,{reload(){}},()=>'1',null);
 for(let i=0;i<15;i++)await Promise.resolve();
 ok('inicialização libera interface',nodes.workspace.inert===false&&nodes.status.textContent===''&&!errors.length);
 ok('adicionar habilitado',typeof nodes.add.onclick==='function'&&!nodes.add.disabled);
 await nodes.add.fire('click');ok('abre cadastro',nodes.editor.open);
 nodes.name.value='Goblin';nodes.max.value='10';nodes.init.value='15';
 for(const [attr,score,expect] of [['FOR','8','-1'],['DES','15','+2'],['CON','10','+0'],['INT','1','-5'],['SAB','30','+10'],['CAR','11','+0']]){nodes['attr-'+attr+'-score'].value=score;await nodes['attr-'+attr+'-score'].fire('input');ok(attr+' MOD ao digitar',nodes['attr-'+attr+'-mod'].value===expect);ok(attr+' salvaguarda automática',Number(nodes['attr-'+attr+'-save'].value)===Number(expect))}
 nodes['attr-DES-save'].value='5';await nodes['attr-DES-save'].fire('input');nodes['attr-DES-score'].value='18';await nodes['attr-DES-score'].fire('change');ok('manual preservada',nodes['attr-DES-mod'].value==='+4'&&nodes['attr-DES-save'].value==='5');nodes['attr-DES-save'].value='';await nodes['attr-DES-save'].fire('input');await nodes['attr-DES-save'].fire('change');ok('limpar restaura automática',Number(nodes['attr-DES-save'].value)===4);
 await nodes['weapon-add'].fire('click');ok('botão arma',nodes['weapon-rows'].children.length===1);nodes['weapon-rows'].children[0].querySelectorAll('[data-weapon]')[0].value='Cimitarra';
 await nodes.form.fire('submit');ok('salvar fecha editor',!nodes.editor.open);ok('combatente renderizado',nodes.list.children.length===1&&nodes.sheets.children.length===1);await nodes.start.fire('click');ok('iniciar combate',nodes.round.textContent===1);await nodes.next.fire('click');ok('próximo turno',nodes.round.textContent===2);await nodes.pause.fire('click');ok('pausar',nodes.pause.textContent==='Retomar'&&nodes.next.disabled);await nodes.pause.fire('click');ok('retomar',!nodes.next.disabled);await nodes.end.fire('click');ok('encerrar',nodes.round.textContent==='—');await nodes.undo.fire('click');ok('desfazer',nodes.round.textContent===2);await nodes['panel-mode'].fire('click');ok('modo painel',nodes['panel-mode']['aria-pressed']==='true');await nodes['expanded-mode'].fire('click');ok('modo expandido',nodes['expanded-mode']['aria-pressed']==='true');await nodes.reset.fire('click');ok('limpar',nodes.list.children.length===0);ok('sem erros de execução',!errors.length);return results;
};
const source=Object.fromEntries(names.map(n=>['src/'+n+'.js',readFileSync(new URL('../src/'+n+'.js',import.meta.url),'utf8')]));
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const expected=readFileSync(new URL('../app-alpha-2.4.js',import.meta.url),'utf8');
if(bundle(source,names)!==expected)throw Error('Bundle desatualizado');
const r=await uiTest(html,source,names,bundle);for(const n of r)console.log('OK',n);console.log(r.length+'/'+r.length+' interações simuladas aprovadas');
