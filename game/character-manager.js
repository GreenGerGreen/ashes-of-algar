/* Shared character library: stable pose IDs, local image storage, and common height reference. */
(()=>{
'use strict';
const KEY='algar.main.characterLibrary.v1',PREFIX='custom:character:';
const cast=window.algarCast;
const IREL_SET=2,ALAN_SET=1;
const alanNames=Object.freeze(['говорит №1','говорит №2','говорит №3','говорит №4','серьёзно говорит №1','серьёзно говорит №2','хмурится, скрестив руки']);
const alanIds=Object.freeze([...([1,2,3,4].map(n=>'alan-talk-'+n+'-v1.webp')),'alan-serious-1-v1.webp','alan-serious-2-v1.webp','alan-crossed-arms-v1.webp'].map(p=>'assets/characters/alan/'+p));
const alanOldMap=[0,1,2,3,4,3,4,1];
const irelBuiltins=Object.freeze(Object.fromEntries([1,2,3,4].map(n=>[PREFIX+'irel-talk-'+n+'-v2',{src:'assets/characters/irel/talk-'+n+'-v2.webp',label:'говорит №'+n}])));
const irelIds=Object.keys(irelBuiltins),rigId=PREFIX+'irel-fifth-rig-v1';
const isCustom=src=>typeof src==='string'&&/^custom:character:[a-z0-9-]{1,80}$/.test(src);
const validPose=src=>isCustom(src)||(typeof src==='string'&&/^assets\/characters\/[a-z0-9-]+\/[a-z0-9-]+\.(?:png|webp|jpg)$/i.test(src));
// Retired Katrin sprites are not selectable. Resolve any old saved references safely.
const katrinLegacyPose=src=>typeof src==='string'&&/^assets\/(?:alternate\/)?characters\/katrin\/(?:pose-[1-4]|beta-standing)\.(?:webp|png|jpg)$/i.test(src);
function effectiveKatrinPose(src){if(!katrinLegacyPose(src))return src||'';const n=/pose-([1-4])\./i.exec(src);return cast.path('katrin',n?([1,7,13,16][Number(n[1])-1]):1);}
function pruneKatrinLibrary(library){
 const r=library.characters.katrin;if(!r)return false;let changed=false;
 for(const src of Object.keys(r.labels||{}))if(katrinLegacyPose(src)){delete r.labels[src];changed=true;}
 for(const key of Object.keys(r.calibration||{}))if(katrinLegacyPose(key.slice(key.indexOf('|')+1))){delete r.calibration[key];changed=true;}
 for(const [p,src] of Object.entries(r.reference||{}))if(katrinLegacyPose(src)){r.reference[p]=effectiveKatrinPose(src);changed=true;}
 return changed;
}
const validID=id=>typeof id==='string'&&/^[a-z0-9-]{1,80}$/.test(id);
const clamp=(v,min,max,def)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):def;
const pack=()=>window.algarBetaBackgrounds?.activePack?.()||'original';
const store=()=>window.algarBetaBackgrounds;
const defaults={scale:100,x:0,y:0};
// One physical frame for calibration, comparisons and dialogue playback.
const referenceMax=220,screenTopHeight=200;
const heightGrid=Object.freeze({aspect:10/9,referenceMax,screenTopHeight,sceneSize:referenceMax/screenTopHeight*100,sceneFloor:100,sceneSizeMax:200});
// All poses use the same fixed crop: the bottom edge of the shared canvas.
function cutMask(){return 'inset(0)';}
function snapFloor(v){v=clamp(v,0,100,100);return v>=98?100:v<=2?0:v;}
function dialogueFrame(row,width,height,target=null,sharedFloor=100,dialogueScale=100){const g=heightGrid,ratio=width>0&&height>0?g.aspect*height/width:.625;let baseSize=clamp(row.actorSize,10,g.sceneSizeMax,g.sceneSize),size=baseSize*clamp(dialogueScale,25,175,100)/100,w=size*ratio,flip=row.side==='right',x=row.actorX??(flip?75:25);if(target){const leftSpace=Math.max(0,target.left-3),rightSpace=Math.max(0,100-target.right-3),onLeft=leftSpace>=rightSpace;if(row.actorX==null){flip=!onLeft;if(row.actorSize==null){size=Math.max(0,Math.min(size,(onLeft?leftSpace:rightSpace)/ratio));w=size*ratio;}x=onLeft?leftSpace-w/2:100-rightSpace+w/2;}}const offset=Number.isFinite(row.actorOffsetY)?row.actorOffsetY:Number.isFinite(row.actorFloor)?row.actorFloor-100:Number.isFinite(row.actorY)?row.actorY+baseSize/2-100:0;// Preserve signed offsets from the shared floor, even beyond the viewport.
const floor=(Number.isFinite(sharedFloor)?sharedFloor:g.sceneFloor)+clamp(offset,-100,100,0);return {size,w,flip,floor,left:x-w/2,top:floor-size};}
const cleanCalibration=v=>({scale:clamp(v?.scale,25,200,100),x:clamp(v?.x,-50,50,0),y:clamp(v?.y,-50,50,0)});
const RESET_VERSION=276;
const empty=()=>({format:'algar-character-library-v1',calibrationReset:0,characters:Object.create(null)});
const cleanPins=v=>({position:v?.position===true,scale:v?.scale===true});
// Use one shared delta/ratio for every pose, respecting the existing calibration limits.
function constrainGroup(target,selectedBase,bases,pins){
 const result=cleanCalibration(target);
 if(pins.position)for(const axis of ['x','y']){
  const lo=Math.max(...bases.map(v=>-50-v[axis])),hi=Math.min(...bases.map(v=>50-v[axis]));
  result[axis]=selectedBase[axis]+clamp(result[axis]-selectedBase[axis],lo,hi,0);
 }
 if(pins.scale){
  const lo=Math.max(...bases.map(v=>25/v.scale)),hi=Math.min(...bases.map(v=>200/v.scale));
  result.scale=selectedBase.scale*clamp(result.scale/selectedBase.scale,lo,hi,1);
 }
 return cleanCalibration(result);
}
function groupCalibration(base,selectedBase,target,pins,selected=false){
 if(selected)return cleanCalibration(target);
 return cleanCalibration({
  x:pins.position?base.x+target.x-selectedBase.x:base.x,
  y:pins.position?base.y+target.y-selectedBase.y:base.y,
  scale:pins.scale?base.scale*(target.scale/selectedBase.scale):base.scale
 });
}
function clean(raw){
 const out=empty();out.calibrationReset=raw?.calibrationReset===RESET_VERSION?RESET_VERSION:0;
 if(raw?.format!==out.format||!raw.characters||typeof raw.characters!=='object')return out;
 for(const [id,c] of Object.entries(raw.characters).slice(0,500)){
  if(!validID(id)||!c||typeof c!=='object')continue;
  const r={description:typeof c.description==='string'?c.description.slice(0,16000):'',notes:typeof c.notes==='string'?c.notes.slice(0,16000):'',name:typeof c.name==='string'?c.name.trim().slice(0,100):'',poses:[],labels:Object.create(null),calibration:Object.create(null),reference:Object.create(null),calibrationPins:Object.create(null),irelReset:c.irelReset===true,irelSet:c.irelSet===IREL_SET?IREL_SET:0,alanSet:c.alanSet===ALAN_SET?ALAN_SET:0,rigSource:validPose(c.rigSource)&&c.rigSource!==rigId?c.rigSource:''};
  for(const [p,v] of Object.entries(c.calibrationPins||{}))if(validID(p))r.calibrationPins[p]=cleanPins(v);
  for(const [p,src] of Object.entries(c.reference||{}))if(validID(p)&&validPose(src))r.reference[p]=src;
  if(Array.isArray(c.poses))r.poses=[...new Set(c.poses.filter(isCustom))].slice(0,1000);
  for(const [src,v] of Object.entries(c.labels||{}))if(validPose(src)&&typeof v==='string')r.labels[src]=v.trim().slice(0,100);
  for(const [k,v] of Object.entries(c.calibration||{})){const pos=k.indexOf('|'),p=k.slice(0,pos),src=k.slice(pos+1);if(pos>0&&validID(p)&&validPose(src))r.calibration[k]=cleanCalibration(v);}
  out.characters[id]=r;
 }
 return out;
}
let data=empty();try{data=clean(JSON.parse(localStorage.getItem(KEY)||'null'));}catch{}
// Replace the previous Irel library once, including local metadata; keep other heroes intact.
function resetIrelLibrary(){const r=data.characters.irel;if(!r||r.irelSet===IREL_SET)return false;r.poses=[];r.labels=Object.create(null);r.calibration=Object.create(null);r.reference=Object.create(null);r.irelReset=true;r.irelSet=IREL_SET;r.rigSource='';return true;}
function resetAlanLibrary(){const r=data.characters.alan;if(!r||r.alanSet===ALAN_SET)return false;r.poses=[];r.labels=Object.create(null);r.calibration=Object.create(null);r.reference=Object.create(null);r.alanSet=ALAN_SET;return true;}
const record=id=>data.characters[id]||(data.characters[id]={name:'',poses:[],labels:Object.create(null),calibration:Object.create(null),reference:Object.create(null),calibrationPins:Object.create(null),...(id==='irel'?{irelReset:true,irelSet:IREL_SET}:id==='alan'?{alanSet:ALAN_SET}:{})});
function save(){try{localStorage.setItem(KEY,JSON.stringify(data));return true;}catch(e){alert('Не удалось сохранить карточку персонажа: '+e.message);return false;}}
// One-time neutral calibration reset. Keep all pose IDs, labels, images, references and pins.
function resetAllCalibrations(library){
 if(library.calibrationReset===RESET_VERSION)return false;
 for(const r of Object.values(library.characters))r.calibration=Object.create(null);
 library.calibrationReset=RESET_VERSION;return true;
}
const resetPending=data.calibrationReset!==RESET_VERSION;
if(resetPending){
 try{
  const backup=Object.fromEntries(Object.entries(data.characters).filter(([,r])=>Object.keys(r.calibration).length).map(([id,r])=>[id,r.calibration]));
  if(Object.keys(backup).length&&!localStorage.getItem(KEY+'.calibration-before-276'))localStorage.setItem(KEY+'.calibration-before-276',JSON.stringify(backup));
 }catch(e){console.warn('Calibration backup unavailable:',e);}
}
const migrated=[resetIrelLibrary(),resetAlanLibrary(),resetAllCalibrations(data),pruneKatrinLibrary(data)].some(Boolean);
if(migrated){try{localStorage.setItem(KEY,JSON.stringify(data));}catch(e){console.warn('Character library migration:',e);}}
function exportData(){return JSON.parse(JSON.stringify(data));}
function importData(raw){const old=data;data=clean(raw);resetIrelLibrary();resetAlanLibrary();pruneKatrinLibrary(data);data.calibrationReset=RESET_VERSION;if(!save()){data=old;throw Error('Не удалось сохранить библиотеку персонажей');}window.dispatchEvent(new Event('algar:character-library-change'));}
function merge(base){
 const map=new Map(base.map(c=>[c.id,{...c,poses:[...(c.poses||[])]}]));
 for(const {id,name,poses} of cast.characters){
  const c=map.get(id)||{id,poses:[]};
  c.name=name;
  c.poses=id==='irel'?irelPoses():id==='alan'?alanPoses():[...new Set([...poses,...c.poses])];
  map.set(id,c);
 }
 for(const [id,r] of Object.entries(data.characters)){
  const c=map.get(id)||{id,name:id,poses:[]};
  if(r.name)c.name=r.name;
  if(id!=='alan'&&id!=='irel')c.poses=[...new Set([...c.poses,...r.poses])];
  const ref=r.reference?.[pack()];
  if(ref&&c.poses.includes(ref))c.poses=[ref,...c.poses.filter(src=>src!==ref)];
  map.set(id,c);
 }
 return [...map.values()].map(c=>c.id==='katrin'?{...c,poses:c.poses.filter(src=>!katrinLegacyPose(src))}:c);
}
const names={'beta-standing':'Стоит','neutral-full':'Нейтральная, в полный рост','skeptic':'Скепсис','glasses':'Поправляет очки','smirk':'Ухмылка','annoyed':'Раздражение','tired':'Усталость','pleased':'Довольна','plea':'Просьба','welcome':'Приветствие','serious':'Серьёзность','thoughtful':'Задумчивость','welcome-full':'Приветствие, в полный рост'};
function label(id,src){if(id==='alan'&&alanIds.includes(src))return data.characters.alan?.labels[src]||alanNames[alanIds.indexOf(src)];const value=data.characters[id]?.labels[src];if(value)return value;if(cast.labels.has(src))return cast.labels.get(src);if(id==='irel'&&src===rigId)return 'говорит №5 · копия';if(id==='irel'&&irelBuiltins[src])return irelBuiltins[src].label;if(!src)return 'Без позы';const stem=src.split('/').pop().replace(/\.[^.]+$/,'');return window.algarAlternateAssets?.poseLabel(src)||names[stem]||(isCustom(src)?'Новая поза':stem);}
function calibration(id,src){const r=data.characters[id]?.calibration;return r?.[pack()+'|'+src]||(isCustom(src)?r?.['original|'+src]:null)||cast.calibration(id,src)||defaults;}
function transform(id,src){const c=calibration(id,src);return 'translate('+c.x+'%,'+c.y+'%) scale('+(c.scale/100)+')';}
// Dialogue playback anchors the visible sprite to the common floor.
// The manager's Y calibration remains stored; on-stage vertical offsets
// are controlled by the dialogue/line rather than a second center-based shift.
const spriteBottomCache=new Map();
function bottomFraction(src,img){
 const known=cast.bottomFraction?.(src);if(Number.isFinite(known))return known;
 if(!img?.complete||!img.naturalWidth||!img.naturalHeight)return 0;
 const key=img.currentSrc||img.src;if(spriteBottomCache.has(key))return spriteBottomCache.get(key);
 let bottom=0;
 try{
  const c=document.createElement('canvas'),h=Math.min(384,img.naturalHeight),w=Math.max(1,Math.round(img.naturalWidth*h/img.naturalHeight));c.width=w;c.height=h;
  const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,w,h);const pixels=ctx.getImageData(0,0,w,h).data;
  outer:for(let y=h-1;y>=0;y--)for(let x=0;x<w;x++)if(pixels[(y*w+x)*4+3]>=32){bottom=(h-1-y)/h;break outer;}
 }catch{}
 spriteBottomCache.set(key,bottom);return bottom;
}
function floorArtGeometry(c,w,h,aspect,bottom){
 const fraction=w>0&&h>0&&aspect>0?Math.min(1,w/(h*aspect)):1;
 const scale=c.scale/100,dy=100*fraction*Math.max(0,Math.min(1,bottom))*scale;
 return {scale,x:c.x,y:dy};
}
function dialogueTransform(id,src,w,h,img=null){
 const c=calibration(id,src),stored=store()?.record?.(src);
 const aspect=cast.aspect(src)??(stored?.width>0&&stored?.height>0?stored.width/stored.height:img?.naturalWidth&&img?.naturalHeight?img.naturalWidth/img.naturalHeight:0);
 const a=floorArtGeometry(c,w,h,aspect,bottomFraction(src,img));
 return 'translate('+a.x+'%,'+a.y+'%) scale('+a.scale+')';
}
function irelPoses(){const r=data.characters.irel;const poses=[...new Set([...irelIds,...cast.characters.find(c=>c.id==='irel').poses,...(r?.irelSet===IREL_SET?r.poses:[]).filter(src=>src!==rigId&&!/^custom:character:irel-(?:standard|talk-[1-4])-v1$/.test(src)&&!!source(src))])];const ref=r?.reference?.[pack()]||r?.reference?.original;const ordered=ref&&poses.includes(ref)?[ref,...poses.filter(p=>p!==ref)]:poses;return ordered;}
function alanPoses(){const r=data.characters.alan;const poses=[...new Set([...alanIds,...cast.characters.find(c=>c.id==='alan').poses,...(r?.alanSet===ALAN_SET?r.poses:[]).filter(src=>!!source(src))])];const ref=r?.reference?.[pack()];return ref&&poses.includes(ref)?[ref,...poses.filter(p=>p!==ref)]:poses;}
function effectiveAlanPose(src,available=alanPoses()){if(!src)return '';if(available.includes(src))return src;const old=/\/pose-([1-7])\.webp$/i.exec(src);let n=old?alanOldMap[Number(old[1])]:/think|angry|facepalm|downcast/.test(src)?3:/documents|watch/.test(src)?4:/talk|laugh/.test(src)?2:1;return alanIds[n-1]||alanIds[0];}
function standardIrelId(){return irelPoses()[0]||irelIds[0];}
function effectiveIrelPose(src,available=irelPoses()){if(!src)return '';if(src===rigId)return available.includes(irelIds[0])?irelIds[0]:available[0]||'';if(available.includes(src))return src;const old=/^custom:character:irel-talk-([1-4])-v1$/.exec(src);const replacement=old?irelIds[Number(old[1])-1]:null;return replacement&&available.includes(replacement)?replacement:available[0]||'';}
function standardIrelSource(){return source(standardIrelId())||'';}
function showStandardIrel(img){if(!img)return;const url=standardIrelSource();if(url){if(img.getAttribute('src')!==url)img.setAttribute('src',url);}else if(img.hasAttribute('src'))img.removeAttribute('src');}
function source(src){if(katrinLegacyPose(src))src=effectiveKatrinPose(src);if(cast.labels.has(src))return src+(src===cast.path('katrin',17)?'?v=371':src===cast.path('alan',20)?'?v=359':src===cast.path('irel',17)?'?v=345':'?v=293');if(!src)return '';if(alanIds.includes(src))return src+'?v=254';if(/^assets\/(?:alternate\/)?characters\/alan\//.test(src)){const mapped=effectiveAlanPose(src);return alanIds.includes(mapped)?mapped+'?v=254':mapped;}if(src===rigId)return source(irelIds[0]);if(isCustom(src))return irelBuiltins[src]?.src||store()?.assetUrl?.(src)||'';return window.algarAlternateAssets?.preview(src)||src;}
function preview(img,src){const url=source(src);if(url){img.src=url;if(!isCustom(src)&&url!==src)img.onerror=()=>{img.onerror=null;img.src=src;};}else img.removeAttribute('src');}
const style=document.createElement('style');style.textContent=`
#algar-character-manager{display:flex;flex-direction:column;min-height:0;flex:1;gap:7px;overflow:hidden}
#algar-character-manager header{flex:none;padding:2px 3px;gap:6px}
#algar-character-manager .acm-main{display:grid;grid-template-columns:minmax(118px,26%) minmax(0,1fr);gap:10px;overflow:auto;min-height:0;flex:1;touch-action:pan-y}
#algar-character-manager .acm-list,#algar-character-manager .acm-card{min-width:0;display:flex;flex-direction:column;gap:6px}
#algar-character-manager .acm-list button{text-align:left}
#algar-character-manager button[aria-pressed=true]{border-color:#e5ca86;background:#785b32}
#algar-character-manager .acm-title{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap}
#algar-character-manager .acm-poses{display:flex;gap:5px;flex-wrap:wrap;max-height:110px;overflow:auto;align-content:start}
#algar-character-manager .acm-poses button{flex:none;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#algar-character-manager .acm-preview{width:min(100%,390px);align-self:center;position:relative;aspect-ratio:10/9;overflow:hidden;background:#15191f;border:1px solid #ad8c57;box-sizing:border-box;touch-action:none}
#algar-character-manager .acm-preview img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;transform-origin:center;pointer-events:none}
#algar-character-manager .acm-comparison{position:absolute;inset:0;pointer-events:none;opacity:.34}
#algar-character-manager .acm-comparison-left{transform:translateX(-50%)}
#algar-character-manager .acm-comparison-right{transform:translateX(50%)}
#algar-character-manager .acm-preview>.acm-active-pose{position:absolute;inset:0;z-index:1;pointer-events:none}
#algar-character-manager .acm-cut{position:absolute;left:0;right:0;bottom:0;height:0;z-index:4;border-bottom:2px solid #ff6962;pointer-events:none}
#algar-character-manager .acm-cut span{position:absolute;left:50%;bottom:3px;transform:translateX(-50%);white-space:nowrap;background:#8b342f;color:#fff;font:10px system-ui;padding:2px 6px;border-radius:4px;pointer-events:none}
#algar-character-manager .acm-reference-pose{position:absolute;inset:0;z-index:2;opacity:.1;pointer-events:none;overflow:hidden}
#algar-character-manager .acm-grid{position:absolute;inset:0;pointer-events:none;z-index:3}
#algar-character-manager .acm-comparison-controls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;width:min(100%,390px);align-self:center}
#algar-character-manager .acm-comparison-controls label{min-width:0;display:flex;flex-direction:column;gap:3px;margin:0;font-size:11px}
#algar-character-manager .acm-comparison-controls select{width:100%;min-width:0;color:#000!important;background:#fff!important}
#algar-character-manager .acm-line{position:absolute;left:0;right:0;border-top:1px solid #c9e6ef55;color:#d9f4f4;font:10px system-ui}
#algar-character-manager .acm-line span{position:absolute;left:4px;top:-7px;text-shadow:0 1px 3px #000;background:#172027aa;padding:0 2px}
#algar-character-manager .acm-axis{position:absolute;top:0;bottom:0;left:50%;border-left:1px dashed #e2c47caa}
#algar-character-manager .acm-control{display:grid;grid-template-columns:78px minmax(0,1fr) 44px 30px;align-items:center;gap:5px}
#algar-character-manager .acm-position-head{display:flex;align-items:center;justify-content:space-between;gap:6px;width:min(100%,390px);align-self:center}
#algar-character-manager .acm-pin{display:grid;place-items:center;box-sizing:border-box;width:30px;height:30px;min-width:30px;padding:3px!important;touch-action:manipulation}
#algar-character-manager .acm-pin svg{width:20px;height:20px;display:block;transform:rotate(32deg)}
#algar-character-manager .acm-pin[aria-pressed=true]{border-color:#a5d294!important;background:#4b5c3c!important;color:#e3ffd3!important;box-shadow:0 0 7px #9ac98155}
#algar-character-manager .acm-group-status{min-height:1em;font-size:11px;text-align:center}
#algar-character-manager input{color:#000!important;background:#fff!important}
#algar-character-manager input[type=range]{accent-color:#c4a46b;background:transparent!important}
#algar-character-manager small{color:#d7c6a9}
#algar-character-manager .acm-label{display:flex;gap:5px;align-items:center}
#algar-character-manager .acm-label input{min-width:0;flex:1}
#algar-character-manager .acm-caption{text-align:center;font-weight:600;min-height:1em}
#algar-character-manager .acm-empty{padding:10px;color:#d7c6a9}
#algar-character-manager .acm-close{font-size:22px;line-height:1}
#ae-dialogue-window .ae-pose-grid button:has(.acm-pose-label){width:66px;height:86px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;overflow:hidden}
#ae-dialogue-window .ae-pose-grid button:has(.acm-pose-label) img{height:58px;min-height:0;object-fit:contain}
#ae-dialogue-window .ae-pose-grid .acm-pose-label{display:block;width:100%;font-size:9px;line-height:1.1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
`;document.head.append(style);
const el=(tag,cls='',text='')=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
const button=(text,fn,cls='')=>{const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;};
let host=null,provider=null,selected='',selectedPose='';
const comparisonChoices=new Map();
function comparisonPose(c){if(c?.id==='irel')return standardIrelId();const ref=c&&data.characters[c.id]?.reference?.[pack()];return (ref&&c.poses.includes(ref)?ref:'')||c?.poses.find(src=>/\/(?:beta-standing|neutral-full|welcome-full)\.(?:webp|png|jpg)$/i.test(src))||c?.poses[0]||'';}
function comparisonControls(stage,chars,id){
 const available=chars.filter(c=>c.id!==id&&c.poses?.some(src=>!!source(src)));
 const preferred=['irel','kelt','katrin','alan'];
 available.sort((a,b)=>(preferred.includes(a.id)?preferred.indexOf(a.id):preferred.length)-(preferred.includes(b.id)?preferred.indexOf(b.id):preferred.length));
 const previous=comparisonChoices.get(id);
 const choices=(previous||[available[0]?.id||'',available[1]?.id||'']).map(value=>available.some(c=>c.id===value)?value:'');
 if(choices[0]&&choices[0]===choices[1])choices[1]='';
 const layers=['left','right'].map(side=>{const layer=el('div','acm-comparison acm-comparison-'+side);layer.setAttribute('aria-hidden','true');stage.append(layer);return layer;});
 const controls=el('div','acm-comparison-controls'),selects=[];
 for(let i=0;i<2;i++){
  const labelNode=el('label','',i===0?'Слева · сравнение':'Справа · сравнение'),select=el('select');select.setAttribute('aria-label',i===0?'Персонаж для сравнения слева':'Персонаж для сравнения справа');labelNode.append(select);controls.append(labelNode);selects.push(select);
  select.onchange=()=>{choices[i]=select.value;comparisonChoices.set(id,[...choices]);paint();};
 }
 function paint(){
  for(let i=0;i<2;i++){
   const select=selects[i];select.replaceChildren(new Option('Не показывать',''),...available.filter(c=>c.id!==choices[1-i]).map(c=>new Option(c.name,c.id)));select.value=choices[i];
   const character=available.find(c=>c.id===choices[i]),src=comparisonPose(character),layer=layers[i];layer.replaceChildren();
   if(!src)continue;
   const img=el('img');img.alt='';img.decoding='async';preview(img,src);img.style.transform=transform(character.id,src);layer.style.clipPath=cutMask();layer.append(img);
  }
 }
 paint();return controls;
}
function open(container,characters){return false; // MAIN: no character editor.
host=container;provider=characters;host.hidden=false;draw();store()?.ready.then(()=>{if(host===container&&!host.hidden&&host.querySelector('#algar-character-manager'))draw();}).catch(()=>{});}
const canonPath=id=>'assets/canon/'+id+'.jpeg?v=347';
function showCanon(current){
 const id=current.id,profile=window.algarCanon?.profiles?.[id],r=record(id);
 const box=el('dialog'),top=el('div'),body=el('div'),form=el('div');
 box.setAttribute('aria-label','Канон и заметки');
 box.style.cssText='background:#fffaf1;color:#151310;width:min(1050px,94vw);max-height:90dvh;padding:16px;overflow:auto;border:2px solid #a88149;border-radius:12px;font:16px/1.4 system-ui;touch-action:pan-y pinch-zoom';
 top.style.cssText='display:flex;justify-content:space-between;align-items:center;position:sticky;top:-16px;background:#fffaf1;color:black;padding:6px;z-index:1';
 const close=button('×',()=>box.close()); close.setAttribute('aria-label','Закрыть');close.style.cssText='font-size:26px;width:44px';
 top.append(el('strong','',current.name),close);
 body.style.cssText='display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start';
 form.style.cssText='flex:1 1 310px;min-width:0';
 const link=(text,path)=>{const a=el('a','',text);a.href=path;a.target='_blank';a.rel='noopener';a.style.color='#65420b';return a;};
 if(profile){
  const a=link('',canonPath(id)),img=el('img');img.src=a.href;img.alt='Открыть оригинал · '+current.name;
  a.style.cssText='flex:1 1 330px;min-width:0';img.style.cssText='width:100%;height:auto;display:block';a.append(img,document.createTextNode('Открыть оригинал'));body.append(a);
  form.append(el('strong','',profile[0]),el('p','',profile[1]),el('p','',profile[2]));
 }
 const details=el('details');details.append(el('summary','','Общие пометки по отрисовке'));
 for(const rule of window.algarCanon.rules)details.append(el('p','',rule));
 form.append(details,link('Документ по всем персонажам','CANON.md'));
 const fields={};
 for(const [key,label] of [['description','Моё описание'],['notes','Мои пометки']]){
  const group=el('label','',label),input=el('textarea');group.style.cssText='display:block;margin:12px 0 4px;color:black';
  input.style.cssText='display:block;box-sizing:border-box;width:100%;padding:8px;background:white;color:black;border:1px solid #886d4a;font:16px system-ui;user-select:text;touch-action:auto';
  input.rows=4;input.maxLength=16000;input.value=r[key]||'';input.onkeydown=e=>e.stopPropagation();fields[key]=input;group.append(input);form.append(group);
 }
 const status=el('p','','Заметки хранятся на этом устройстве и входят в экспорт библиотеки персонажей.');status.setAttribute('role','status');
 const saveButton=button('Сохранить заметки',()=>{
  const before=[r.description,r.notes];r.description=fields.description.value;r.notes=fields.notes.value;
  if(save())status.textContent='Заметки сохранены.';else {[r.description,r.notes]=before;status.textContent='Не удалось записать изменения.';}
 });
 const download=button('Скачать .md',()=>{
  const text=['# '+current.name,...(profile||[]),'## Моё описание',fields.description.value,'## Мои пометки',fields.notes.value,...window.algarCanon.rules].join('\n\n');
  const url=URL.createObjectURL(new Blob([text],{type:'text/markdown;charset=utf-8'})),a=el('a');a.href=url;a.download=id+'-notes.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
 });
 for(const b of [close,saveButton,download])b.style.cssText+=';padding:8px;background:#eee1c8;color:black;border:1px solid #95734b;border-radius:6px;margin:3px';
 form.append(saveButton,download,status);body.append(form);box.append(top,body);document.body.append(box);box.onclose=()=>box.remove();box.showModal();
}
function draw(){
 if(!host||host.hidden)return;
 const chars=provider?.()||[];
 if(!chars.some(c=>c.id===selected)){selected=chars.find(c=>c.id==='irel')?.id||chars[0]?.id||'';selectedPose='';}
 const current=chars.find(c=>c.id===selected);
 if(!current?.poses.includes(selectedPose))selectedPose=current?.poses[0]||'';
 const root=el('section');root.id='algar-character-manager';
 const head=el('header');head.append(el('strong','','Менеджер персонажей'),el('small','',store()?.packName?.()||''),button('×',()=>{host.hidden=true;},'acm-close'));root.append(head);
 const main=el('div','acm-main'),list=el('div','acm-list'),card=el('div','acm-card');main.append(list,card);root.append(main);host.replaceChildren(root);
 list.append(button('+ Персонаж',()=>{const name=prompt('Имя персонажа');if(!name?.trim())return;const id='hero-'+crypto.randomUUID();record(id).name=name.trim().slice(0,100);if(save()){selected=id;selectedPose='';draw();}}));
 for(const c of chars){const b=button(c.name,()=>{selected=c.id;selectedPose='';draw();});b.setAttribute('aria-pressed',String(c.id===selected));list.append(b);}
 if(!current){card.append(el('p','acm-empty','Добавьте персонажа.'));return;}
 const addPose=(name,standard=false)=>{const id=current.id,active=pack();if(!name?.trim())return;store()?.pick(async file=>{try{const src=PREFIX+crypto.randomUUID();await store().set(src,file);const r=record(id);r.poses.push(src);r.labels[src]=name.trim().slice(0,100);if(standard){r.reference||=Object.create(null);r.reference[active]=src;if(id==='irel'){r.reference.original=src;r.irelReset=true;}}if(!save())return;window.dispatchEvent(new Event('algar:character-library-change'));if(host&&!host.hidden&&host.querySelector('#algar-character-manager')){selected=id;selectedPose=src;draw();}}catch(e){alert(e.message||'Не удалось добавить изображение');}});};
 const title=el('div','acm-title');title.append(el('strong','',current.name),button('+ Добавить позу / эмоцию',()=>addPose(prompt('Подпись позы / эмоции'))),button('Загрузить стандартную',()=>addPose('Стандартная',true)));title.append(button('Канон и заметки',()=>showCanon(current)));card.append(title);
 const poses=el('div','acm-poses');for(const src of current.poses){const b=button(label(current.id,src),()=>{const scroll=poses.scrollTop;selectedPose=src;draw();host.querySelector('.acm-poses').scrollTop=scroll;});if(src===current.poses[0]){b.title='Первая поза — эталон для сравнения';b.textContent='☆ '+b.textContent;}b.setAttribute('aria-pressed',String(src===selectedPose));poses.append(b);}card.append(poses);
 if(!selectedPose && window.algarCanon?.profiles?.[current.id]){
  // Reference sheets belong in the manager, never on the dialogue stage.
  const preview=button('',()=>showCanon(current)),img=el('img');
  img.alt='Канон · '+current.name;
  img.src=canonPath(current.id);
  img.style.cssText='display:block;max-width:100%;max-height:58dvh;margin:auto';
  preview.append(img);
  card.append(preview);
  return;
 }
 if(!selectedPose){card.append(el('p','acm-empty','Загрузите изображение персонажа с прозрачным фоном.'));return;}
 const id=current.id,src=selectedPose,activePack=pack(),settings=cleanCalibration(calibration(id,src));
 const allPoses=[...new Set(current.poses.filter(validPose))];if(!allPoses.includes(src))allPoses.push(src);
 const pins=cleanPins(data.characters[id]?.calibrationPins?.[activePack]);
 let baseline=new Map(allPoses.map(p=>[p,cleanCalibration(calibration(id,p))]));
 const selectedBase=()=>baseline.get(src);
 const pending=p=>groupCalibration(baseline.get(p)||cleanCalibration(calibration(id,p)),selectedBase(),settings,pins,p===src);
 const constrain=()=>Object.assign(settings,constrainGroup(settings,selectedBase(),[...baseline.values()],pins));
 const groupStatus=el('small','acm-group-status');
 const pinButton=(kind,label)=>{const b=button('',()=>{},'acm-pin');b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3h8v3l-1.6 1.6v4.1l3.6 3.5V17H6v-1.8l3.6-3.5V7.6L8 6V3Z" fill="currentColor" fill-opacity=".2"/><path d="M12 17v5"/></svg>';b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(pins[kind]));b.onclick=()=>{
  const r=record(id),saved=r.calibrationPins||(r.calibrationPins=Object.create(null)),previous=saved[activePack];pins[kind]=!pins[kind];saved[activePack]={...pins};
  if(!save()){pins[kind]=!pins[kind];if(previous)saved[activePack]=previous;else delete saved[activePack];}
  b.setAttribute('aria-pressed',String(pins[kind]));showGroupStatus();
 };return b;};
 const showGroupStatus=()=>{groupStatus.textContent=pins.position||pins.scale?'Все позы ('+allPoses.length+'): '+[pins.position?'положение':'',pins.scale?'масштаб':''].filter(Boolean).join(' и ')+' · относительное изменение':'Редактируется только выбранная поза';};
 const positionHead=el('div','acm-position-head');positionHead.append(el('strong','','Положение на ростомере'),pinButton('position','Перемещать все позы этого персонажа вместе'));
 showGroupStatus();
 const stage=el('div','acm-preview'),img=el('img'),mask=el('div','acm-active-pose');const comparisons=comparisonControls(stage,chars,id);img.alt='';img.decoding='async';preview(img,src);mask.append(img);stage.append(mask);
 // The first listed pose is a read-only visual reference in this graphics pack.
 const referenceSrc=current.poses[0];let referenceImage=null;if(referenceSrc&&referenceSrc!==src){const ghost=el('div','acm-reference-pose');referenceImage=el('img');ghost.setAttribute('aria-hidden','true');ghost.style.clipPath=cutMask();referenceImage.alt='';referenceImage.decoding='async';preview(referenceImage,referenceSrc);referenceImage.style.transform=transform(id,referenceSrc);ghost.append(referenceImage);stage.append(ghost);}
 const grid=el('div','acm-grid');for(const h of [0,20,40,60,80,100,120,140,160,170,180,190,200,210,220]){const line=el('div','acm-line');line.style.top=((1-h/heightGrid.referenceMax)*100)+'%';if(h===0)line.style.top='calc(100% - 1px)';if(h>=160&&h<=200){line.append(el('span','',h+' см'));line.style.borderColor='#c9e6ef99';}grid.append(line);}grid.append(el('div','acm-axis'));stage.append(grid);const cutLine=el('div','acm-cut');cutLine.append(el('span','','Общая нижняя граница'));stage.append(cutLine);
 const caption=el('div','acm-caption',label(id,src));card.append(comparisons,positionHead,stage,caption,groupStatus);if(referenceSrc&&referenceSrc!==src){const hint=el('small','','Эталон: '+label(id,referenceSrc)+' · 10%');hint.style.textAlign='center';card.append(hint);}
 const labelRow=el('div','acm-label'),labelInput=el('input');labelInput.type='text';labelInput.maxLength=100;labelInput.value=label(id,src);labelInput.setAttribute('aria-label','Подпись позы / эмоции');const saveLabel=()=>{const v=labelInput.value.trim();if(!v)return;record(id).labels[src]=v;if(save())draw();};labelRow.append(labelInput,button('✓',saveLabel));labelInput.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();saveLabel();}};card.append(labelRow);

 const cssTransform=c=>'translate('+c.x+'%,'+c.y+'%) scale('+(c.scale/100)+')';
 const paint=()=>{img.style.transform=cssTransform(settings);mask.style.clipPath=cutMask();if(referenceImage)referenceImage.style.transform=cssTransform(pending(referenceSrc));};
 const commit=()=>{
  constrain();
  const next=new Map(allPoses.map(p=>[p,pending(p)])),r=record(id),changed=[];
  for(const [p,c] of next){const prev=baseline.get(p);if(['x','y','scale'].some(k=>Math.abs(c[k]-prev[k])>1e-8)){const k=activePack+'|'+p;changed.push([k,r.calibration[k],Object.hasOwn(r.calibration,k)]);r.calibration[k]=c;}}
  if(changed.length&&!save()){for(const [k,v,existed] of changed){if(existed)r.calibration[k]=v;else delete r.calibration[k];}Object.assign(settings,selectedBase());sync();return;}
  baseline=next;Object.assign(settings,selectedBase());sync();
 };
 const valueText=v=>Number(v.toFixed(2))+'%';
 const controls={};for(const [key,name,min,max] of [['scale','Масштаб',25,200],['x','Влево / вправо',-50,50],['y','Вверх / вниз',-50,50]]){const row=el('div','acm-control'),input=el('input'),out=el('output');input.type='range';input.min=min;input.max=max;input.step=1;input.value=settings[key];input.setAttribute('aria-label',name);out.textContent=valueText(settings[key]);controls[key]=[input,out];input.oninput=()=>{settings[key]=Number(input.value);sync();};input.onchange=commit;row.append(el('span','',name),input,out);if(key==='scale')row.append(pinButton('scale','Масштабировать все позы этого персонажа вместе'));card.append(row);}
 const sync=()=>{constrain();for(const k of Object.keys(controls)){controls[k][0].value=settings[k];controls[k][1].textContent=valueText(settings[k]);}paint();};

 let drag=null;stage.onpointerdown=e=>{e.preventDefault();stage.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,bx:settings.x,by:settings.y};};stage.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const r=stage.getBoundingClientRect();settings.x=clamp(Math.round(drag.bx+(e.clientX-drag.x)*100/r.width),-50,50,0);settings.y=clamp(Math.round(drag.by+(e.clientY-drag.y)*100/r.height),-50,50,0);sync();};stage.onpointerup=stage.onpointercancel=e=>{if(drag?.id===e.pointerId){drag=null;commit();}};
 card.append(button('Сбросить положение и размер',()=>{Object.assign(settings,cast.calibration(id,src)||defaults);sync();commit();}));card.append(el('small','','Булавка положения связывает перемещение всех поз, булавка масштаба — их пропорциональный размер. Без булавок редактируется одна поза. Эталон показан с непрозрачностью 10% и перемещается вместе с остальными только при включённой булавке. Общая сетка и нижняя граница не меняются.'));paint();
}
window.algarCharacterManager={open,merge,label,calibration,transform,dialogueTransform,source,isCustom,validPose,exportData,importData,heightGrid,dialogueFrame,cutMask,snapFloor,standardIrelSource,showStandardIrel,effectiveIrelPose,effectiveAlanPose,effectiveKatrinPose,isRigPose:()=>false};
store()?.ready.then(()=>window.dispatchEvent(new Event('algar:character-library-change'))).catch(()=>{});
})();