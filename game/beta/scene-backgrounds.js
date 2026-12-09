/* Local, lossless replacement backgrounds for BETA. Original game images remain unchanged. */
(()=>{
'use strict';
const root=document.getElementById('prologue'),bg=document.getElementById('p-bg');
if(!root||!bg)return;
const overlay=document.createElement('img');overlay.id='ae-replacement-background';overlay.alt='';overlay.setAttribute('aria-hidden','true');overlay.hidden=true;overlay.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;display:none';bg.after(overlay);
const files=new Map(),urls=new Map();let dbPromise,loadError=null,activeKey='',activeUrl='';
const api=()=>window.algarBetaEditorBridge;
const nativeKey=(src,room)=>src?'native:'+ (room?'room:'+room+':':'')+src:'';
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
function backgroundUrl(key){if(urls.has(key))return urls.get(key);if(key?.startsWith('native:room:')){const legacy=key.replace(/^native:room:[^:]+:/,'native:');return urls.get(legacy)||'';}return '';}

const GRAPHICS_KEY='algar.beta.graphicsMode.v1',MENU_ALT='native:alt:menu';
let alternative=false;try{alternative=localStorage.getItem(GRAPHICS_KEY)==='alternative';}catch{}
const altKey=key=>key?'native:alt:'+key:'';
function editKey(key=currentKey()){return alternative?altKey(key):key;}
function selectedUrl(key,alt=alternative){return (alt?backgroundUrl(altKey(key)):'')||backgroundUrl(key);}
function automaticArt(key,alt=alternative){return !!alt&&!backgroundUrl(altKey(key));}
function selectedRecord(key){return files.get(key)||(key?.startsWith('native:room:')?files.get(key.replace(/^native:room:[^:]+:/,'native:')):undefined);}
const stage=document.getElementById('stage');
// Render a separate stylized bitmap. Never change the original src or IndexedDB record.
function stylizePixels(p,w,h){
 const gray=new Uint8Array(w*h);
 for(let i=0,j=0;i<p.length;i+=4,j++)gray[j]=Math.round(p[i]*.299+p[i+1]*.587+p[i+2]*.114);
 const clamp=v=>Math.max(0,Math.min(255,v));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const j=y*w+x,i=j*4,l=gray[j];
  if(!p[i+3])continue;
  const left=gray[x?j-1:j],right=gray[x<w-1?j+1:j],up=gray[y?j-w:j],down=gray[y<h-1?j+w:j];
  const mean=(left+right+up+down+l*4)/8;
  const edge=Math.abs(right-left)+Math.abs(down-up);
  const tone=Math.round(mean/24)*24;
  const delta=(tone-l)*.84+(l-128)*.19-Math.min(32,Math.max(0,edge-15)*.31);
  for(let k=0;k<3;k++)p[i+k]=clamp(l+(p[i+k]-l)*.82+delta);
 }
 return p;
}
const rendered=new Map(),pending=new Set(),failed=new Set();
function bitmapFor(src){
 if(!src)return '';
 if(rendered.has(src)){const value=rendered.get(src);rendered.delete(src);rendered.set(src,value);return value;}
 if(pending.has(src)||failed.has(src))return '';
 pending.add(src);
 const image=new Image();
 image.onload=()=>{try{
  const c=document.createElement('canvas'),scale=Math.min(1,2560/Math.max(image.naturalWidth,image.naturalHeight));
  c.width=Math.max(1,Math.round(image.naturalWidth*scale));c.height=Math.max(1,Math.round(image.naturalHeight*scale));
  const ctx=c.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Canvas unavailable');
  ctx.drawImage(image,0,0,c.width,c.height);
  const pixels=ctx.getImageData(0,0,c.width,c.height);stylizePixels(pixels.data,c.width,c.height);ctx.putImageData(pixels,0,0);
  c.toBlob(blob=>{pending.delete(src);if(!blob){failed.add(src);refresh();return;}const url=URL.createObjectURL(blob);rendered.set(src,url);
   while(rendered.size>6){const first=rendered.keys().next().value;URL.revokeObjectURL(rendered.get(first));rendered.delete(first);}
   refresh();
  },'image/jpeg',.94);
 }catch(e){pending.delete(src);failed.add(src);console.warn('Alternate art fallback:',e.message);refresh();}};
 image.onerror=()=>{pending.delete(src);failed.add(src);refresh();};
 image.src=src;return '';
}
const menuLayer=document.createElement('img');menuLayer.id='algar-auto-menu-image';menuLayer.alt='';menuLayer.hidden=true;menuLayer.setAttribute('aria-hidden','true');stage.prepend(menuLayer);
function showImage(el,src){if(src){if(el.getAttribute('src')!==src)el.setAttribute('src',src);}else el.removeAttribute('src');el.hidden=!src;}

let menuUrl='';
function refreshMenu(){const next=alternative?urls.get(MENU_ALT)||'':'';if(next!==menuUrl){menuUrl=next;if(next)stage.style.backgroundImage='url('+JSON.stringify(next)+')';else stage.style.removeProperty('background-image');}stage.classList.toggle('algar-alt-menu-art',!!next);stage.classList.toggle('algar-auto-menu-art',alternative&&!next);const src=alternative&&!next&&root.hidden?(stage.classList.contains('ru')?'assets/menu/background-ru.webp':'assets/menu/background-international.webp'):'';const output=src?bitmapFor(src):'';menuLayer.toggleAttribute('data-rendered-art',!!output);showImage(menuLayer,output||src);}
function syncGraphicsUI(){stage.classList.toggle('algar-alternative',alternative);for(const el of document.querySelectorAll('[data-algar-graphics-toggle]')){el.checked=alternative;}const controls=document.getElementById('alt-menu-controls');if(controls)controls.hidden=!alternative;const status=document.getElementById('alt-menu-status');if(status)status.textContent=files.has(MENU_ALT)?'Готовый альтернативный фон меню':'Автоматический альтернативный стиль включён. Загрузка изображений не требуется.';}
function setMode(on){alternative=!!on;try{localStorage.setItem(GRAPHICS_KEY,alternative?'alternative':'normal');}catch{}syncGraphicsUI();refresh();window.dispatchEvent(new Event('algar:graphics-mode-change'));}

function db(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{if(!window.indexedDB){reject(Error('IndexedDB unavailable'));return;}const req=indexedDB.open('algar.beta.backgrounds.v1',1);req.onupgradeneeded=()=>{req.result.createObjectStore('backgrounds',{keyPath:'key'});};req.onsuccess=()=>{req.result.onversionchange=()=>req.result.close();resolve(req.result);};req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Database blocked'));});return dbPromise;}
function remember(record){const prior=urls.get(record.key);if(prior)URL.revokeObjectURL(prior);files.set(record.key,record);urls.set(record.key,URL.createObjectURL(record.blob));}
function forget(key){const prior=urls.get(key);if(prior)URL.revokeObjectURL(prior);urls.delete(key);files.delete(key);}
function all(database){return new Promise((resolve,reject)=>{const req=database.transaction('backgrounds','readonly').objectStore('backgrounds').getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
function write(database,fn){return new Promise((resolve,reject)=>{const tx=database.transaction('backgrounds','readwrite');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Transaction aborted'));try{fn(tx.objectStore('backgrounds'));}catch(e){try{tx.abort();}catch{}reject(e);}});}
function refresh(){
 refreshMenu();
 const base=currentKey(),k=editKey(base),normal=backgroundUrl(base),authored=alternative?backgroundUrl(altKey(base)):'',auto=!!base&&automaticArt(base),source=auto?(normal||bg.getAttribute('src')):'',bitmap=source?bitmapFor(source):'',url=authored||bitmap||normal;
 stage.classList.toggle('algar-auto-scene-art',auto);
 overlay.toggleAttribute('data-alt-art',!!authored||!!bitmap);
 // When the generated image replaces native art, retain the native camera transform.
 overlay.toggleAttribute('data-auto-native',!!bitmap&&!normal);if(bitmap&&!normal){overlay.style.transform=bg.style.transform;overlay.style.transformOrigin=bg.style.transformOrigin||getComputedStyle(bg).transformOrigin;}else{overlay.style.removeProperty('transform');overlay.style.removeProperty('transform-origin');}
 if(k===activeKey&&url===activeUrl)return;
 activeKey=k;activeUrl=url;overlay.style.display=url?'block':'none';showImage(overlay,url);
}
const ready=(async()=>{try{const database=await db();for(const r of await all(database))if(r.blob instanceof Blob)remember(r);refresh();}catch(e){loadError=e;}})();
async function ensure(){await ready;if(loadError)throw loadError;return db();}
async function inspect(file){if(!file||!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>25*1024*1024)throw Error('Выберите PNG, JPEG или WebP до 25 МБ');const url=URL.createObjectURL(file);try{const im=new Image();await new Promise((resolve,reject)=>{im.onload=resolve;im.onerror=()=>reject(Error('Не удалось открыть изображение'));im.src=url;});if(!im.naturalWidth||!im.naturalHeight)throw Error('Некорректное изображение');return {width:im.naturalWidth,height:im.naturalHeight};}finally{URL.revokeObjectURL(url);}}
async function set(key,file){if(!key)throw Error('Сцена недоступна');const dimensions=await inspect(file),database=await ensure();const record={key,blob:file,name:file.name||'Фон',...dimensions};await write(database,s=>s.put(record));remember(record);refresh();syncGraphicsUI();return record;}
async function reset(key){const database=await ensure();const legacy=key.startsWith('native:room:')?key.replace(/^native:room:[^:]+:/,'native:'):key;await write(database,s=>{s.delete(key);if(legacy!==key)s.delete(legacy);});forget(key);if(legacy!==key)forget(legacy);refresh();syncGraphicsUI();}
function preview(row){if(!row)return '';if(row.backgroundKey?.startsWith('native:alt:')){const base=row.backgroundKey.slice('native:alt:'.length);return selectedUrl(base,true)||row.bg||'';}if(row.backgroundKey){const url=selectedUrl(row.backgroundKey);if(url)return url;}if(row.id?.startsWith('custom:'))return selectedUrl(row.id)||row.bg||'';const room=roomForArt(row.bg)||(row.id?.startsWith('story:floor:')?row.id.slice(12):row.id);return selectedUrl(nativeKey(row.bg,room))||selectedUrl(nativeKey(row.bg,null))||row.bg||'';}
function editPreview(key,src){return key?.startsWith('native:alt:')?selectedUrl(key.slice('native:alt:'.length),true)||src||'':backgroundUrl(key)||src||'';}
function pick(callback){const input=document.createElement('input');input.type='file';input.accept='image/png,image/jpeg,image/webp';input.style.cssText='position:fixed;left:-10000px;top:0';document.body.append(input);input.onchange=()=>{const f=input.files[0];input.remove();if(f)callback(f);};input.oncancel=()=>input.remove();input.click();}
function toDataURL(blob){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);});}
async function backup(){await ensure();const records=[];for(const r of files.values())records.push({key:r.key,name:r.name,width:r.width,height:r.height,src:await toDataURL(r.blob)});const url=URL.createObjectURL(new Blob([JSON.stringify({format:'algar-beta-backgrounds-v1',records})],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='algar-beta-backgrounds.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);}
function importBackup(done){const input=document.createElement('input');input.type='file';input.accept='.json,application/json';document.body.append(input);input.style.display='none';input.oncancel=()=>input.remove();input.onchange=async()=>{const f=input.files[0];input.remove();if(!f)return;try{if(f.size>150*1024*1024)throw Error('Архив слишком большой');const parsed=JSON.parse(await f.text());if(parsed.format!=='algar-beta-backgrounds-v1'||!Array.isArray(parsed.records)||parsed.records.length>1000)throw Error('Неверный формат архива');const records=[];for(const r of parsed.records){if(typeof r.key!=='string'||r.key.length>1000||!(/^(native:|custom:)/.test(r.key))||typeof r.src!=='string'||!/^data:image\/(jpeg|png|webp);base64,/.test(r.src))throw Error('Некорректный фон');const blob=await (await fetch(r.src)).blob();const dimensions=await inspect(blob);records.push({key:r.key,blob,name:String(r.name||'Фон').slice(0,200),...dimensions});}if(!confirm('Импортировать '+records.length+' фонов? Совпадающие будут заменены.'))return;const database=await ensure();await write(database,s=>{for(const r of records)s.put(r);});for(const r of records)remember(r);refresh();done(null);}catch(e){done(e);}};input.click();}
async function listRecords(){await ensure();return Array.from(files.values());}
async function replaceRecords(records){const database=await ensure();await write(database,s=>{s.clear();for(const r of records)s.put(r);});for(const key of Array.from(files.keys()))forget(key);for(const r of records)remember(r);refresh();syncGraphicsUI();}
window.algarBetaBackgrounds={currentKey,editKey,editPreview,preview,refresh,ready,set,reset,pick,backup,importBackup,record:selectedRecord,listRecords,replaceRecords,inspect,alternative:()=>alternative,automaticArt,setMode};
for(const el of document.querySelectorAll('[data-algar-graphics-toggle]'))el.addEventListener('change',()=>setMode(el.checked));
document.getElementById('alt-menu-upload')?.addEventListener('click',()=>pick(async file=>{try{await set(MENU_ALT,file);syncGraphicsUI();}catch(e){alert(e.message);}}));
document.getElementById('alt-menu-reset')?.addEventListener('click',async()=>{if(!confirm('Убрать альтернативный фон главного меню?'))return;try{await reset(MENU_ALT);syncGraphicsUI();}catch(e){alert(e.message);}});
syncGraphicsUI();ready.then(()=>{syncGraphicsUI();refresh();});
let scheduled=false;function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;refresh();});}
new MutationObserver(schedule).observe(bg,{attributes:true,attributeFilter:['src','hidden','style']});
new MutationObserver(schedule).observe(stage,{attributes:true,attributeFilter:['class']});
new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['hidden']});
document.addEventListener('algar-story-ready',schedule);
setInterval(refresh,200);
})();
