import test from 'node:test';
import assert from 'node:assert/strict';
import {S} from '../../../organizador-combate/src/schema.js';
import {addExperimentalCharacter,changeExperimentalCombat} from './organizer-adapter.mjs';
const input={name:'Fixture SRD',className:'Fighter',level:4,species:'Human',size:'Medium',background:'Soldier',baseScores:{Strength:15,Dexterity:14,Constitution:13,Intelligence:10,Wisdom:10,Charisma:8},increases:{Strength:2,Dexterity:1,Constitution:0}};
const combat={maxHP:32,currentHP:24,initiativeOrder:14,armor:'Chain Mail',armorTrained:true,shield:true,shieldTrained:true,weapons:[{name:'Handaxe',mode:'ranged',ability:'Strength',proficient:true},{name:'Dagger',mode:'melee',ability:'Dexterity',proficient:true}]};
test('actual organizer schema accepts reviewed preview and manual facts',()=>{const before=S.fresh(),r=addExperimentalCharacter(before,input,combat),u=r.state.combat.units[0];assert.equal(before.combat.units.length,0);assert.equal(u.defense,18);assert.equal(u.init,14);assert.equal(u.initiativeBonus,2);assert.equal(u.hp,24);assert.equal(u.max,32);assert.equal(u.attributes.FOR.save,5);assert.equal(u.attributes.DES.save,2);assert.deepEqual(u.weaponAttacks.map(w=>w.attack),['+5','+4']);assert.deepEqual(S.validate(r.state),r.state);assert.equal(r.importAllowed,false)});
test('actual organizer start and turn, damage and undo',()=>{let r=addExperimentalCharacter(S.fresh(),input,combat);const id=r.unitId;let s=S.change(r.state,{type:'start'});assert.equal(s.combat.active,id);s=S.change(s,{type:'damage',id,amount:5});assert.equal(s.combat.units[0].hp,19);s=S.change(s,{type:'undo'});assert.equal(s.combat.units[0].hp,24);assert.throws(()=>addExperimentalCharacter(s,input,combat))});
test('legacy manual snapshot stays unchanged on attribute edit and explicit regeneration required',()=>{const r=addExperimentalCharacter(S.fresh(),input,combat);const u=r.state.combat.units[0];const s=S.change(r.state,{type:'edit',id:u.id,unit:{attributes:{...u.attributes,FOR:{score:20,save:7,saveManual:true}}}});assert.equal(s.combat.units[0].weaponAttacks[0].attack,'+5');const next=addExperimentalCharacter(S.fresh(),{...input,baseScores:{...input.baseScores,Strength:18}},combat);assert.equal(next.state.combat.units[0].weaponAttacks[0].attack,'+7')});
test('pending and house inputs fail before mutating state',()=>{const s=S.fresh();assert.throws(()=>addExperimentalCharacter(s,input,{...combat,weapons:[{name:'Handaxe',mode:'ranged',ability:'Dexterity',proficient:true}]}));assert.throws(()=>addExperimentalCharacter(s,input,combat,[{id:'test',text:'fixture only'}]));assert.equal(s.combat.units.length,0)});

test('guarded experimental session blocks edits, automatic initiative, healing and pending effects',()=>{
 const r=addExperimentalCharacter(S.fresh(),input,combat);
 for(const type of ['edit','initiative','heal','apply-mastery','roll-damage','restore','reset'])assert.throws(()=>changeExperimentalCombat(r.state,{type,id:r.unitId,amount:1}));
 let s=changeExperimentalCombat(r.state,{type:'start'});
 assert.throws(()=>changeExperimentalCombat(s,{type:'damage',id:r.unitId,amount:true}));
 s=changeExperimentalCombat(s,{type:'damage',id:r.unitId,amount:3});
 assert.equal(s.combat.units[0].hp,21);s=changeExperimentalCombat(s,{type:'undo'});assert.equal(s.combat.units[0].hp,24);
});
