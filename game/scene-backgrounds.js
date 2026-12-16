/* Local, lossless replacement backgrounds for BETA. Original game images remain unchanged. */
(()=>{
'use strict';
const root=document.getElementById('prologue'),bg=document.getElementById('p-bg');
if(!root||!bg)return;
let overlay=document.createElement('img');overlay.id='ae-replacement-background';overlay.alt='';overlay.setAttribute('aria-hidden','true');overlay.hidden=true;overlay.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;display:none';bg.after(overlay);
const files=new Map(),urls=new Map();let dbPromise,loadError=null,activeKey='',activeUrl='',renderedKey='',targetUrl='',targetKey='',generation=0,localSettled=false,displayFailed='';
const loadingStyle=document.createElement('style');loadingStyle.textContent='#prologue[data-ae-background-cover] #p-bg{visibility:hidden!important}#prologue[data-ae-background-cover] #p-world{background:#12121f}#ae-replacement-background[hidden]{display:none!important}';document.head.append(loadingStyle);
function cover(on){root.toggleAttribute('data-ae-background-cover',on);}
function hideOverlay(){overlay.hidden=true;overlay.style.display='none';}
function showOverlay(){overlay.hidden=false;overlay.style.display='block';}
function invalidateBackground(){generation++;targetUrl='';targetKey='';activeUrl='';renderedKey='';hideOverlay();overlay.removeAttribute('src');}
function useOriginal(){if(targetUrl||activeUrl)invalidateBackground();cover(false);}
function holdBackground(){cover(true);if(targetUrl){generation++;targetUrl='';targetKey='';}if(activeUrl)showOverlay();else hideOverlay();}
function syncCamera(image,follow){if(follow){image.style.transform=bg.style.transform;image.style.transformOrigin=bg.style.transformOrigin||getComputedStyle(bg).transformOrigin;}else{image.style.removeProperty('transform');image.style.removeProperty('transform-origin');}}
// A single decoded image may be handed off by a scene transition. No permanent preload cache.
let preparedHandoff=null,nativeHandoff='';
function releasePrepared(p){if(p?.image){p.image.removeAttribute('src');p.image=null;}}
async function prepareScene(src){
 await ready;
 const packId=activePack,base=nativeKey(src,roomForArt(src)),key=editKey(base);
 const normal=backgroundUrl(base),authored=alternative?backgroundUrl(altKey(base)):'';
 const mapped=!authored&&!normal&&packId==='alternative'?await window.algarAlternateAssets?.preloadBackground(src):'';
 const packed=mapped&&mapped!==src?mapped:'',url=authored||normal||packed||src;
 const image=new Image();let timer;
 const loaded=await new Promise(resolve=>{let settled=false;const finish=ok=>{if(settled)return;settled=true;clearTimeout(timer);image.onload=image.onerror=null;resolve(ok);};timer=setTimeout(()=>finish(false),8000);image.onerror=()=>finish(false);image.onload=()=>{if(image.decode)image.decode().then(()=>finish(true),()=>finish(!!image.naturalWidth));else finish(true);};image.src=url;});
 if(!loaded||packId!==activePack){image.removeAttribute('src');return null;}
 return {key,url,packId,source:src,image,native:!authored&&!packed&&!normal};
}
function stagePrepared(p){if(preparedHandoff&&preparedHandoff!==p)releasePrepared(preparedHandoff);preparedHandoff=p?.packId===activePack?p:null;if(!preparedHandoff)releasePrepared(p);}
function clearPrepared(p){if(preparedHandoff===p)preparedHandoff=null;releasePrepared(p);}
function renderReplacement(k,url,follow){
 cover(true);
 if(targetKey===k&&targetUrl===url){if(renderedKey===k&&activeUrl===url)syncCamera(overlay,follow);return;}
 generation++;targetKey=k;targetUrl=url;const ticket=generation;
 const prepared=preparedHandoff?.key===k&&preparedHandoff.url===url&&preparedHandoff.packId===activePack?preparedHandoff:null;
 const incoming=prepared?.image||new Image();if(prepared){prepared.image=null;preparedHandoff=null;}
 const finish=()=>{if(ticket!==generation||targetUrl!==url||targetKey!==k)return;incoming.id=overlay.id;incoming.alt='';incoming.setAttribute('aria-hidden','true');incoming.style.cssText=overlay.style.cssText;syncCamera(incoming,follow);incoming.hidden=false;incoming.style.display='block';const previous=overlay;previous.replaceWith(incoming);overlay=incoming;previous.removeAttribute('src');activeUrl=url;renderedKey=k;window.dispatchEvent(new Event('algar:background-rendered'));};
 const fail=()=>{if(ticket!==generation)return;invalidateBackground();displayFailed=k+'|'+url;cover(false);window.dispatchEvent(new Event('algar:background-rendered'));};
 if(prepared){finish();return;}incoming.onerror=fail;incoming.onload=()=>{if(typeof incoming.decode==='function')incoming.decode().then(finish,()=>{if(incoming.naturalWidth)finish();else fail();});else finish();};incoming.src=url;
}
const api=()=>window.algarBetaEditorBridge;
const nativeKey=(src,room)=>src?'native:'+ (room?'room:'+room+':':'')+src.split(/[?#]/)[0]:'';
// The artwork identifies these physical rooms, even during a locked-door thought.
// A temporary mode or a story checkpoint must not select a different background.
const committeeRoomByArt=Object.freeze({
 'committee-vestibule.webp':'vestibule',
 'committee-waiting.webp':'waiting',
 'committee-common.webp':'common',
 'committee-administrative.webp':'receptionLeft',
 'committee-reception.webp':'receptionRight'
});
function roomForArt(src){const name=(src||'').split(/[?#]/)[0].split('/').pop();return Object.hasOwn(committeeRoomByArt,name)?committeeRoomByArt[name]:null;}
function currentKey(){const s=api()?.scene();if(!s||root.hidden)return '';if(s.id?.startsWith('custom:'))return s.id;const checkpoint=api()?.checkpoint?.();if(checkpoint?.startsWith('custom:'))return checkpoint;const src=bg.getAttribute('src');return nativeKey(src,roomForArt(src)||(s.mode==='committee'?s.room:null));}
function inheritedCustomBackground(key){if(!key?.startsWith('custom:'))return '';for(const p of packs){const k=p.id==='original'?key:p.id==='alternative'?'native:alt:'+key:'native:alt:pack:'+p.id+':'+key;if(urls.has(k))return urls.get(k);}return '';}
function backgroundUrl(key){const published=window.algarMainPublishedBackgrounds||{};if(Object.hasOwn(published,key))return published[key];if(urls.has(key))return urls.get(key);if(key?.startsWith('native:room:')){const legacy=key.replace(/^native:room:[^:]+:/,'native:');return urls.get(legacy)||'';}return '';}

const GRAPHICS_KEY='algar.main.graphicsMode.v1',PACKS_KEY='algar.main.graphicsPacks.v1',ACTIVE_KEY='algar.main.graphicsPack.active.v1';
const DEFAULT_PACKS=[{id:'original',name:'Оригинал'},{id:'alternative',name:'Комикс'}];
const validPackId=id=>typeof id==='string'&&/^(original|alternative|pack-[a-z0-9-]{1,60})$/.test(id);
function normalizePacks(raw){const result=DEFAULT_PACKS.map(p=>({...p})),seen=new Set(result.map(p=>p.id));if(Array.isArray(raw))for(const p of raw.slice(0,200)){if(!p||!validPackId(p.id)||typeof p.name!=='string'||!p.name.trim())continue;const name=p.name.trim().slice(0,80);if(seen.has(p.id))continue;seen.add(p.id);result.push({id:p.id,name});}return result;}
let packs=normalizePacks(null),activePack='alternative';try{packs=normalizePacks(JSON.parse(localStorage.getItem(PACKS_KEY)||'null'));const oldMode=localStorage.getItem(GRAPHICS_KEY);const id=localStorage.getItem(ACTIVE_KEY)||(oldMode===null?'alternative':oldMode==='alternative'?'alternative':'original');if(packs.some(p=>p.id===id))activePack=id;}catch{}
let alternative=activePack!=='original';
const altKey=key=>!key?'':activePack==='alternative'?'native:alt:'+key:activePack==='original'?key:'native:alt:pack:'+activePack+':'+key;
const menuKey=()=>altKey('menu');
function editKey(key=currentKey()){return altKey(key);}
function savePacks(){localStorage.setItem(PACKS_KEY,JSON.stringify(packs));}
function setPack(id){if(!packs.some(p=>p.id===id))return false;activePack=id;alternative=id!=='original';try{localStorage.setItem(ACTIVE_KEY,id);localStorage.setItem(GRAPHICS_KEY,alternative?'alternative':'normal');}catch{}syncGraphicsUI();refresh();window.dispatchEvent(new Event('algar:graphics-mode-change'));return true;}
function createPack(){const name=prompt('Название нового графического комплекта');if(!name?.trim())return;if(packs.length>=200){alert('Достигнут лимит хранения комплектов');return;}const p={id:'pack-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)),name:name.trim().slice(0,80)};const prior=packs;packs=[...packs,p];try{savePacks();}catch(e){packs=prior;alert('Не удалось сохранить комплект: '+e.message);return;}setPack(p.id);}
function renamePack(){if(activePack==='original'||activePack==='alternative')return;const p=packs.find(x=>x.id===activePack),name=prompt('Название комплекта',p.name);if(!name?.trim())return;const old=p.name;p.name=name.trim().slice(0,80);try{savePacks();}catch(e){p.name=old;alert(e.message);}syncGraphicsUI();}
function restorePacks(raw){if(!Array.isArray(raw))return;const prior=packs;packs=normalizePacks(raw);try{savePacks();}catch(e){packs=prior;throw e;}setPack(packs.some(p=>p.id===activePack)?activePack:'original');}
function selectedUrl(key,alt=alternative){return (alt?backgroundUrl(altKey(key)):'')||backgroundUrl(key);}
function packagedArt(src){return alternative?window.algarAlternateAssets?.preview(src)||'':'';}
function selectedRecord(key){return files.get(key)||(key?.startsWith('native:room:')?files.get(key.replace(/^native:room:[^:]+:/,'native:')):undefined);}
const stage=document.getElementById('stage');
function showImage(el,src){if(src){if(el.getAttribute('src')!==src)el.setAttribute('src',src);}else el.removeAttribute('src');el.hidden=!src;}
let menuUrl='',menuCandidate='',menuImageState='none',menuGeneration=0;
function menuCover(on){stage.toggleAttribute('data-menu-loading',on);}
function refreshMenu(){
 if(!root.hidden)return;
 if(alternative&&!localSettled){menuCover(true);return;}
 const custom=alternative?urls.get(menuKey())||'':'',lang=document.documentElement.lang||'ru',pack=activePack==='alternative'?(window.algarAlternateAssets?.menuStatus(lang)||{state:'pending'}):{state:'none'};
 if(!custom&&pack.state==='pending'){menuCover(true);return;}
 const next=custom||pack.src||'';
 if(next!==menuCandidate){
  menuCandidate=next;menuImageState=next?'pending':'none';const ticket=++menuGeneration;
  if(next){const im=new Image();let settled=false;const finish=ok=>{if(settled)return;settled=true;clearTimeout(timer);im.onload=im.onerror=null;im.removeAttribute('src');if(ticket!==menuGeneration)return;menuImageState=ok?'ready':'failed';refreshMenu();};const timer=setTimeout(()=>finish(false),15000);im.onerror=()=>finish(false);im.onload=()=>{if(typeof im.decode==='function')im.decode().then(()=>finish(true),()=>finish(!!im.naturalWidth));else finish(true);};im.src=next;}
 }
 if(menuImageState==='pending'){menuCover(true);return;}
 const display=menuImageState==='ready'?next:'';
 if(display!==menuUrl){menuUrl=display;if(display)stage.style.backgroundImage='url('+JSON.stringify(display)+')';else stage.style.removeProperty('background-image');}
 stage.classList.toggle('algar-alt-menu-art',!!display);stage.classList.toggle('algar-alt-baked-labels',!!display&&!custom&&!!pack.bakedLabels);const frameState=window.algarMenuArt?.apply(activePack,lang,!!custom,refreshMenu);menuCover(frameState==='pending');
}
function syncGraphicsUI(){stage.dataset.graphicsPack=activePack;stage.classList.toggle('algar-alternative',activePack==='alternative');for(const el of document.querySelectorAll('[data-algar-pack-select]')){const sig=JSON.stringify(packs);if(el.dataset.packs!==sig){el.replaceChildren(...packs.map(p=>new Option(p.name,p.id)));el.dataset.packs=sig;}el.value=activePack;}for(const el of document.querySelectorAll('[data-algar-pack-rename]'))el.disabled=activePack==='original'||activePack==='alternative';for(const el of document.querySelectorAll('[data-algar-graphics-toggle]'))el.checked=alternative;const controls=document.getElementById('alt-menu-controls');if(controls)controls.hidden=!alternative;const status=document.getElementById('alt-menu-status'),stats=window.algarAlternateAssets?.stats();if(status)status.textContent=stats?.mapped?'Отдельные ресурсы: '+stats.mapped+' · загружено: '+stats.ready:'Новые встроенные иллюстрации ещё не добавлены. Используется обычная графика без фильтров.';}
function setMode(on){return setPack(on?(alternative?activePack:'alternative'):'original');}

function db(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{if(!window.indexedDB){reject(Error('IndexedDB unavailable'));return;}const req=indexedDB.open('algar.main.backgrounds.v1',1);req.onupgradeneeded=()=>{req.result.createObjectStore('backgrounds',{keyPath:'key'});};req.onsuccess=()=>{req.result.onversionchange=()=>req.result.close();resolve(req.result);};req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Database blocked'));});return dbPromise;}
function remember(record){const prior=urls.get(record.key);if(prior)URL.revokeObjectURL(prior);files.set(record.key,record);urls.set(record.key,URL.createObjectURL(record.blob));}
function forget(key){const prior=urls.get(key);if(prior)URL.revokeObjectURL(prior);urls.delete(key);files.delete(key);}
function all(database){return new Promise((resolve,reject)=>{const req=database.transaction('backgrounds','readonly').objectStore('backgrounds').getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
function write(database,fn){return new Promise((resolve,reject)=>{const tx=database.transaction('backgrounds','readwrite');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Transaction aborted'));try{fn(tx.objectStore('backgrounds'));}catch(e){try{tx.abort();}catch{}reject(e);}});}
const fallbackLabel=document.createElement('div');fallbackLabel.id='art-fallback-status';fallbackLabel.hidden=true;document.getElementById('version-stack')?.prepend(fallbackLabel);
function updateFallback(missingBackground){const missingActor=alternative&&Array.from(root.querySelectorAll('img[src],canvas[data-alt-fallback]')).some(el=>{if(el.closest('[hidden]')||!el.getClientRects().length)return false;if(el.tagName==='CANVAS')return el.dataset.altFallback==='true';const src=el.getAttribute('src')||'';if(window.algarCast?.labels.has(src.split('?')[0]))return el.complete&&!el.naturalWidth;return src.startsWith('assets/characters/')&&!src.startsWith('assets/alternate/')&&!window.algarAlternateAssets?.alternate(src);});const hidden=root.hidden||!alternative||(!missingBackground&&!missingActor),message=[missingBackground?'Фон не заменён':'',missingActor?'Персонаж не заменён':''].filter(Boolean).join(' · ');if(fallbackLabel.hidden!==hidden)fallbackLabel.hidden=hidden;if(fallbackLabel.textContent!==message)fallbackLabel.textContent=message;}
function refresh(){
 if(root.hidden)refreshMenu();const base=currentKey(),k=editKey(base),normal=backgroundUrl(base),authored=alternative?backgroundUrl(altKey(base)):'',source=bg.getAttribute('src'),status=base&&!base.startsWith('custom:')&&activePack==='alternative'?(window.algarAlternateAssets?.backgroundStatus(source)||{state:'pending',src:''}):{state:'none',src:''},pack=status.state==='ready'?status.src:'';
 const changed=k!==activeKey;if(changed){activeKey=k;displayFailed='';}
 if(!base){nativeHandoff='';useOriginal();updateFallback(false);return;}
 updateFallback(alternative&&!authored&&!normal&&status.state==='none');
 if(alternative&&!authored&&!normal&&(!localSettled||status.state==='pending')){holdBackground();return;}
 const url=authored||normal||pack||inheritedCustomBackground(base);
 if(!url){const handoff=k+'|'+source;if(preparedHandoff?.native&&preparedHandoff.key===k&&preparedHandoff.url===source&&preparedHandoff.packId===activePack)nativeHandoff=handoff;if(nativeHandoff===handoff&&source&&displayFailed!==handoff){renderReplacement(k,source,true);return;}nativeHandoff='';useOriginal();if(changed)window.dispatchEvent(new Event('algar:background-rendered'));return;}if(displayFailed===k+'|'+url){nativeHandoff='';useOriginal();if(changed)window.dispatchEvent(new Event('algar:background-rendered'));return;}nativeHandoff='';
 renderReplacement(k,url,!!pack&&!authored&&!normal);
}
const ready=(async()=>{try{const database=await db();for(const r of await all(database))if(r.blob instanceof Blob)remember(r);}catch(e){loadError=e;}finally{localSettled=true;refresh();}})();
async function ensure(){await ready;if(loadError)throw loadError;return db();}
async function inspect(file){if(!file||!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>25*1024*1024)throw Error('Выберите PNG, JPEG или WebP до 25 МБ');const url=URL.createObjectURL(file);try{const im=new Image();await new Promise((resolve,reject)=>{im.onload=resolve;im.onerror=()=>reject(Error('Не удалось открыть изображение'));im.src=url;});if(!im.naturalWidth||!im.naturalHeight)throw Error('Некорректное изображение');return {width:im.naturalWidth,height:im.naturalHeight};}finally{URL.revokeObjectURL(url);}}
async function set(key,file){if(!key)throw Error('Сцена недоступна');const dimensions=await inspect(file),database=await ensure();const record={key,blob:file,name:file.name||'Фон',...dimensions};await write(database,s=>s.put(record));remember(record);refresh();syncGraphicsUI();return record;}
async function reset(key){const database=await ensure();const legacy=key.startsWith('native:room:')?key.replace(/^native:room:[^:]+:/,'native:'):key;await write(database,s=>{s.delete(key);if(legacy!==key)s.delete(legacy);});forget(key);if(legacy!==key)forget(legacy);refresh();syncGraphicsUI();}
function preview(row){if(!row)return '';const room=roomForArt(row.bg)||(row.id?.startsWith('story:floor:')?row.id.slice(12):row.id),key=row.backgroundKey||(row.id?.startsWith('custom:')?row.id:nativeKey(row.bg,room));return (alternative?backgroundUrl(altKey(key)):'')||backgroundUrl(key)||(alternative?packagedArt(row.bg):'')||backgroundUrl(nativeKey(row.bg,null))||row.bg||'';}
function editPreview(key,src){if(key?.startsWith('native:alt:')){const base=key.replace(/^native:alt:(?:pack:pack-[a-z0-9-]+:)?/,'');return backgroundUrl(key)||packagedArt(src)||backgroundUrl(base)||src||'';}return backgroundUrl(key)||src||'';}
function pick(callback){const input=document.createElement('input');input.type='file';input.accept='image/png,image/jpeg,image/webp';input.style.cssText='position:fixed;left:-10000px;top:0';document.body.append(input);input.onchange=()=>{const f=input.files[0];input.remove();if(f)callback(f);};input.oncancel=()=>input.remove();input.click();}
function toDataURL(blob){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);});}
async function backup(){await ensure();const records=[];for(const r of files.values())records.push({key:r.key,name:r.name,width:r.width,height:r.height,src:await toDataURL(r.blob)});const url=URL.createObjectURL(new Blob([JSON.stringify({format:'algar-beta-backgrounds-v1',records})],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='algar-beta-backgrounds.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);}
function importBackup(done){const input=document.createElement('input');input.type='file';input.accept='.json,application/json';document.body.append(input);input.style.display='none';input.oncancel=()=>input.remove();input.onchange=async()=>{const f=input.files[0];input.remove();if(!f)return;try{if(f.size>150*1024*1024)throw Error('Архив слишком большой');const parsed=JSON.parse(await f.text());if(parsed.format!=='algar-beta-backgrounds-v1'||!Array.isArray(parsed.records)||parsed.records.length>1000)throw Error('Неверный формат архива');const records=[];for(const r of parsed.records){if(typeof r.key!=='string'||r.key.length>1000||!(/^(native:|custom:)/.test(r.key))||typeof r.src!=='string'||!/^data:image\/(jpeg|png|webp);base64,/.test(r.src))throw Error('Некорректный фон');const blob=await (await fetch(r.src)).blob();const dimensions=await inspect(blob);records.push({key:r.key,blob,name:String(r.name||'Фон').slice(0,200),...dimensions});}if(!confirm('Импортировать '+records.length+' фонов? Совпадающие будут заменены.'))return;const database=await ensure();await write(database,s=>{for(const r of records)s.put(r);});for(const r of records)remember(r);refresh();done(null);}catch(e){done(e);}};input.click();}
async function listRecords(){await ensure();return Array.from(files.values());}
async function replaceRecords(records){const database=await ensure();await write(database,s=>{s.clear();for(const r of records)s.put(r);});for(const key of Array.from(files.keys()))forget(key);for(const r of records)remember(r);refresh();syncGraphicsUI();}
function waitForScene(){refresh();if(!root.hasAttribute('data-ae-background-cover')||(renderedKey===editKey()&&targetKey===renderedKey&&activeUrl===targetUrl&&!!activeUrl))return Promise.resolve(true);return new Promise(resolve=>{let timer;const done=ok=>{clearTimeout(timer);window.removeEventListener('algar:background-rendered',check);resolve(ok);};const check=()=>{if(root.hidden||!root.hasAttribute('data-ae-background-cover')||(renderedKey===editKey()&&targetKey===renderedKey&&activeUrl===targetUrl&&!!activeUrl))done(true);};window.addEventListener('algar:background-rendered',check);timer=setTimeout(()=>done(false),8000);check();});}
window.algarBetaBackgrounds={waitForScene,prepareScene,stagePrepared,clearPrepared,visibleSource:()=>activeUrl||bg.getAttribute('src')||'',currentKey,editKey,editPreview,preview,refresh,ready,set,reset,pick,backup,importBackup,record:selectedRecord,assetUrl:key=>/^custom:character:[a-z0-9-]{1,80}$/.test(key)?backgroundUrl(key):'',listRecords,replaceRecords,inspect,alternative:()=>alternative,setMode,activePack:()=>activePack,packName:()=>packs.find(p=>p.id===activePack)?.name||'',packs:()=>packs.map(p=>({...p})),restorePacks,setPack,syncGraphicsUI};
for(const el of document.querySelectorAll('[data-algar-graphics-toggle]'))el.addEventListener('change',()=>setMode(el.checked));
document.getElementById('alt-menu-upload')?.addEventListener('click',()=>{if(!alternative)return;const key=menuKey();pick(async file=>{try{if(key!==menuKey())throw Error('Комплект изменился. Откройте загрузку снова.');await set(key,file);syncGraphicsUI();}catch(e){alert(e.message);}});});
document.getElementById('alt-menu-reset')?.addEventListener('click',async()=>{if(!confirm('Убрать альтернативный фон главного меню?'))return;try{if(!alternative)return;await reset(menuKey());syncGraphicsUI();}catch(e){alert(e.message);}});
document.addEventListener('change',e=>{if(e.target.matches('[data-algar-pack-select]'))setPack(e.target.value);});document.addEventListener('click',e=>{if(e.target.closest('[data-algar-pack-create]'))createPack();if(e.target.closest('[data-algar-pack-rename]'))renamePack();});syncGraphicsUI();refresh();ready.then(()=>{syncGraphicsUI();refresh();});
let scheduled=false;function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;refresh();});}
new MutationObserver(schedule).observe(bg,{attributes:true,attributeFilter:['src','hidden','style']});
new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['hidden']});
document.addEventListener('algar-story-ready',schedule);window.addEventListener('algar:alternate-assets-ready',()=>{refresh();syncGraphicsUI();window.algarSceneNavigator?.redraw();});
setInterval(()=>{if(!document.hidden&&!root.hidden)refresh();},1200);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
})();
