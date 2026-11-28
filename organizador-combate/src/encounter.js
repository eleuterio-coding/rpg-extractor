import { S } from './schema.js';
export const Q=(function encounter(){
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
