export const W=(function weapons(){
 function validate(input){if(input===undefined)return [];if(!Array.isArray(input)||input.length>30)throw Error('Limite de 30 armas.');return input.map(w=>{if(!w||typeof w!=='object')throw Error('Arma inválida.');const text=(v,n)=>{if(typeof v!=='string'||v.length>n)throw Error('Texto de arma inválido.');return v.trim()};const name=text(w.name,100),attack=text(w.attack,40),damage=text(w.damage,180),range=text(w.range,80);if(!name)throw Error('Informe o nome da arma.');return {name,attack,damage,range}})}
 return {validate}
})();
