// Gerado por build.mjs — não editar manualmente.
(()=>{"use strict";const modules=Object.create(null);try{
modules["legacy-engine"] = (()=>{
// Motor da versão 1.2 preservado para regressão.
const E=(function engine(){
 const roles=['Jogador','Aliado','Inimigo','Neutro'], attrs=['FOR','DES','CON','INT','SAB','CAR'];
 const fields={identity:180,speed:120,hitDice:80,skills:300,gear:500,senses:300,languages:300,cr:80,xp:80,pb:80,traits:4000,actions:6000,bonusActions:4000,reactions:4000};
 const fresh=()=>({version:2,title:'Novo combate',round:0,active:null,seq:0,units:[],log:[],manual:false,acted:[]});
 const int=(v,min,max)=>{if(typeof v!=='number'||!Number.isSafeInteger(v)||v<min||v>max)throw Error('Valor numérico inválido.');return v};
 const str=(v,max)=>{if(typeof v!=='string'||v.length>max)throw Error('Texto inválido.');return v.trim()};
 const optional=(v,min,max)=>v===''||v==null?'':int(v,min,max);
 const order=s=>s.manual?[...s.units]:[...s.units].sort((a,b)=>b.init-a.init||a.id-b.id);
 const note=(s,t)=>{s.log.unshift((s.round?'R'+s.round+' · ':'')+t);s.log=s.log.slice(0,300)};
 function unit(p,id){const name=str(p.name,100);if(!name)throw Error('Informe o nome.');if(!roles.includes(p.role))throw Error('Tipo inválido.');const max=int(p.max,1,999999);const u={id,name,role:p.role,init:int(p.init,-999,999),initiativeBonus:optional(p.initiativeBonus,-999,999),max,hp:p.hp===''?max:int(p.hp,0,max),temp:p.temp===''?0:int(p.temp,0,999999),defense:optional(p.defense,-999,999),conditions:str(p.conditions,300),notes:str(p.notes,1000),attributes:{}};for(const [k,n] of Object.entries(fields))u[k]=str(p[k]??'',n);for(const k of attrs){const a=p.attributes?.[k]??{};u.attributes[k]={score:optional(a.score,0,999),mod:optional(a.mod,-999,999),save:optional(a.save,-999,999)}}return u}
 function apply(old,a){const s=JSON.parse(JSON.stringify(old));let u=s.units.find(x=>x.id===a.id);
 switch(a.type){
 case 'title':s.title=str(a.title,120)||'Novo combate';break;
 case 'add':if(s.units.length>=200||s.seq>=Number.MAX_SAFE_INTEGER)throw Error('Limite de combatentes.');if(s.round)throw Error('Encerre o combate antes de alterar a composição.');u=unit(a.unit,++s.seq);s.units.push(u);note(s,u.name+' adicionado');break;
 case 'edit':if(!u)throw Error('Combatente inexistente.');{const n=unit(a.unit,u.id);if(s.round&&n.init!==u.init)throw Error('Altere a ordem arrastando o combatente.');s.units[s.units.indexOf(u)]=n;note(s,n.name+' atualizado');}break;
 case 'remove':if(!u||s.round)throw Error('Remoção disponível antes ou depois do combate.');s.units=s.units.filter(x=>x.id!==a.id);note(s,u.name+' removido');break;
 case 'move':{const o=order(s),from=o.findIndex(x=>x.id===a.id),to=int(a.to,0,o.length-1);if(from<0)throw Error('Combatente inexistente.');if(from===to)return s;const [m]=o.splice(from,1);o.splice(to,0,m);s.units=o;s.manual=true;note(s,m.name+' movido para a posição '+(to+1));break;}
 case 'sort':s.manual=false;note(s,'Ordem por iniciativa restaurada');break;
 case 'start':if(s.round||!s.units.length)throw Error('Adicione combatentes antes de iniciar.');s.round=1;s.acted=[];s.active=order(s)[0].id;note(s,'Início: '+order(s)[0].name);break;
 case 'next':{if(!s.round)throw Error('Combate não iniciado.');const o=order(s);s.acted.push(s.active);let n=o.find(x=>!s.acted.includes(x.id));if(!n){s.round++;s.acted=[];n=o[0]}s.active=n.id;note(s,'Turno de '+n.name);break;}
 case 'end':if(!s.round)throw Error('Combate não iniciado.');note(s,'Combate encerrado');s.round=0;s.active=null;s.acted=[];break;
 case 'damage':case 'heal':{if(!u)throw Error('Combatente inexistente.');const n=int(a.amount,1,999999);if(a.type==='damage'){const absorb=Math.min(n,u.temp);u.temp-=absorb;u.hp=Math.max(0,u.hp-(n-absorb));note(s,u.name+': dano '+n+' ('+absorb+' absorvido por PV temporários)');}else{u.hp=Math.min(u.max,u.hp+n);note(s,u.name+': cura '+n);}break;}
 case 'reset':return fresh();default:throw Error('Ação inválida.');}return s}
 function validate(input){if(!input||![1,2].includes(input.version)||!Array.isArray(input.units)||input.units.length>200||!Array.isArray(input.log)||input.log.length>300)throw Error('Dados inválidos.');const s={...input};str(s.title,120);int(s.round,0,Number.MAX_SAFE_INTEGER);int(s.seq,0,Number.MAX_SAFE_INTEGER);const ids=new Set();s.units=input.units.map(u=>{int(u.id,1,s.seq);if(ids.has(u.id))throw Error('ID duplicado.');ids.add(u.id);return unit(u,u.id)});if(s.round?!ids.has(s.active):s.active!==null)throw Error('Turno inválido.');s.log.forEach(x=>str(x,1000));if(input.version===1){const prev=[...input.units].sort((a,b)=>b.init-a.init||b.tie-a.tie||a.id-b.id);s.units=prev.map(p=>s.units.find(u=>u.id===p.id));s.manual=true;s.acted=s.round?prev.slice(0,prev.findIndex(u=>u.id===s.active)).map(u=>u.id):[];}if(typeof s.manual!=='boolean'||!Array.isArray(s.acted)||new Set(s.acted).size!==s.acted.length||s.acted.some(id=>!ids.has(id)||id===s.active)||(!s.round&&s.acted.length))throw Error('Histórico de turnos inválido.');s.version=2;return s}
 return {fresh,apply,order,validate,roles,attrs,fields};
})();

return {E};
})();
modules["initiative"] = (()=>{
const I=(function initiative(){
 const int=(x,min,max)=>{if(!Number.isSafeInteger(x)||x<min||x>max)throw Error('Valor de iniciativa inválido.');return x};
 const modes=['normal','adv','dis'];
 function mode(adv,dis){return adv===dis?'normal':adv?'adv':'dis'}
 function bonus(u){const d=u.attributes?.DES;return u.initiativeBonus!==''?int(u.initiativeBonus,-999,999):d?.mod!==''&&d?.mod!=null?int(d.mod,-999,999):d?.score!==''&&d?.score!=null?Math.floor((d.score-10)/2):null}
 function total(u,kind,m,rolls=[]){if(!modes.includes(m))throw Error('Modo inválido.');const b=bonus(u);if(kind==='fixed'){if(u.fixedInit===''&&b===null)throw Error('Informe iniciativa fixa ou bônus.');return int((u.fixedInit===''?10+b:u.fixedInit)+(m==='adv'?5:m==='dis'?-5:0),-999,999)}if(kind!=='roll'||b===null)throw Error('Informe bônus de iniciativa ou Destreza.');if(!Array.isArray(rolls)||rolls.length!==(m==='normal'?1:2))throw Error('Quantidade de dados inválida.');rolls.forEach(x=>int(x,1,20));return int((m==='adv'?Math.max(...rolls):m==='dis'?Math.min(...rolls):rolls[0])+b,-999,999)}
 function dice(m,rng=globalThis.crypto){if(!modes.includes(m))throw Error('Modo inválido.');const a=new Uint32Array(1);const one=()=>{do{rng.getRandomValues(a)}while(a[0]>=4294967280);return a[0]%20+1};return Array.from({length:m==='normal'?1:2},one)}
 return {mode,bonus,total,dice}
})();

return {I};
})();
modules["abilities"] = (()=>{
// D&D 2024: modificador de atributo e salvaguarda manual.
const A=(function abilities(){
 function mod(score){return Number.isInteger(score)&&score>=1&&score<=30?Math.floor((score-10)/2):''}
 function normalize(a={}){const score=a.score??'',m=mod(score),saved=a.save??'';if(saved!==''&&(!Number.isSafeInteger(saved)||saved<-999||saved>999))throw Error('Salvaguarda inválida.');if(a.saveManual!==undefined&&typeof a.saveManual!=='boolean')throw Error('Modo de salvaguarda inválido.');const manual=saved!==''&&(a.saveManual??(saved!==m));return {score,mod:m,save:manual?saved:m,saveManual:manual}}
 function assertScore(score){if(score!==''&&mod(score)==='')throw Error('O atributo deve ser um número inteiro de 1 a 30.')}
 return {mod,normalize,assertScore}
})();

return {A};
})();
modules["weapons"] = (()=>{
const { A } = modules["abilities"];
const W=(function weapons(){
 const kinds=['','melee','ranged'];
 const labels={melee:'Corpo a corpo',ranged:'À distância'};
 const signed=n=>n===''?'':(n>=0?'+':'')+n;
 function base(kind,attrs){const key=kind==='melee'?'FOR':kind==='ranged'?'DES':null;return key?A.mod(attrs?.[key]?.score):''}
 function adjustment(v){if(!Number.isSafeInteger(v)||Math.abs(v)>999)throw Error('Ajuste de ataque inválido.');return v}
 function total(kind,attrs,adj=0){const m=base(kind,attrs);adjustment(adj);return m===''?'':signed(m+adj)}
 function fromInput(kind,attrs,value){const m=base(kind,attrs);if(value.trim()==='')return 0;if(m===''||!(/^[+-]?\d+$/.test(value.trim())))throw Error('Informe um bônus de ataque inteiro e o atributo correspondente.');return adjustment(Number(value)-m)}
 function validate(input,attrs){if(input===undefined)return [];if(!Array.isArray(input)||input.length>30)throw Error('Limite de 30 armas.');return input.map(w=>{if(!w||typeof w!=='object')throw Error('Arma inválida.');const text=(v,n)=>{if(typeof v!=='string'||v.length>n)throw Error('Texto de arma inválido.');return v.trim()};const name=text(w.name,100),oldAttack=text(w.attack,40),damage=text(w.damage,180),range=text(w.range,80),kind=w.kind??'';if(!name)throw Error('Informe o nome da arma.');if(!kinds.includes(kind))throw Error('Tipo de ataque inválido.');const adj=adjustment(w.attackAdjustment??0);return {name,kind,attack:kind?total(kind,attrs,adj):oldAttack,attackAdjustment:adj,damage,range}})}
 return {validate,base,total,fromInput,labels}
})();

return {W};
})();
modules["sizes"] = (()=>{
const Z=(function sizes(){
 const options=['Minúsculo','Pequeno','Médio','Grande','Enorme','Imenso'];
 const map={'minusculo':'Minúsculo','minuscula':'Minúsculo','miudo':'Minúsculo','miuda':'Minúsculo','tiny':'Minúsculo','pequeno':'Pequeno','pequena':'Pequeno','small':'Pequeno','medio':'Médio','media':'Médio','medium':'Médio','grande':'Grande','large':'Grande','enorme':'Enorme','huge':'Enorme','imenso':'Imenso','imensa':'Imenso','colossal':'Imenso','gargantuan':'Imenso'};
 function fromLegacy(v){const first=String(v??'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().match(/^[a-z]+/)?.[0];return map[first]??''}
 function normalize(size,identity){if(size===undefined)return fromLegacy(identity);if(size!==''&&!options.includes(size))throw Error('Tamanho inválido.');return size}
 return {options,fromLegacy,normalize}
})();

return {Z};
})();
modules["engine"] = (()=>{
const { E: L } = modules["legacy-engine"];
const { I } = modules["initiative"];
const { A } = modules["abilities"];
const { W } = modules["weapons"];
const { Z } = modules["sizes"];
const E=(function engine(L,I,A,W,Z){
 const clone=x=>JSON.parse(JSON.stringify(x)),assert=(v,m)=>{if(!v)throw Error(m)};
 const int=(x,min,max)=>{assert(Number.isSafeInteger(x)&&x>=min&&x<=max,'Valor numérico inválido.');return x};
 const bool=x=>{assert(typeof x==='boolean','Indicador inválido.');return x};
 const defaults={fixedInit:'',defeated:false,hidden:false,after:null,entryRound:0};
 const fresh=()=>({...L.fresh(),version:3,paused:false});
 function normalize(u,id,legacy=false){const attrs={};for(const k of L.attrs)attrs[k]=A.normalize(u.attributes?.[k]);const raw=L.apply(L.fresh(),{type:'add',unit:{...u,attributes:attrs}}).units[0],m=legacy?defaults:u;return {...raw,size:Z.normalize(u.size,raw.identity),attributes:attrs,weaponAttacks:W.validate(u.weaponAttacks,attrs),id,fixedInit:m.fixedInit===''?'':int(m.fixedInit,-999,999),defeated:bool(m.defeated),hidden:bool(m.hidden),after:m.after===null?null:int(m.after,1,Number.MAX_SAFE_INTEGER),entryRound:int(m.entryRound,0,Number.MAX_SAFE_INTEGER)}}
 function order(s){const base=s.manual?[...s.units]:[...s.units].sort((a,b)=>b.init-a.init||a.id-b.id);return base.filter(u=>u.after===null).flatMap(u=>[u,...base.filter(v=>v.after===u.id)])}
 const note=(s,t)=>{s.log.unshift((s.round?'R'+s.round+' · ':'')+t);s.log=s.log.slice(0,300)};
 const eligible=(s,u)=>!u.defeated&&u.entryRound<=s.round;
 function validate(input){assert(input&&[1,2,3].includes(input.version),'Versão de combate inválida.');if(input.version!==3){const old=L.validate(input);return {...old,version:3,paused:false,units:old.units.map(u=>normalize(u,u.id,true))}}
 const s=clone(input);assert(typeof s.title==='string'&&s.title.length<=120,'Título inválido.');int(s.round,0,Number.MAX_SAFE_INTEGER);int(s.seq,0,Number.MAX_SAFE_INTEGER);bool(s.manual);bool(s.paused);assert(Array.isArray(s.units)&&s.units.length<=200&&Array.isArray(s.log)&&s.log.length<=300&&s.log.every(x=>typeof x==='string'&&x.length<=1000),'Dados inválidos.');const ids=new Set();s.units=s.units.map(u=>{int(u.id,1,s.seq);assert(!ids.has(u.id),'ID duplicado.');ids.add(u.id);return normalize(u,u.id)});for(const u of s.units){assert(u.entryRound<=s.round+1,'Rodada de entrada inválida.');if(u.after!==null){const owner=s.units.find(v=>v.id===u.after);assert(owner&&owner.id!==u.id&&owner.after===null&&u.init===owner.init,'Vínculo de invocação inválido.')}}assert(Array.isArray(s.acted)&&new Set(s.acted).size===s.acted.length&&s.acted.every(id=>ids.has(id)&&id!==s.active),'Histórico inválido.');if(!s.round)assert(s.active===null&&!s.acted.length&&!s.paused&&s.units.every(u=>u.entryRound===0),'Estado fora do combate inválido.');else{const a=s.units.find(u=>u.id===s.active);assert(s.active===null||a&&eligible(s,a),'Turno ativo inválido.');if(s.active===null&&!s.paused)assert(!s.units.some(u=>eligible(s,u)&&!s.acted.includes(u.id)),'Turno ausente com combatentes elegíveis.')}return s}
 function advance(s,finish=true){const prev=s.units.find(u=>u.id===s.active),owner=prev?.after??prev?.id;if(finish&&s.active!==null&&!s.acted.includes(s.active))s.acted.push(s.active);s.active=null;const o=order(s),available=u=>eligible(s,u)&&!s.acted.includes(u.id);let n=owner===undefined?null:o.find(u=>u.after===owner&&available(u));n=n||o.find(available);if(!n&&o.some(u=>!u.defeated)){assert(s.round<Number.MAX_SAFE_INTEGER,'Limite de rodadas.');s.round++;s.acted=[];n=o.find(u=>eligible(s,u))}if(n){s.active=n.id;note(s,'Turno de '+n.name)}else note(s,'Sem combatentes disponíveis.')}
 function sync(s){for(const u of s.units)if(u.after!==null)u.init=s.units.find(v=>v.id===u.after).init}
 function add(s,p,a){if(a.type!=='duplicate')for(const k of L.attrs)A.assertScore(p.attributes?.[k]?.score??'');assert(s.units.length<200&&s.seq<Number.MAX_SAFE_INTEGER,'Limite de combatentes.');const des=A.mod(p.attributes?.DES?.score);const initial={...defaults,...p};if(a.type!=='duplicate'){if(initial.init===undefined||initial.init==='')initial.init=des===''?0:des;if(initial.initiativeBonus===undefined||initial.initiativeBonus==='')initial.initiativeBonus=des;}const u=normalize(initial,++s.seq);assert(!s.round||['now','next'].includes(a.entry),'Escolha a entrada na rodada.');u.entryRound=s.round?(a.entry==='next'?s.round+1:s.round):0;u.defeated=false;if(u.after!==null){const owner=s.units.find(v=>v.id===u.after);assert(owner&&owner.after===null,'Invocador inválido.');u.init=owner.init;if(s.round&&a.entry==='now'){assert(!owner.defeated&&owner.entryRound<=s.round,'Invocador indisponível nesta rodada.');if(s.acted.includes(owner.id)&&s.active!==owner.id){const current=s.units.find(v=>v.id===s.active);if(current?.after!==owner.id)u.entryRound=s.round+1}}}s.units.push(u);note(s,u.name+' adicionado'+(s.round?' (entrada R'+u.entryRound+')':''));if(s.round&&s.active===null&&!s.paused)advance(s,false);return u}
 function apply(old,a){const s=validate(old),u=s.units.find(x=>x.id===a.id);const need=()=>assert(u,'Combatente inexistente.');
 switch(a.type){
 case 'title':assert(typeof a.title==='string'&&a.title.length<=120,'Título inválido.');s.title=a.title.trim()||'Novo combate';break;
 case 'add':add(s,a.unit,a);break;
 case 'duplicate':need();{const n=int(a.count,1,20);assert(s.units.length+n<=200,'Limite de combatentes.');for(let i=0;i<n;i++)add(s,{...u,name:(u.name.slice(0,85)+' #'+(s.seq+1)).slice(0,100),hp:u.max,temp:0,conditions:'',after:null},a);break}
 case 'edit':need();{if(a.unit.attributes)for(const k of L.attrs)A.assertScore(a.unit.attributes[k]?.score??'');const n=normalize({...u,...a.unit},u.id);assert(!s.round||n.init===u.init,'Altere a ordem arrastando o combatente.');n.entryRound=u.entryRound;n.defeated=u.defeated;n.hidden=u.hidden;n.after=u.after;s.units[s.units.indexOf(u)]=n;sync(s);note(s,n.name+' atualizado');break}
 case 'remove':need();{const active=s.active===u.id;s.units=s.units.filter(x=>x.id!==u.id);s.acted=s.acted.filter(id=>id!==u.id);for(const v of s.units)if(v.after===u.id){v.after=null;note(s,v.name+' desvinculado')}note(s,u.name+' removido');if(active){s.active=null;if(!s.paused)advance(s,false)}break}
 case 'move':need();assert(u.after===null,'Mova o invocador para deslocar a invocação.');{const o=order(s),from=o.findIndex(v=>v.id===u.id),to=int(a.to,0,o.length-1);if(from===to)break;const [m]=o.splice(from,1);o.splice(to,0,m);s.units=o;s.manual=true;note(s,m.name+' movido');break}
 case 'sort':s.manual=false;note(s,'Ordem por iniciativa restaurada');break;
 case 'initiative':{assert(!s.round,'Iniciativa só pode ser recalculada antes do combate.');assert(Array.isArray(a.ids)&&a.ids.length&&new Set(a.ids).size===a.ids.length,'Seleção inválida.');const group=a.ids.map(id=>s.units.find(x=>x.id===id));assert(group.every(x=>x&&x.after===null),'Selecione combatentes independentes.');assert(group.length===1||a.identical===true,'Confirme criaturas idênticas.');const n=I.total(group[0],a.kind,a.mode,a.rolls);for(const v of group){assert(I.total(v,a.kind,a.mode,a.rolls)===n,'As criaturas precisam ter o mesmo resultado de iniciativa.');v.init=n}sync(s);s.manual=false;note(s,group.map(v=>v.name).join(', ').slice(0,650)+': iniciativa '+n+' · '+a.kind+' · '+a.mode+(a.kind==='roll'?' · dados '+a.rolls.join(', '):''));break}
 case 'start':assert(!s.round&&s.units.some(u=>!u.defeated),'Adicione um combatente disponível.');s.round=1;s.acted=[];s.paused=false;s.active=order(s).find(u=>eligible(s,u)).id;note(s,'Início: '+s.units.find(u=>u.id===s.active).name);break;
 case 'next':assert(s.round&&!s.paused&&s.active!==null,'Sem turno ativo ou combate pausado.');advance(s);break;
 case 'pause':assert(s.round&&!s.paused,'Combate não está em andamento.');s.paused=true;note(s,'Combate pausado');break;
 case 'resume':assert(s.round&&s.paused,'Combate não está pausado.');s.paused=false;note(s,'Combate retomado');if(s.active===null&&s.units.some(v=>!v.defeated))advance(s,false);break;
 case 'end':assert(s.round,'Combate não iniciado.');note(s,'Combate encerrado');s.round=0;s.active=null;s.acted=[];s.paused=false;s.units.forEach(v=>v.entryRound=0);break;
 case 'defeat':need();assert(!u.defeated,'Já derrotado.');u.defeated=true;note(s,u.name+' retirado da rotação');if(s.active===u.id){if(s.paused){s.acted.push(u.id);s.active=null}else advance(s)}break;
 case 'restore':need();assert(u.defeated,'Não está derrotado.');u.defeated=false;note(s,u.name+' retornou à rotação');if(s.round&&s.active===null&&!s.paused)advance(s,false);break;
 case 'visibility':need();u.hidden=bool(a.hidden);note(s,u.name+(u.hidden?' ocultado':' revelado'));break;
 case 'unlink':need();assert(u.after!==null,'Sem vínculo.');u.after=null;note(s,u.name+' desvinculado');break;
 case 'damage':case 'heal':need();{const n=int(a.amount,1,999999);if(a.type==='damage'){const absorb=Math.min(n,u.temp);u.temp-=absorb;u.hp=Math.max(0,u.hp-(n-absorb));note(s,u.name+': dano '+n+' ('+absorb+' absorvido por PV temporários)')}else{u.hp=Math.min(u.max,u.hp+n);note(s,u.name+': cura '+n)}break}
 case 'reset':return fresh();default:throw Error('Ação inválida.')}
 return validate(s)}
 return {fresh,validate,apply,order,eligible,roles:L.roles,attrs:L.attrs,fields:L.fields}
})(L,I,A,W,Z);

return {E};
})();
modules["schema"] = (()=>{
const { E } = modules["engine"];
const S=(function schema(E){
 const PROFILE='dnd2024-manual',check=(v,t)=>{if(!v)throw Error(t)};
 function fresh(legacy=null){return {schemaVersion:2,ruleset:PROFILE,revision:0,combat:legacy?E.validate(legacy):E.fresh(),history:[],kinds:[],view:'expanded'}}
 function migrate(raw){if(raw===null)return fresh();let p;try{p=JSON.parse(raw)}catch{throw Error('Dados antigos ilegíveis. Original preservado.')}check(p&&[1,2].includes(p.version),'Versão antiga incompatível.');return fresh(p)}
 function validate(d){check(d&&[1,2].includes(d.schemaVersion)&&d.ruleset===PROFILE,'Schema ou perfil incompatível.');check(Number.isSafeInteger(d.revision)&&d.revision>=0,'Revisão inválida.');check(['panel','expanded'].includes(d.view),'Layout inválido.');check(Array.isArray(d.history)&&d.history.length<=50,'Histórico inválido.');const legacy=d.schemaVersion===1,kinds=legacy?d.history.map(()=> 'legacy'):d.kinds;check(Array.isArray(kinds)&&kinds.length===d.history.length&&kinds.every(k=>typeof k==='string'&&k.length<=30),'Histórico de ações inválido.');const state=s=>{check(s?.version===(legacy?2:3),'Versão de estado incompatível.');return E.validate(s)};return {schemaVersion:2,ruleset:PROFILE,revision:d.revision,combat:state(d.combat),history:d.history.map(state),kinds:[...kinds],view:d.view}}
 function upgrade(d){const n=validate(d);if(d.schemaVersion===1){check(n.revision<Number.MAX_SAFE_INTEGER,'Limite de revisões.');n.revision++}return n}
 function previousIndex(d){if(!d.combat.round)return -1;for(let i=d.kinds.length-1;i>=0;i--){const k=d.kinds[i];if(['start','end','reset','legacy'].includes(k))return -1;if(k==='next'||k==='turn')return i}return -1}
 function change(d,a){d=validate(d);check(d.revision<Number.MAX_SAFE_INTEGER,'Limite de revisões.');if(a.type==='view'){check(['panel','expanded'].includes(a.view),'Modo inválido.');d.view=a.view}else if(a.type==='undo'){check(d.history.length,'Nada para desfazer.');d.combat=d.history.pop();d.kinds.pop()}else if(a.type==='previous'){const i=previousIndex(d);check(i>=0,'Não há turno anterior registrado.');d.combat=d.history[i];d.history=d.history.slice(0,i);d.kinds=d.kinds.slice(0,i)}else{const n=E.apply(d.combat,a);d.history.push(d.combat);d.kinds.push(!['start','end','reset','next'].includes(a.type)&&d.combat.round&&n.round&&(d.combat.active!==n.active||d.combat.round!==n.round)?'turn':a.type);if(d.history.length>50){d.history.shift();d.kinds.shift()}d.combat=n}d.revision++;return validate(d)}
 return {fresh,migrate,validate,upgrade,change,previousIndex}
})(E);

return {S};
})();
modules["storage"] = (()=>{
const { S } = modules["schema"];
const P=(function persistence(S){
 const DB='rpg-organizador-combate-v2',KEY='rpg-organizador-combate:v1',STORE='workspace',ID='current',BACKUP='legacy-source',ALPHA1='alpha1-backup';
 function open(factory=globalThis.indexedDB,name=DB){return new Promise((resolve,reject)=>{if(!factory)return reject(Error('IndexedDB indisponível.'));const r=factory.open(name,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE)};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Banco bloqueado por outra aba.'));r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>db.close();resolve(db)}})}
 function tx(db,work){return new Promise((resolve,reject)=>{const t=db.transaction(STORE,'readwrite'),o=t.objectStore(STORE);let result,reason;t.oncomplete=()=>resolve(result);t.onabort=()=>reject(reason||t.error||Error('Transação cancelada.'));t.onerror=()=>{reason=reason||t.error};const fail=e=>{reason=e;try{t.abort()}catch{reject(e)}};try{work(o,v=>result=v,fail)}catch(e){fail(e)}})}
 function load(db,read=()=>localStorage.getItem(KEY),initial=()=>S.migrate(null)){return tx(db,(o,done,fail)=>{const r=o.get(ID);r.onsuccess=()=>{try{if(r.result!==undefined){const old=r.result,next=S.upgrade(old);if(old.schemaVersion===1){o.add(old,ALPHA1);o.put(next,ID)}done(next);return}const raw=read(),d=raw===null?S.validate(initial()):S.migrate(raw);if(raw!==null)o.add({schemaVersion:1,sourceKey:KEY,raw},BACKUP);o.add(d,ID);done(d)}catch(e){fail(e)}}})}
 function commit(db,revision,a){return tx(db,(o,done,fail)=>{const r=o.get(ID);r.onsuccess=()=>{try{if(r.result?.schemaVersion!==2)throw Error('Recarregue para migrar o banco.');const d=S.validate(r.result);if(d.revision!==revision){const e=Error('Outra aba alterou o combate. Recarregue os dados.');e.code='CONFLICT';throw e}const next=S.change(d,a);o.put(next,ID);done(next)}catch(e){fail(e)}}})}
 return {open,load,commit,DB,KEY,STORE,ID,BACKUP,ALPHA1}
})(S);

return {P};
})();
modules["dom"] = (()=>{
const $=id=>document.getElementById(id);
function el(tag,t='',cls=''){const n=document.createElement(tag);n.textContent=t;n.className=cls;return n}
function button(t,fn,cls=''){const b=el('button',t,cls);b.type='button';b.onclick=fn;return b}

return {$,el,button};
})();
modules["drag"] = (()=>{
const { $ } = modules["dom"];
function bindDrag(handle,row,id,ctx){let drag=null,raf=0;const clear=()=>{for(const n of $('list').children)n.classList.remove('drop-before','drop-after')};function target(y){clear();const o=ctx.order(),rows=[...$('list').children];if(!rows.length)return;let idx=rows.findIndex(n=>y<n.getBoundingClientRect().bottom);if(idx<0)idx=rows.length-1;const n=rows[idx],r=n.getBoundingClientRect(),after=y>(r.top+r.bottom)/2;const from=o.findIndex(u=>u.id===id);let to=idx+(after?1:0);if(to>from)to--;drag.to=Math.max(0,Math.min(o.length-1,to));if(n!==row)n.classList.add(after?'drop-after':'drop-before')}
 function tick(){if(!drag||!drag.moved)return;const y=drag.y;const p=$('list').parentElement,r=p.getBoundingClientRect();if(p.scrollHeight>p.clientHeight+1){if(y<r.top+45)p.scrollBy(0,-12);else if(y>r.bottom-45)p.scrollBy(0,12)}else{if(y<65)window.scrollBy(0,-12);else if(y>window.innerHeight-65)window.scrollBy(0,12);}target(y);raf=requestAnimationFrame(tick)}
 function stop(e,commit){if(!drag||e.pointerId!==drag.pointer)return;const d=drag;drag=null;cancelAnimationFrame(raf);clear();row.classList.remove('dragging');if(handle.hasPointerCapture(e.pointerId))handle.releasePointerCapture(e.pointerId);if(commit&&d.moved&&d.to!==undefined&&ctx.order().findIndex(u=>u.id===id)!==d.to)ctx.move(id,d.to)}
 handle.addEventListener('pointerdown',e=>{if(drag||!e.isPrimary||e.button!==0||ctx.busy())return;drag={pointer:e.pointerId,y:e.clientY,start:e.clientY,moved:false};handle.setPointerCapture(e.pointerId)});
 handle.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pointer)return;drag.y=e.clientY;if(!drag.moved&&Math.abs(drag.y-drag.start)>5){drag.moved=true;row.classList.add('dragging');tick()}});
 handle.addEventListener('pointerup',e=>{if(drag&&drag.pointer===e.pointerId&&drag.moved)target(e.clientY);stop(e,true)});handle.addEventListener('pointercancel',e=>stop(e,false));handle.addEventListener('lostpointercapture',e=>stop(e,false));
 handle.addEventListener('keydown',async e=>{if(!['ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const o=ctx.order(),i=o.findIndex(u=>u.id===id),to=i+(e.key==='ArrowUp'?-1:1);if(to>=0&&to<o.length&&await ctx.move(id,to))$('list').querySelector('[data-id="'+id+'"] .drag-handle')?.focus()});}

return {bindDrag};
})();
modules["sheet"] = (()=>{
const { E } = modules["engine"];
const { el } = modules["dom"];
function statblock(u){const d=el('section','','statblock');d.setAttribute('aria-label','Ficha de combate de '+u.name);d.append(el('h4','Ficha de combate','sheet-title'));const t=el('table','','attributes'),head=el('tr','');for(const k of ['Atributo','Valor','MOD','Salv.'])head.append(el('th',k));t.append(head);for(const k of E.attrs){const tr=el('tr','');tr.append(el('th',k));for(const a of ['score','mod','save']){const v=u.attributes[k][a];tr.append(el('td',v===''?'—':a!=='score'&&v>=0?'+'+v:String(v)))}t.append(tr)}d.append(t);if(u.size)d.append(el('p','Tamanho: '+u.size));if(u.speed)d.append(el('p','Deslocamento: '+u.speed));return d}

function summaryBlock(u){const d=el('div','','combat-summary');for(const [name,value] of [['CA',u.defense],['Iniciativa',u.init],['Bônus',u.initiativeBonus===''?'—':(u.initiativeBonus>=0?'+':'')+u.initiativeBonus],['PV',u.hp+'/'+u.max],['PV temporários',u.temp]]){const b=el('div','','combat-stat');b.append(el('small',name),el('strong',value===''?'—':String(value)));d.append(b)}return d}
function weaponBlock(u){const d=el('section','','statblock weapon-block');d.append(el('h4','Ataques de armas','sheet-title'));for(const w of u.weaponAttacks??[]){const item=el('div','','weapon-item');item.append(el('strong',w.name));const parts=[w.kind==='melee'?'Corpo a corpo':w.kind==='ranged'?'À distância':'',w.attack?'Ataque: '+w.attack:'',w.damage?'Dano: '+w.damage:'',w.range?'Alcance: '+w.range:''].filter(Boolean);if(parts.length)item.append(el('p',parts.join(' · ')));d.append(item)}return d}

return {statblock,summaryBlock,weaponBlock};
})();
modules["view"] = (()=>{
const { S } = modules["schema"];
const { A } = modules["abilities"];
const { W } = modules["weapons"];
const { E } = modules["engine"];
const { $,el,button } = modules["dom"];
const { statblock,weaponBlock,summaryBlock } = modules["sheet"];
const { bindDrag } = modules["drag"];
function createView(ctx){let selected=null,editing=null,invoker=null,openId=null,lastMode=null;const manualSaves=new Set();let autoInit=true,autoBonus=true;
function render(){const d=ctx.doc();if(!d)return;const s=d.combat,o=E.order(s);const active=o.find(u=>u.id===s.active);if(lastMode!==d.view){openId=null;lastMode=d.view}if(!o.some(u=>u.id===openId))openId=null;if(!o.some(u=>u.id===selected))selected=active?.id??o[0]?.id??null;
$('title').value=s.title;$('round').textContent=s.round||'—';$('active').textContent=(active?.name||(s.round?'Sem turno ativo':'Não iniciado'))+(s.paused?' · Pausado':'');$('count').textContent=o.length;$('start').disabled=!!s.round||!o.some(u=>!u.defeated);$('next').disabled=!s.round||s.paused||s.active===null;$('previous').disabled=S.previousIndex(d)<0;$('pause').disabled=!s.round;$('pause').textContent=s.paused?'Retomar':'Pausar';$('end').disabled=!s.round;$('undo').disabled=!d.history.length;$('add').disabled=o.length>=200;$('sort').disabled=!s.manual;$('panel-mode').setAttribute('aria-pressed',String(d.view==='panel'));$('expanded-mode').setAttribute('aria-pressed',String(d.view==='expanded'));$('list').replaceChildren();$('sheets').replaceChildren();
for(const u of o){const row=el('article','','unit'+(u.defeated?' defeated':'')+(u.id===s.active?' current':s.acted.includes(u.id)?' acted':'')+((d.view==='panel'?u.id===openId:u.id===selected)?' selected':''));row.dataset.id=u.id;const top=el('div','','unit-top'),initiative=el('div','','initiative');initiative.append(el('strong',String(u.init)));const name=button('',()=>toggleSheet(u.id),'unit-select');name.append(el('strong',u.name),el('small',u.role+(u.defeated?' · Derrotado':'')+(u.hidden?' · Oculto':'')+(u.after!==null?' · Após '+(o.find(x=>x.id===u.after)?.name||''):'')+(u.entryRound>s.round?' · Entra R'+u.entryRound:'')+(u.id===s.active?' · Turno atual':s.acted.includes(u.id)?' · Já agiu':'')),el('small','PV '+u.hp+'/'+u.max+(u.defense!==''?' · CA '+u.defense:'')));if(d.view==='panel')name.setAttribute('aria-expanded',String(u.id===openId));else name.setAttribute('aria-pressed',String(u.id===selected));const handle=button('⠿',()=>{},'drag-handle');handle.title='Arraste para reordenar';handle.setAttribute('aria-label','Mover '+u.name+'; use as setas para cima e para baixo');bindDrag(handle,row,u.id,{order:()=>E.order(ctx.doc().combat),busy:ctx.busy,move:(id,to)=>ctx.dispatch({type:'move',id,to})});handle.disabled=u.after!==null;top.append(handle,initiative,name);row.append(top);const meter=document.createElement('progress');meter.max=u.max;meter.value=u.hp;meter.setAttribute('aria-label','Pontos de vida de '+u.name);row.append(meter);$('list').append(row)}
if(d.view==='panel')$('sheets').append(combatTable(s,o));
for(const u of o.filter(x=>d.view==='expanded'||x.id===openId)){const card=el('article','','sheet-card'+(u.id===s.active?' current':''));card.id='sheet-'+u.id;if(d.view==='panel')card.append(button('Fechar ficha',()=>toggleSheet(u.id),'close-sheet'));card.append(el('h3',u.name),el('p',u.role+(u.id===s.active?' · TURNO ATUAL':''),'muted'),summaryBlock(u));const controls=el('div','','controls'),amount=document.createElement('input');amount.type='number';amount.min='1';amount.max='999999';amount.step='1';amount.value='1';amount.setAttribute('aria-label','Quantidade de dano ou cura de '+u.name);const del=button('Remover',()=>{if(confirm('Remover '+u.name+'?'))ctx.dispatch({type:'remove',id:u.id})});controls.append(amount,button('Dano',()=>ctx.dispatch({type:'damage',id:u.id,amount:amount.valueAsNumber}),'damage'),button('Cura',()=>ctx.dispatch({type:'heal',id:u.id,amount:amount.valueAsNumber}),'heal'),button('Editar',()=>openForm(u)),button('Duplicar',()=>duplicate(u)),button(u.defeated?'Retornar':'Derrotar',()=>ctx.dispatch({type:u.defeated?'restore':'defeat',id:u.id})),button(u.hidden?'Revelar':'Ocultar',()=>ctx.dispatch({type:'visibility',id:u.id,hidden:!u.hidden})),del);if(u.after===null&&!u.defeated)controls.append(button('Invocar',()=>openForm(null,u.id)));if(u.after!==null)controls.append(button('Desvincular invocação',()=>ctx.dispatch({type:'unlink',id:u.id})));card.append(controls);if(u.defeated||u.hidden||u.entryRound>s.round)card.append(el('p',[u.defeated?'Derrotado':null,u.hidden?'Oculto':null,u.entryRound>s.round?'Entrada R'+u.entryRound:null].filter(Boolean).join(' · '),'muted'));const details=el('div','','sheet-columns');details.append(statblock(u));if(u.role==='Inimigo')details.append(weaponBlock(u));else details.classList.add('single');card.append(details);$('sheets').append(card)}
$('log').replaceChildren(...s.log.map(x=>el('li',x)));if(!s.log.length)$('log').append(el('li','Nenhum evento registrado.'))}

 function toggleSheet(id){const d=ctx.doc();if(!d||ctx.busy())return;selected=id;if(d.view==='panel')openId=openId===id?null:id;render();if(d.view==='expanded'||openId===id)$('sheet-'+id)?.scrollIntoView({block:'nearest'});else $('panel-table')?.scrollIntoView({block:'nearest'})}
 function combatTable(s,ordered){
 const wrap=el('div','','combat-table-scroll');wrap.id='panel-table';const table=el('table','','combat-table visual-table tactical-table high-contrast-table');table.setAttribute('aria-label','Resumo dos combatentes');const thead=el('thead'),head=el('tr');for(const [title,cls] of [['Combatente','identity'],['Iniciativa','initiative'],['PVs totais','max'],['PVs atuais','health'],['Ataques','weapons']]){const th=el('th',title,'column-heading heading-'+cls);th.setAttribute('scope','col');head.append(th)}thead.append(head);const body=el('tbody');table.append(thead,body);
 for(const u of ordered){
 const row=el('tr','','combat-table-row'+(u.id===s.active?' current':'')+(u.defeated?' defeated':''));row.dataset.id=String(u.id);
 const name=el('th','','combat-table-name');name.dataset.role=u.role;name.setAttribute('scope','row');const show=button(u.name,()=>toggleSheet(u.id),'table-name');show.dataset.initial=u.name.trim().charAt(0).toLocaleUpperCase('pt-BR');show.setAttribute('aria-expanded',String(openId===u.id));show.title=openId===u.id?'Recolher ficha':'Abrir ficha completa';name.append(show);
 const role=el('small',u.role,'table-role');role.dataset.role=u.role;name.append(role);const states=el('div','','table-states');for(const [condition,label,cls] of [[u.id===s.active,'Turno atual','active'],[u.defeated,'Derrotado','defeated'],[u.hidden,'Oculto','hidden-unit'],[u.entryRound>s.round,'Entrada R'+u.entryRound,'pending'],[s.acted.includes(u.id)&&!u.defeated,'Já agiu','acted']])if(condition)states.append(el('span',label,'table-state '+cls));name.append(states);
 const init=el('td','','table-init');init.append(el('strong',String(u.init),'init-number'));
 const max=el('td','','table-max');max.append(el('strong',String(u.max),'max-number'));
 const ratio=u.hp/u.max,level=u.hp===0?'empty':ratio<=.25?'critical':ratio<=.5?'wounded':'healthy';const hp=el('td','','table-hp '+level);hp.append(el('strong',String(u.hp),'hp-number'));const meter=el('progress','','table-life');meter.max=u.max;meter.value=u.hp;meter.setAttribute('aria-label','PV de '+u.name+': '+u.hp+' de '+u.max);hp.append(meter);hp.append(el('small',Math.round(ratio*100)+'%','hp-percent'));hp.setAttribute('aria-label','PV atuais: '+u.hp+' de '+u.max+' ('+Math.round(ratio*100)+'%)');if(u.temp)hp.append(el('small','+'+u.temp+' temp.','table-temp'));
 const attacks=el('td','','table-attacks');const weapons=u.role==='Inimigo'?(u.weaponAttacks??[]):[];if(!weapons.length)attacks.append(el('span','—','muted'));
 for(const w of weapons){const item=el('div','','table-weapon visual-weapon');item.dataset.kind=w.kind||'unspecified';const title=el('div','','weapon-heading');title.append(el('strong',w.name));title.append(el('small',w.kind==='melee'?'Corpo a corpo':w.kind==='ranged'?'À distância':'Tipo não definido','weapon-kind'));item.append(title);const values=el('div','','weapon-values');for(const [label,value,cls] of [['Ataque',w.attack,'attack'],['Dano',w.damage,'damage'],['Alcance',w.range,'range']]){const metric=el('div','','weapon-metric '+cls);metric.append(el('small',label),el('strong',value||'—'));values.append(metric)}item.append(values);attacks.append(item)}
 row.append(name,init,max,hp,attacks);body.append(row)}
 if(!ordered.length){const empty=el('div','','panel-empty');empty.append(el('strong','Sua mesa está pronta.'),el('p','Adicione combatentes para acompanhar a iniciativa, a vida e os ataques.'));wrap.append(table,empty)}else wrap.append(table);return wrap}
 function refreshInitiative(){const score=$('attr-DES-score'),m=A.mod(score.value===''?'':score.valueAsNumber);if(autoInit&&!$('init').readOnly)$('init').value=String(m===''?0:m);if(autoBonus)$('initiativeBonus').value=m===''?'':String(m)}
 for(const [id,setAuto] of [['init',v=>autoInit=v],['initiativeBonus',v=>autoBonus=v]]){$(id).addEventListener('input',()=>setAuto($(id).value===''));$(id).addEventListener('change',()=>{if($(id).value===''){setAuto(true);refreshInitiative()}})}
 function refreshAbility(k){const score=$('attr-'+k+'-score'),m=$('attr-'+k+'-mod'),save=$('attr-'+k+'-save');const val=A.mod(score.value===''?'':score.valueAsNumber);m.value=val===''?'':val>=0?'+'+val:String(val);if(!manualSaves.has(k))save.value=val;if(k==='DES')refreshInitiative();if(k==='FOR'||k==='DES')refreshWeapons()}
 for(const k of E.attrs){$('attr-'+k+'-score').addEventListener('input',()=>refreshAbility(k));$('attr-'+k+'-score').addEventListener('change',()=>refreshAbility(k));$('attr-'+k+'-save').addEventListener('input',()=>{const f=$('attr-'+k+'-save');if(f.value===''){manualSaves.delete(k)}else manualSaves.add(k)});$('attr-'+k+'-save').addEventListener('change',()=>{if(!manualSaves.has(k))refreshAbility(k)})}

 function weaponAttrs(){return Object.fromEntries(['FOR','DES'].map(k=>[k,{score:$('attr-'+k+'-score').valueAsNumber}]))}
 function weaponFields(row){return Object.fromEntries([...row.querySelectorAll('[data-weapon]')].map(f=>[f.dataset.weapon,f]))}
 function refreshWeapon(row){const f=weaponFields(row);if(!f.kind.value){f.attack.readOnly=false;return}const attrs=weaponAttrs();f.attack.readOnly=W.base(f.kind.value,attrs)==='';f.attack.value=W.total(f.kind.value,attrs,Number(row.dataset.adjustment??0));f.attack.placeholder=f.attack.readOnly?'Preencha FOR ou DES':''}
 function refreshWeapons(){for(const row of $('weapon-rows').children)refreshWeapon(row)}
 function weaponRow(w={name:'',kind:'melee',attack:'',damage:'',range:'',attackAdjustment:0}){const row=el('div','','weapon-row');row.dataset.adjustment=String(w.attackAdjustment??0);
 for(const [key,label,max] of [['name','Arma',100],['kind','Tipo de ataque',0],['attack','Bônus de ataque',40],['damage','Dano (dados e tipo)',180],['range','Alcance',80]]){const l=el('label',label),f=document.createElement(key==='kind'?'select':'input');f.dataset.weapon=key;if(key==='kind'){for(const [value,caption] of [['','Não definido'],['melee','Corpo a corpo'],['ranged','À distância']]){const opt=el('option',caption);opt.value=value;f.append(opt)}}else f.maxLength=max;f.value=w[key]??'';if(key==='name')f.required=true;if(key==='attack')f.title='Automático conforme FOR ou DES. Edite para incluir proficiência ou outros ajustes; apague para restaurar o valor base.';l.append(f);row.append(l)}
 const f=weaponFields(row);f.kind.addEventListener('change',()=>{row.dataset.adjustment='0';refreshWeapon(row)});f.attack.addEventListener('change',()=>{if(!f.kind.value)return;try{row.dataset.adjustment=String(W.fromInput(f.kind.value,weaponAttrs(),f.attack.value));$('form-error').textContent='';refreshWeapon(row)}catch(e){$('form-error').textContent=e.message}});row.append(button('Remover arma',()=>row.remove(),'weapon-remove'));$('weapon-rows').append(row);refreshWeapon(row)}

 function weaponVisibility(){const show=$('role').value==='Inimigo';$('weapon-editor').hidden=!show;for(const row of $('weapon-rows').children)for(const f of Object.values(weaponFields(row)))f.disabled=!show}
 $('role').addEventListener('change',weaponVisibility);$('weapon-add').onclick=()=>{if($('weapon-rows').children.length<30)weaponRow()};
 function openForm(u,owner=null){if(ctx.busy())return;editing=u?.id??null;invoker=owner;manualSaves.clear();$('weapon-rows').replaceChildren();$('editor-title').textContent=u?'Editar combatente':'Novo combatente';$('form').reset();const s=ctx.doc().combat;const defaults={name:'',role:owner===null?'Inimigo':'Aliado',init:owner===null?0:s.units.find(x=>x.id===owner)?.init??0,max:'',hp:'',temp:'',defense:'',initiativeBonus:'',size:'',speed:''};for(const k of Object.keys(defaults))$(k).value=u?.[k]??defaults[k];$('init').readOnly=owner!==null||!!u&&(!!s.round||u.after!==null);autoInit=!u&&owner===null;autoBonus=!u||u.initiativeBonus==='';for(const k of E.attrs){const a=A.normalize(u?.attributes?.[k]);if(a.saveManual)manualSaves.add(k);$('attr-'+k+'-score').value=a.score;$('attr-'+k+'-save').value=a.save;refreshAbility(k)}if(!$('editor').open)$('editor').showModal();$('name').focus();$('weapon-rows').replaceChildren();for(const w of u?.weaponAttacks??[])weaponRow(w);weaponVisibility()}
 $('form').onsubmit=async e=>{e.preventDefault();if(ctx.busy())return;$('form-error').textContent='';try{const u={};for(const k of ['name','role','size','speed'])u[k]=$(k).value;u.init=$('init').value===''?(A.mod($('attr-DES-score').valueAsNumber)||0):$('init').valueAsNumber;u.max=$('max').valueAsNumber;for(const k of ['hp','temp','initiativeBonus','defense'])u[k]=$(k).value===''?'':$(k).valueAsNumber;u.attributes={};for(const k of E.attrs){const score=$('attr-'+k+'-score'),save=$('attr-'+k+'-save');u.attributes[k]=A.normalize({score:score.value===''?'':score.valueAsNumber,save:save.value===''?'':save.valueAsNumber,saveManual:manualSaves.has(k)})}if(u.initiativeBonus==='')u.initiativeBonus=u.attributes.DES.mod;if(u.role==='Inimigo')u.weaponAttacks=[...$('weapon-rows').children].map(row=>{const w=Object.fromEntries(Object.entries(weaponFields(row)).map(([k,f])=>[k,f.value]));w.attackAdjustment=w.kind?(W.base(w.kind,u.attributes)===''?Number(row.dataset.adjustment??0):W.fromInput(w.kind,u.attributes,w.attack)):0;return w});let entry='now';if(editing===null){u.conditions='';u.notes='';u.after=invoker;if(ctx.doc().combat.round&&!confirm('Adicionar nesta rodada? Cancelar: próxima rodada.'))entry='next'}if(await ctx.dispatch({type:editing===null?'add':'edit',id:editing,unit:u,entry}))$('editor').close();else $('form-error').textContent=$('status').textContent;}catch(err){$('form-error').textContent=err?.message||'Não foi possível salvar o combatente.';}};

function duplicate(u){const n=prompt('Quantidade de cópias (1–20). PV máximos, sem condições ou PV temporários.','1');if(n===null)return;const count=Number(n);const entry=ctx.doc().combat.round&&!confirm('As cópias entram nesta rodada? Cancelar: próxima rodada.')?'next':'now';ctx.dispatch({type:'duplicate',id:u.id,count,entry})}
$('previous').onclick=()=>{if(confirm('Voltar ao turno anterior desfaz todas as alterações desde a última transição de turno. Continuar?'))ctx.dispatch({type:'previous'})};$('pause').onclick=()=>ctx.dispatch({type:ctx.doc().combat.paused?'resume':'pause'});
$('editor').addEventListener('close',()=>$('form-error').textContent='');$('editor').addEventListener('cancel',e=>{if(ctx.pending())e.preventDefault()});$('cancel').onclick=()=>{if(!ctx.pending())$('editor').close()};$('add').onclick=()=>openForm(null);$('title').onchange=()=>{if($('title').value!==ctx.doc()?.combat.title)ctx.dispatch({type:'title',title:$('title').value})};$('start').onclick=()=>ctx.dispatch({type:'start'});$('next').onclick=()=>ctx.dispatch({type:'next'});$('end').onclick=()=>{if(confirm('Encerrar combate?'))ctx.dispatch({type:'end'})};$('undo').onclick=()=>ctx.dispatch({type:'undo'});$('reset').onclick=()=>{if(confirm('Limpar o combate atual?'))ctx.dispatch({type:'reset'})};$('sort').onclick=()=>ctx.dispatch({type:'sort'});$('panel-mode').onclick=()=>ctx.dispatch({type:'view',view:'panel'});$('expanded-mode').onclick=()=>ctx.dispatch({type:'view',view:'expanded'});return {render,followActive(){selected=ctx.doc()?.combat.active??selected}}}

return {createView};
})();
modules["encounter"] = (()=>{
const { S } = modules["schema"];
const Q=(function encounter(){
 const ID='patrulha-presa-de-ferro',TITLE='A Patrulha da Presa de Ferro';
 const attr=(scores,saves)=>Object.fromEntries(['FOR','DES','CON','INT','SAB','CAR'].map((k,i)=>[k,{score:scores[i],save:saves[i]}]));
 const weapon=(name,kind,attack,damage,range)=>({name,kind,attack:'',attackAdjustment:attack,damage,range});
 function seed(){
 const common={role:'Inimigo',size:'Médio',speed:'9 m (30 pés)',hp:'',temp:'',conditions:'',notes:'',languages:'Comum, Orc'};
 const guard={...common,max:32,defense:12,attributes:attr([15,12,14,10,10,11],[2,1,2,0,0,0]),cr:'1/2',xp:'100',pb:'+2',traits:'Tática de matilha: vantagem no ataque quando um aliado não incapacitado estiver a até 1,5 m do alvo.',weaponAttacks:[weapon('Maça','melee',2,'1d6+2 contundente','1,5 m (5 pés)'),weapon('Besta pesada','ranged',2,'1d10+1 perfurante','30/120 m (100/400 pés)')]};
 const units=[
 {...common,name:'Capitão orc',max:82,defense:16,attributes:attr([17,14,16,11,10,11],[5,2,5,0,0,2]),cr:'4',xp:'1100',pb:'+2',traits:guard.traits,actions:'Dois ataques por ação, com martelo ou besta em qualquer combinação. O martelo pode empurrar um alvo Grande ou menor por até 3 m.',weaponAttacks:[weapon('Martelo de guerra','melee',2,'2d8+3 contundente','1,5 m (5 pés)'),weapon('Besta pesada','ranged',2,'2d10+2 perfurante','30/120 m (100/400 pés)')]},
 {...common,name:'Berserker orc',max:67,defense:13,attributes:attr([16,12,17,9,11,9],[3,1,3,-1,0,-1]),cr:'2',xp:'450',pb:'+2',traits:'Com metade dos PV máximos ou menos, tem vantagem em ataques e salvaguardas.',weaponAttacks:[weapon('Machado grande','melee',2,'1d12+3 cortante','1,5 m (5 pés)')]},
 {...guard,name:'Guerreiro orc A'},{...guard,name:'Guerreiro orc B'}
 ];let d=S.fresh();d=S.change(d,{type:'title',title:TITLE});for(const unit of units)d=S.change(d,{type:'add',unit});return S.validate({...d,revision:0,history:[],kinds:[],view:'panel'});
 }
 return {ID,TITLE,seed,selected:search=>typeof search==='string'&&/(?:^|[?&])encontro=patrulha-presa-de-ferro(?:&|$)/.test(search)}
})();

return {Q};
})();
modules["main"] = (()=>{
const { P } = modules["storage"];
const { Q } = modules["encounter"];
const { $ } = modules["dom"];
const { createView } = modules["view"];
const preset=Q.selected(location.search);let db=null,doc=null,busy=false,blocked=false,view=null;
const ctx={doc:()=>doc,busy:()=>busy||blocked,pending:()=>busy,dispatch};
function status(t){$('status').textContent=t}
function lock(x){busy=x;$('workspace').setAttribute('aria-busy',String(x));$('workspace').inert=x||blocked||!doc;$('reload').disabled=x}
function fail(e){status(e?.message||'Falha no armazenamento.');$('reload').hidden=false}
async function load(){if(busy)return;lock(true);status('Abrindo banco local…');try{if(!view)view=createView(ctx);if(db)db.close();db=await P.open(globalThis.indexedDB,preset?P.DB+'-'+Q.ID:P.DB);doc=preset?await P.load(db,()=>null,Q.seed):await P.load(db);blocked=false;view.followActive();view.render();$('reload').hidden=true;status('')}catch(e){blocked=true;fail(e)}finally{lock(false)}}
async function dispatch(a){if(busy||blocked||!doc)return false;lock(true);try{doc=await P.commit(db,doc.revision,a)}catch(e){if(e.code==='CONFLICT')blocked=true;fail(e);lock(false);return false}try{if(['start','next','undo','previous','defeat','restore','remove','resume'].includes(a.type))view.followActive();view.render();$('reload').hidden=true;status('');return true}catch(e){blocked=true;fail(Error('Alteração salva, mas a tela não pôde ser atualizada. Recarregue os dados. '+(e?.message||'')));return false}finally{lock(false)}}
$('encounter-preset').hidden=preset;$('encounter-main').hidden=!preset;
$('reload').onclick=()=>{if($('editor').open){if(!confirm('Descartar edição não salva?'))return;$('editor').close()}if(!view){location.reload();return}load()};load();

return {};
})();
}catch(e){const s=document.getElementById("status");if(s)s.textContent="Falha de inicialização: "+(e?.message||e);const r=document.getElementById("reload");if(r){r.hidden=false;r.disabled=false;}console.error(e)}})();
