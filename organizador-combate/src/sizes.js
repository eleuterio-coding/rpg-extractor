export const Z=(function sizes(){
 const options=['Minúsculo','Pequeno','Médio','Grande','Enorme','Imenso'];
 const map={'minusculo':'Minúsculo','minuscula':'Minúsculo','miudo':'Minúsculo','miuda':'Minúsculo','tiny':'Minúsculo','pequeno':'Pequeno','pequena':'Pequeno','small':'Pequeno','medio':'Médio','media':'Médio','medium':'Médio','grande':'Grande','large':'Grande','enorme':'Enorme','huge':'Enorme','imenso':'Imenso','imensa':'Imenso','colossal':'Imenso','gargantuan':'Imenso'};
 function fromLegacy(v){const first=String(v??'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().match(/^[a-z]+/)?.[0];return map[first]??''}
 function normalize(size,identity){if(size===undefined)return fromLegacy(identity);if(size!==''&&!options.includes(size))throw Error('Tamanho inválido.');return size}
 return {options,fromLegacy,normalize}
})();
