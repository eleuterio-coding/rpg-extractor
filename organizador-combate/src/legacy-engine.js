// Motor da versão 1.2 preservado para regressão.
export const E=(function engine(){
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
