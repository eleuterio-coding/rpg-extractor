export const I=(function initiative(){
 const int=(x,min,max)=>{if(!Number.isSafeInteger(x)||x<min||x>max)throw Error('Valor de iniciativa inválido.');return x};
 const modes=['normal','adv','dis'];
 function mode(adv,dis){return adv===dis?'normal':adv?'adv':'dis'}
 function bonus(u){const d=u.attributes?.DES;return u.initiativeBonus!==''?int(u.initiativeBonus,-999,999):d?.mod!==''&&d?.mod!=null?int(d.mod,-999,999):d?.score!==''&&d?.score!=null?Math.floor((d.score-10)/2):null}
 function total(u,kind,m,rolls=[]){if(!modes.includes(m))throw Error('Modo inválido.');const b=bonus(u);if(kind==='fixed'){if(u.fixedInit===''&&b===null)throw Error('Informe iniciativa fixa ou bônus.');return int((u.fixedInit===''?10+b:u.fixedInit)+(m==='adv'?5:m==='dis'?-5:0),-999,999)}if(kind!=='roll'||b===null)throw Error('Informe bônus de iniciativa ou Destreza.');if(!Array.isArray(rolls)||rolls.length!==(m==='normal'?1:2))throw Error('Quantidade de dados inválida.');rolls.forEach(x=>int(x,1,20));return int((m==='adv'?Math.max(...rolls):m==='dis'?Math.min(...rolls):rolls[0])+b,-999,999)}
 function dice(m,rng=globalThis.crypto){if(!modes.includes(m))throw Error('Modo inválido.');const a=new Uint32Array(1);const one=()=>{do{rng.getRandomValues(a)}while(a[0]>=4294967280);return a[0]%20+1};return Array.from({length:m==='normal'?1:2},one)}
 return {mode,bonus,total,dice}
})();
