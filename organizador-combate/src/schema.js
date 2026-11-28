import { E } from './engine.js';
export const S=(function schemas(E){
 const PROFILE='dnd2024-manual';const check=(v,t)=>{if(!v)throw Error(t)};
 const state=s=>{check(s?.version===2,'Versão de estado incompatível.');return E.validate(s)};
 function fresh(legacy=null){return {schemaVersion:1,ruleset:PROFILE,revision:0,combat:legacy?E.validate(legacy):E.fresh(),history:[],view:'expanded'}}
 function migrate(raw){if(raw===null)return fresh();let p;try{p=JSON.parse(raw)}catch{throw Error('Dados antigos ilegíveis. Original preservado.')}check(p&&[1,2].includes(p.version),'Versão antiga incompatível.');return fresh(p)}
 function validate(d){check(d?.schemaVersion===1&&d.ruleset===PROFILE,'Schema ou perfil incompatível.');check(Number.isSafeInteger(d.revision)&&d.revision>=0,'Revisão inválida.');check(['panel','expanded'].includes(d.view),'Layout inválido.');check(Array.isArray(d.history)&&d.history.length<=50,'Histórico inválido.');return {schemaVersion:1,ruleset:PROFILE,revision:d.revision,combat:state(d.combat),history:d.history.map(state),view:d.view}}
 function change(d,a){d=validate(d);check(d.revision<Number.MAX_SAFE_INTEGER,'Limite de revisões.');if(a.type==='view'){check(['panel','expanded'].includes(a.view),'Modo inválido.');d.view=a.view}else if(a.type==='undo'){check(d.history.length,'Nada para desfazer.');d.combat=d.history.pop()}else{const n=state(E.apply(d.combat,a));d.history.push(d.combat);if(d.history.length>50)d.history.shift();d.combat=n}d.revision++;return validate(d)}
 return {fresh,migrate,validate,change}
})(E);
