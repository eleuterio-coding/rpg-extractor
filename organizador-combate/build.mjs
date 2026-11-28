import { readFileSync,writeFileSync } from 'node:fs';
const names=["legacy-engine","initiative","abilities","weapons","sizes","engine","schema","storage","dom","drag","sheet","view","encounter","main"];
const bundle=function bundle(source,names){
 const mods=[];for(const n of names){let src=source['src/'+n+'.js'];const exports=[...src.matchAll(/\bexport\s+(?:const|function)\s+([\w$]+)/g)].map(m=>m[1]);src=src.replace(/^import\s+\{([^}]+)\}\s+from\s+'\.\/([^']+)\.js';\s*$/gm,(_,bindings,dep)=>'const {'+bindings.replace(/\s+as\s+/g,': ')+'} = modules['+JSON.stringify(dep)+'];').replace(/\bexport\s+(?=const|function)/g,'');mods.push('modules['+JSON.stringify(n)+'] = (()=>{\n'+src+'\nreturn {'+exports.join(',')+'};\n})();')}
 return '// Gerado por build.mjs — não editar manualmente.\n(()=>{"use strict";const modules=Object.create(null);try{\n'+mods.join('\n')+'\n}catch(e){const s=document.getElementById("status");if(s)s.textContent="Falha de inicialização: "+(e?.message||e);const r=document.getElementById("reload");if(r){r.hidden=false;r.disabled=false;}console.error(e)}})();\n';
};
const source=Object.fromEntries(names.map(n=>['src/'+n+'.js',readFileSync(new URL('./src/'+n+'.js',import.meta.url),'utf8')]));
writeFileSync(new URL('./app-alpha-2.12.js',import.meta.url),bundle(source,names));
