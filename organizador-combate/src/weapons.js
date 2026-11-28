import { A } from './abilities.js';
export const W=(function weapons(){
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
