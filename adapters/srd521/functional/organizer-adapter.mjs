import {combatSnapshot} from './functional.mjs';
import {S} from '../../../organizador-combate/src/schema.js';
const keys={Strength:'FOR',Dexterity:'DES',Constitution:'CON',Intelligence:'INT',Wisdom:'SAB',Charisma:'CAR'};
const signed=v=>(v>=0?'+':'')+v;
// The legacy weapon editor uses kind to select a default ability. Keep kind empty (manual snapshot)
// so Finesse/Thrown bonuses are not silently recomputed from the wrong attribute.
export function addExperimentalCharacter(state,input,combat,houseNotes=[]){
 const s=combatSnapshot(input,combat,houseNotes),o=s.official.character,m=s.manual;
 if(state.combat.round!==0)throw Error('experimental transfer only before combat');
 const attributes=Object.fromEntries(Object.entries(keys).map(([k,v])=>[v,{score:o.scores[k],save:o.baseSavingThrows[k],saveManual:true}]));
 const unit={name:o.name,role:'Jogador',attributes,size:o.size==='Medium'?'Médio':'Pequeno',speed:o.baseSpeed+' ft. (base; efeitos pendentes)',init:m.initiativeOrder,initiativeBonus:s.official.baseInitiativeBonus,max:m.maxHP,hp:m.currentHP,temp:0,defense:s.official.armor.ac,conditions:'',notes:'SRD experimental: valores-base; PV, ordem e treinamento informados manualmente. Ataques são snapshots manuais; reavaliar após alteração de atributos. Sem efeitos pendentes.',pb:String(o.proficiency),weaponAttacks:s.official.attacks.map(w=>({name:w.name,kind:'',attack:signed(w.attack),attackAdjustment:0,damage:w.baseDamage+'; mod '+signed(w.damageModifier),range:(w.mode==='ranged'?'À distância':'Corpo a corpo')+'; '+w.ability+'; alcance não validado'}))};
 const next=S.change(state,{type:'add',unit});
 return {state:next,snapshot:s,unitId:next.combat.units.at(-1).id,importAllowed:false};
}

// Use this boundary for the experimental session. All effects/damage rolls are adjudicated externally.
// Do not mutate the raw engine state or use legacy editor routes for the experimental snapshot.
export function changeExperimentalCombat(state,action){
 if(!action||!['start','next','end','damage','undo'].includes(action.type))throw Error('experimental action blocked: regenerate the snapshot or adjudicate manually');
 if(action.type==='damage'&&(!Number.isSafeInteger(action.amount)||action.amount<1||action.amount>999999))throw Error('manual damage amount required');
 return S.change(state,action);
}
