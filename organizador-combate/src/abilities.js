// D&D 2024: modificador de atributo e salvaguarda manual.
export const A=(function abilities(){
 function mod(score){return Number.isInteger(score)&&score>=1&&score<=30?Math.floor((score-10)/2):''}
 function normalize(a={}){const score=a.score??'',m=mod(score),saved=a.save??'';if(saved!==''&&(!Number.isSafeInteger(saved)||saved<-999||saved>999))throw Error('Salvaguarda inválida.');if(a.saveManual!==undefined&&typeof a.saveManual!=='boolean')throw Error('Modo de salvaguarda inválido.');const manual=saved!==''&&(a.saveManual??(saved!==m));return {score,mod:m,save:manual?saved:m,saveManual:manual}}
 function assertScore(score){if(score!==''&&mod(score)==='')throw Error('O atributo deve ser um número inteiro de 1 a 30.')}
 return {mod,normalize,assertScore}
})();
