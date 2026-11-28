export const $=id=>document.getElementById(id);
export function el(tag,t='',cls=''){const n=document.createElement(tag);n.textContent=t;n.className=cls;return n}
export function button(t,fn,cls=''){const b=el('button',t,cls);b.type='button';b.onclick=fn;return b}
