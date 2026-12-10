/* Independent alternate artwork; original source names are stable game IDs. */
(()=>{
'use strict';
const prefix='assets/alternate/',table=new Map(),extras=new Map(),menus=new Map(),ready=new Set(),pending=new Set(),failed=new Set();let manifestSettled=false;
const enabled=()=>window.algarBetaBackgrounds?.activePack()==='alternative';
const canonical=src=>{if(typeof src!=='string')return '';try{const u=new URL(src,document.baseURI),base=new URL('.',document.baseURI);return u.origin===base.origin&&u.pathname.startsWith(base.pathname)?u.pathname.slice(base.pathname.length):'';}catch{return '';}};
const valid=src=>typeof src==='string'&&src.startsWith(prefix)&&!src.includes('..')&&(/\.(?:png|webp|jpe?g)$/i.test(src)||src==='assets/alternate/characters/katrin/beta-standing-cut.svg');
let notifyPending=false;function notify(){if(notifyPending)return;notifyPending=true;requestAnimationFrame(()=>{notifyPending=false;window.dispatchEvent(new Event('algar:alternate-assets-ready'));});}
function available(path){if(!valid(path)||failed.has(path))return '';if(ready.has(path))return path;if(!pending.has(path)){pending.add(path);const image=new Image();image.onload=()=>{pending.delete(path);ready.add(path);notify();};image.onerror=()=>{pending.delete(path);failed.add(path);notify();};image.src=path;}return '';}
function alternate(src){return enabled()?available(table.get(canonical(src))):'';}
function backgroundStatus(src){if(!enabled())return {state:'none',src:''};if(!manifestSettled)return {state:'pending',src:''};const path=table.get(canonical(src));if(!valid(path)||failed.has(path))return {state:'none',src:''};const loaded=available(path);return {state:loaded?'ready':failed.has(path)?'none':'pending',src:path};}
function resolve(src){const extra=extras.get(canonical(src));return alternate(src)||(extra?(alternate(extra.fallback)||extra.fallback):src);}
function extraPoses(hero){return enabled()?[...extras.keys()].filter(k=>k.startsWith('assets/characters/'+hero+'/')):[];}
function poseLabel(src){return extras.get(canonical(src))?.label||'';}
function menu(lang){if(!enabled())return null;const item=menus.get(lang);if(!item)return null;const src=available(item.src);return src?{src,bakedLabels:!!item.bakedLabels}:null;}
const originals=new WeakMap();
function setSprite(img,original){if(!(img instanceof HTMLImageElement)||!original)return;const next=resolve(original);if(canonical(next)!==canonical(original))originals.set(img,{original,display:next});else originals.delete(img);if(canonical(img.getAttribute('src'))!==canonical(next))img.setAttribute('src',next);}
function updateSprite(img){if(!(img instanceof HTMLImageElement))return;const src=img.getAttribute('src');let prior=originals.get(img);if(prior&&canonical(src)!==canonical(prior.display)){originals.delete(img);prior=null;}
const original=prior?.original||src;if(!canonical(original).startsWith('assets/characters/'))return;setSprite(img,original);}
function syncSprites(){for(const img of document.querySelectorAll('#prologue img,.ae-pose-grid img'))updateSprite(img);}
const root=document.getElementById('prologue');
if(root)new MutationObserver(records=>{for(const r of records){if(r.type==='attributes')updateSprite(r.target);else for(const node of r.addedNodes)if(node instanceof Element){if(node instanceof HTMLImageElement)updateSprite(node);for(const img of node.querySelectorAll('img'))updateSprite(img);}}}).observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});
function warmDialogueArt(){if(!enabled())return;for(const [key,dest] of table)if(/^assets\/characters\/(irel|kelt|katrin)\//.test(key))available(dest);}
window.addEventListener('algar:graphics-mode-change',()=>{warmDialogueArt();syncSprites();});window.addEventListener('algar:alternate-assets-ready',syncSprites);
window.algarAlternateAssets={resolve,alternate,backgroundStatus,menu,setSprite,extraPoses,poseLabel,stats:()=>({mapped:table.size+menus.size,ready:ready.size,failed:failed.size})};
fetch(prefix+'manifest.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Manifest '+r.status);return r.json();}).then(data=>{for(const [src,dest] of Object.entries(data.assets||{}))if(/^assets\/(?:locations|characters)\//.test(src)&&valid(dest))table.set(src,dest);for(const [key,item] of Object.entries(data.extras||{})){const match=/^assets\/characters\/([a-z0-9-]+)\/extra-[a-z0-9-]+\.webp$/.exec(key);if(!match||!item||!valid(item.src)||typeof item.fallback!=='string'||!item.fallback.startsWith('assets/characters/'+match[1]+'/')||item.fallback.includes('..')||item.fallback.includes('/extra-')||!/^assets\/characters\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/.test(item.fallback))continue;table.set(key,item.src);extras.set(key,{fallback:item.fallback,label:String(item.label||'').slice(0,80)});}for(const [lang,item] of Object.entries(data.menu||{}))if(item&&valid(item.src))menus.set(lang,{src:item.src,bakedLabels:!!item.bakedLabels});manifestSettled=true;warmDialogueArt();notify();}).catch(e=>{manifestSettled=true;console.warn('Alternate artwork manifest:',e.message);notify();});
})();
