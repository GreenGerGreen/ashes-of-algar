(() => {
'use strict';
const paper=document.querySelector('.paper'), surface=document.getElementById('paperSurface');
const ink=document.getElementById("paperInk");
if(!paper||!surface||!ink)return;
const variants=[5,6,7,8,9], ratios=[0.6820631254811393, 0.659606656580938, 0.6918382913806255, 0.6786516853932584, 0.6664162283996995], groups=[0,1,2,0,1];
const urls=variants.map(n=>new URL('../../assets/registry/paper71/paper-'+String(n).padStart(2,'0')+'.webp?v=071',document.baseURI).href);
const inkUrls=variants.map(n=>new URL("../../assets/registry/paper71/ornament-"+String(n).padStart(2,"0")+".svg?v=071",document.baseURI).href);
const inkPreloaded=inkUrls.map(src=>{let img=new Image();img.src=src;return img});
const preloaded=urls.map(src=>{let img=new Image();img.src=src;return img});
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function assign(n){let pool=[];while(pool.length<n)pool.push(...shuffle([0,1,2,3,4]).slice(0,n-pool.length));
function order(rest,out){if(!rest.length)return out;for(const v of shuffle([...new Set(rest)])){if(out.length&&groups[v]===groups[out.at(-1)])continue;if(rest.length===1&&out.length&&groups[v]===groups[out[0]])continue;let r=rest.slice();r.splice(r.indexOf(v),1);let x=order(r,[...out,v]);if(x)return x}return null}
return order(pool,[])||pool;}
let lastQueue=null, assigned=[], angles=[];
function render(){if(typeof queue==='undefined'||typeof current==='undefined'||!Array.isArray(queue)||!queue.length)return;
if(lastQueue!==queue){lastQueue=queue;assigned=assign(queue.length);angles=shuffle(Array.from({length:queue.length},(_,i)=>-1.6+3.2*i/Math.max(1,queue.length-1))).map(x=>x.toFixed(2)+'deg');}
const i=assigned[current];if(i===undefined)return;
if(surface.src!==urls[i])surface.src=urls[i];if(ink.src!==inkUrls[i])ink.src=inkUrls[i];paper.dataset.paperVariant=String(variants[i]);paper.style.setProperty('--paper-ratio',String(ratios[i]));paper.style.setProperty('--paper-angle',angles[current]);}
if(typeof selectDoc==='function'){const original=selectDoc;selectDoc=function(...args){const result=original.apply(this,args);render();return result}}
const id=document.getElementById('paperId'),nav=document.getElementById('docNav');if(id)new MutationObserver(render).observe(id,{childList:true,characterData:true,subtree:true});if(nav)new MutationObserver(render).observe(nav,{childList:true});render();
})();
