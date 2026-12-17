/* BETA-04: local visual editor. No writes to game saves or repository. */
(()=>{
'use strict';
const root=document.getElementById('prologue'),nav=document.getElementById('p-nav'),bg=document.getElementById('p-bg');
if(!root||!nav||!bg)return;
const STORAGE='algar.beta.sceneEditor.v2',FORMAT='algar-beta-scene-editor-v2';
const bridge=()=>window.algarBetaEditorBridge;
const state=()=>bridge()?.scene()||{id:bg.getAttribute('src')||'unknown',mode:'unknown',busy:false,dialogue:''};
const sceneKey=()=>{const s=state();return s.id+'|'+s.mode;};
const TEST_SCENE='custom:interaction-test',TEST_ART_PATH='assets/locations/interaction-test-hall.webp',TEST_ART=TEST_ART_PATH+'?v=328';
const isTestScene=id=>/^custom:interaction-test(?:-\d+)?$/.test(id||'');
const inTestScene=()=>isTestScene(bridge()?.checkpoint?.());
const checkpointKey=()=>{const s=state(),k=bridge()?.checkpoint?.();return k?.startsWith('custom:')?k:s.room==='vestibule'&&s.mode==='committee'?'story:floor:vestibule':k;};
const routeTravel=id=>{if(typeof id!=='string'||!id)return false;if(inTestScene()&&!isTestScene(id))return false;if(window.algarSceneCatalog?.archived(id))return false;if(id.startsWith('runtime:'))return window.algarSceneCatalog?.current()===id;if(id.startsWith('custom:'))return bridge()?.customScene?.(id,data[id]);if(bridge()?.customActive?.())bridge()?.exitCustom?.();if(id.startsWith('story:floor:'))return !!bridge()?.travel(id.slice('story:floor:'.length));if(id.startsWith('story:')){try{window.algarStoryJump(id.slice(6));return true;}catch(err){console.error(err);return false;}}return bridge()?.travel(id);};
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k), clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const dictionary=()=>Object.create(null);
const types=[["arrow","Переход сцен"],["hidden","Обнаружение скрытого"],["switch","Слайдер"],["chat","Диалог"],["hand","Действие"],["power","Кнопка"],["eye","Осмотр"]];
const specs=[['x','Смещение X, %',-100,100,0,.1],['y','Смещение Y, %',-100,100,0,.1],['scale','Размер, %',10,300,100,1],['rotation','Поворот, °',-180,180,0,1],['opacity','Прозрачность, %',0,100,100,1],['brightness','Яркость, %',0,200,100,1],['mirror','Отражение',0,1,0,1],['width','Ширина, % (0 — исходная)',0,100,0,.5],['height','Высота, % (0 — исходная)',0,100,0,.5],['glow','Свечение, %',0,100,0,1]];
function validImage(s){return typeof s==='string'&&(s.startsWith('assets/locations/')||s.startsWith('assets/alternate/locations/')||s.startsWith('assets/characters/')||(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s)&&s.length<=12000000));}
function normalizeArrowShape(shape){if(shape==='twist-right')return 'depth-right';if(shape==='twist-left')return 'depth-left';return ['straight','depth','depth-right','depth-left','portal'].includes(shape)?shape:null;}
const transitionTypes=[['auto','Автоматически'],['original','Исходный / сюжетный'],['cinema','Кинематографический'],['ripple','Магическая рябь'],['walk','Мягкое приближение'],['zoom-in-dissolve','Приближение · растворение'],['zoom-out-dissolve','Отдаление · растворение'],['mist','Дымка'],['instant','Без дополнительного эффекта']];
function cleanEffect(v){
 if(!v||typeof v!=='object'||!transitionTypes.some(([id])=>id===v.type))return null;
 const result={type:v.type};
 if(Number.isFinite(v.duration))result.duration=clamp(v.duration,200,1800);
 if(Number.isFinite(v.intensity))result.intensity=clamp(v.intensity,0,100);
 return result;
}
const defaultTransitionKey='@transition:default';
function dialogueRowPlayable(r){return !!r&&(r.magicOnly?true:r.rowType==='choices'?!!r.choices?.some(o=>o.text?.trim()):!!r.text?.trim()||!!r.choices?.some(o=>o.text?.trim()));}
function separateChoiceRows(rows){
 const out=[];
 for(const r of rows||[]){
  if(r.rowType==='choices'||!r.choices?.length){out.push(r);continue;}
  const {choices,noPrevious,...speech}=r;
  if(speech.text?.trim())out.push(speech);
  const speaker=choices[0]?.speaker||'irel',prior=[...out].reverse().find(x=>x.speaker===speaker);
  out.push({...((prior||{})),rowType:'choices',speaker,text:'',...(r.nativeSlot!=null?{nativeSlot:r.nativeSlot}:{}),pose:choices[0]?.pose||prior?.pose||'',side:prior?.side||(speaker===r.speaker?r.side:r.side==='left'?'right':'left'),thought:false,hideAfter:false,noPrevious:!!noPrevious,choices:choices.map(o=>({...o}))});
 }
 return out;
}
function cleanMoodOutcomes(v){return Array.isArray(v)?v.slice(0,12).filter(o=>o&&typeof o==='object').map(o=>({min:clamp(Number.isFinite(o.min)?o.min:0,0,100),max:clamp(Number.isFinite(o.max)?o.max:100,0,100),weight:clamp(Number.isFinite(o.weight)?o.weight:50,1,1000),reply:typeof o.reply==='string'?o.reply.slice(0,4000):'',target:typeof o.target==='string'?o.target.slice(0,500):''})):[];}
function sanitize(raw){
 const out=dictionary();if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;
 for(const [scene,v] of Object.entries(raw).slice(0,1000)){
  if(!v||typeof v!=='object'||Array.isArray(v))continue;
  const rec={elements:dictionary(),extra:dictionary(),light:{},transition:{}};if(typeof v.name==='string')rec.name=v.name.slice(0,100);if(typeof v.background==='string'&&v.background.startsWith('assets/locations/'))rec.background=v.background.slice(0,300);if(typeof v.shortName==='string')rec.shortName=v.shortName.slice(0,100);if(typeof v.location==='string')rec.location=v.location.slice(0,200);if(typeof v.variantOf==='string')rec.variantOf=v.variantOf.slice(0,200);if(validImage(v.background))rec.background=v.background;if(Array.isArray(v.sceneEvents))rec.sceneEvents=v.sceneEvents.slice(0,50).filter(x=>x&&x.action==='linkor').map(x=>({trigger:String(x.trigger||'').slice(0,200),action:'linkor',enabled:x.enabled!==false}));if(Array.isArray(v.layers))rec.layers=v.layers.slice(0,30).filter(l=>l&&validImage(l.src)).map(l=>({src:l.src,name:String(l.name||'Слой').slice(0,100),x:clamp(Number(l.x)||0,0,100),y:clamp(Number(l.y)||0,0,100),size:clamp(Number(l.size)||30,1,100),opacity:clamp(Number(l.opacity??100)||0,0,100)}));
  for(const [k,p] of Object.entries(v.elements||{}).slice(0,200)){
   if(!p||typeof p!=='object')continue;const q={};
   for(const [n,,min,max] of specs)if(typeof p[n]==='number'&&Number.isFinite(p[n]))q[n]=clamp(p[n],min,max);
   if(p.glowInvert===true)q.glowInvert=true;if(p.removed===true)q.removed=true;if(p.deleted===true)q.deleted=true;if(typeof p.trashName==='string')q.trashName=p.trashName.slice(0,200);
   const shape=normalizeArrowShape(p.arrowShape);if(shape)q.arrowShape=shape;if(typeof p.route==='string'&&p.route.length<100)q.route=p.route;
   if(['original','arrow','eye','hand','chat','diamond'].includes(p.icon))q.icon=p.icon;
   if(types.some(([k])=>k===p.kind))q.kind=p.kind;if(['once','invert'].includes(p.swipeMode))q.swipeMode=p.swipeMode;if(['up','down'].includes(p.swipeDirection))q.swipeDirection=p.swipeDirection;if(['light','cut','metal','crystal','none','relay','soft','mechanical','pulse','chime'].includes(p.sound))q.sound=p.sound;if(Array.isArray(p.lines))q.lines=p.lines.slice(0,400).filter(x=>x&&typeof x.text==='string').map(x=>({speaker:String(x.speaker||'irel').slice(0,80),text:x.text.slice(0,4000),...(typeof x.nativeSlot==='string'&&/^\d{1,4}$/.test(x.nativeSlot)?{nativeSlot:x.nativeSlot}:{}),...(x.rowType==='choices'?{rowType:'choices',noPrevious:x.noPrevious===true}:x.rowType==='call'?{rowType:'call'}:{}),...window.algarMagic.fields(x),
   ...(x.rowType==='call'?{callAnchor:x.callAnchor?'previous':'',...([x.callOffset?.dx,x.callOffset?.dy,x.callOffset?.ratio].every(Number.isFinite)?{callOffset:{dx:clamp(x.callOffset.dx,-50,50),dy:clamp(x.callOffset.dy,-20,20),ratio:clamp(x.callOffset.ratio,.05,20)}}:{})}:{}),
   ...(x.rowType==='call'?{...(typeof x.callGlowEnabled==='boolean'?{callGlowEnabled:x.callGlowEnabled}:{}),...(['previous','stage'].includes(x.callGlowAnchor)?{callGlowAnchor:x.callGlowAnchor}:{}),...(Number.isFinite(x.callGlowX)?{callGlowX:clamp(x.callGlowX,-200,300)}:{}),...(Number.isFinite(x.callGlowY)?{callGlowY:clamp(x.callGlowY,-200,300)}:{}),...(Number.isFinite(x.callGlowSize)?{callGlowSize:clamp(x.callGlowSize,.5,20)}:{})}:{}),...(Number.isFinite(x.callMaskX)?{callMaskX:clamp(x.callMaskX,0,100)}:{}),...(Number.isFinite(x.callMaskY)?{callMaskY:clamp(x.callMaskY,0,100)}:{}),...(Number.isFinite(x.callMaskRadius)?{callMaskRadius:clamp(x.callMaskRadius,5,100)}:{}),...(Number.isFinite(x.callMaskSoftness)?{callMaskSoftness:clamp(x.callMaskSoftness,5,100)}:{}),pose:String(x.pose||'').slice(0,200),side:x.side==='left'?'left':'right',thought:!!x.thought,hideAfter:!!x.hideAfter,actorX:Number.isFinite(x.actorX)?clamp(x.actorX,0,100):null,actorY:Number.isFinite(x.actorY)?clamp(x.actorY,0,100):null,actorFloor:Number.isFinite(x.actorFloor)?clamp(x.actorFloor,0,100):null,actorSize:Number.isFinite(x.actorSize)?clamp(x.actorSize,10,200):null,windowX:Number.isFinite(x.windowX)?clamp(x.windowX,-50,50):0,windowY:Number.isFinite(x.windowY)?clamp(x.windowY,-50,50):0,windowScale:Number.isFinite(x.windowScale)?clamp(x.windowScale,50,140):100,actorOffsetY:Number.isFinite(x.actorOffsetY)?clamp(x.actorOffsetY,-100,100):null,...(Array.isArray(x.choices)?{choices:x.choices.slice(0,12).filter(o=>o&&typeof o.text==='string').map(o=>({text:o.text.slice(0,1000),reply:String(o.reply||'').slice(0,4000),speaker:String(o.speaker||'irel').slice(0,80),responder:String(o.responder||'').slice(0,80),target:typeof o.target==='string'?o.target.slice(0,500):'',...(Number.isFinite(o.moodDelta)?{moodDelta:clamp(o.moodDelta,-100,100)}:{}),...(typeof o.angry==='boolean'?{angry:o.angry}:{}),...(typeof o.pose==='string'?{pose:o.pose.slice(0,200)}:{}),...(typeof o.poseOverride==='boolean'?{poseOverride:o.poseOverride}:{}),...(typeof o.reactionPose==='string'?{reactionPose:o.reactionPose.slice(0,200)}:{}),...(Array.isArray(o.outcomes)?{outcomes:cleanMoodOutcomes(o.outcomes)}:{}),...(Number.isFinite(o.outcomeWeight)?{outcomeWeight:clamp(o.outcomeWeight,1,1000)}:{})}))}:{})}));if(p.permanent===true){q.permanent=true;q.deleted=true;}if(typeof p.powerOn==='boolean')q.powerOn=p.powerOn;if(typeof p.caption==='boolean')q.caption=p.caption;if(typeof p.action==='string')q.action=p.action.slice(0,200);if(typeof p.appearAfter==='string'&&p.appearAfter.length<=500)q.appearAfter=p.appearAfter;if(p.passage)q.passage=cleanPassage(p.passage);
   if(typeof p.label==='string')q.label=p.label.slice(0,100);if(typeof p.dialogueName==='string')q.dialogueName=p.dialogueName.trim().slice(0,100);if(typeof p.dialogueAfter==='string'&&p.dialogueAfter.length<=200&&p.dialogueAfter.length)q.dialogueAfter=p.dialogueAfter;if(p.dialogueAfter==='@scene-entry'&&typeof p.dialogueEntryScene==='string'&&p.dialogueEntryScene.length<=150)q.dialogueEntryScene=p.dialogueEntryScene;if(p.dialogueAfter==='@scene-entry'&&p.dialogueEntryPinned===true)q.dialogueEntryPinned=true;if(Number.isFinite(p.dialogueOrder))q.dialogueOrder=clamp(Math.round(p.dialogueOrder),0,10000);if(p.guardFull===true)q.guardFull=true;if(typeof p.guardSourceScene==='string'&&p.guardSourceScene.length<=200)q.guardSourceScene=p.guardSourceScene;if(typeof p.guardSourceId==='string'&&p.guardSourceId.length<=200)q.guardSourceId=p.guardSourceId;if(['classic','history'].includes(p.dialoguePresentation))q.dialoguePresentation=p.dialoguePresentation;if(Number.isFinite(p.dialogueScale))q.dialogueScale=clamp(p.dialogueScale,25,175);if(Number.isFinite(p.dialogueX))q.dialogueX=clamp(p.dialogueX,-100,100);if(Number.isFinite(p.dialogueY))q.dialogueY=clamp(p.dialogueY,-100,100);if(Number.isFinite(p.dialogueFloor)&&Array.isArray(q.lines)){const legacyFloor=clamp(p.dialogueFloor,0,100);if(legacyFloor!==100)for(const row of q.lines){const offset=Number.isFinite(row.actorOffsetY)?row.actorOffsetY:Number.isFinite(row.actorFloor)?row.actorFloor-100:Number.isFinite(row.actorY)?row.actorY+(row.actorSize??110)/2-100:0;row.actorOffsetY=clamp(legacyFloor+offset-100,-100,0);row.actorY=null;row.actorFloor=null;}}if(typeof p.dialogueRef==='string'&&/^dialogue-[a-z0-9-]{1,80}$/.test(p.dialogueRef))q.dialogueRef=p.dialogueRef;
   if(Number.isFinite(p.moodStart))q.moodStart=clamp(p.moodStart,0,100);if(typeof p.quarrelText==='string')q.quarrelText=p.quarrelText.slice(0,4000);if(typeof p.quarrelTarget==='string')q.quarrelTarget=p.quarrelTarget.slice(0,500);if(Array.isArray(p.quarrelOutcomes))q.quarrelOutcomes=cleanMoodOutcomes(p.quarrelOutcomes);if(Number.isFinite(p.quarrelWeight))q.quarrelWeight=clamp(p.quarrelWeight,1,1000);
    if(transitionTypes.some(([id])=>id===p.transitionType))q.transitionType=p.transitionType;
   if(Number.isFinite(p.transitionDuration))q.transitionDuration=clamp(p.transitionDuration,200,1800);
   if(Number.isFinite(p.transitionIntensity))q.transitionIntensity=clamp(p.transitionIntensity,0,100);
   // Explicit null means unpinned; old arrow settings are migrated only if
   // they were effective before a global or scene-wide override was introduced.
   if(own(p,'transitionEffect'))q.transitionEffect=cleanEffect(p.transitionEffect);
   else if(!cleanEffect(v.transition?.effect)&&!cleanEffect(raw[defaultTransitionKey]?.transition?.effect)&&(q.transitionType||q.transitionDuration!==undefined||q.transitionIntensity!==undefined))q.transitionEffect=cleanEffect({type:q.transitionType||'auto',duration:q.transitionDuration,intensity:q.transitionIntensity});
   else q.transitionEffect=null;
   rec.elements[k]=q;
  }
  for(const [k,p] of Object.entries(v.extra||{}).slice(0,100)){
   if(!/^extra-[a-z0-9-]+$/.test(k)||!p||typeof p.source!=='string')continue;
   rec.extra[k]={source:p.source.slice(0,200)};
   if(typeof p.route==='string')rec.extra[k].route=p.route.slice(0,100);
  }
  if(v.light&&typeof v.light==='object'){
   if(/^#[0-9a-f]{6}$/i.test(v.light.color))rec.light.color=v.light.color;
   if(Number.isFinite(v.light.intensity))rec.light.intensity=clamp(v.light.intensity,0,100);
   if(Number.isFinite(v.light.pulse))rec.light.pulse=clamp(v.light.pulse,0,100);
  }
  if(v.transition&&typeof v.transition==='object'){
   if(['original','fade','instant'].includes(v.transition.type))rec.transition.type=v.transition.type;
   if(Number.isFinite(v.transition.duration))rec.transition.duration=clamp(v.transition.duration,0,2000);
   if(Number.isFinite(v.transition.speed))rec.transition.speed=clamp(v.transition.speed,25,300);
   const effect=cleanEffect(v.transition.effect);if(effect)rec.transition.effect=effect;
  }
  if(v.graphicsPacks&&typeof v.graphicsPacks==='object'){rec.graphicsPacks=dictionary();for(const [id,p] of Object.entries(v.graphicsPacks).slice(0,200)){if(!/^(alternative|pack-[a-z0-9-]{1,60})$/.test(id)||!p||typeof p!=='object')continue;const q={elements:dictionary()};if(Array.isArray(p.layers))q.layers=p.layers.slice(0,30).filter(l=>l&&validImage(l.src)).map(l=>({src:l.src,name:String(l.name||'Слой').slice(0,100),x:clamp(Number(l.x)||0,0,100),y:clamp(Number(l.y)||0,0,100),size:clamp(Number(l.size)||30,1,100),opacity:clamp(Number(l.opacity??100)||0,0,100)}));for(const [k,e] of Object.entries(p.elements||{}).slice(0,200)){if(!e||typeof e!=='object'||!own(rec.elements,k))continue;const t={};for(const [n,,min,max] of specs)if(Number.isFinite(e[n]))t[n]=clamp(e[n],min,max);for(const n of ['glowInvert','caption'])if(typeof e[n]==='boolean')t[n]=e[n];const shape=normalizeArrowShape(e.arrowShape);if(shape)t.arrowShape=shape;q.elements[k]=t;}rec.graphicsPacks[id]=q;}}
  out[scene]=rec;
 }
 const key='story:floor:vestibule',legacy=out['18:vestibule|committee'];if(legacy){const current=out[key]||{elements:dictionary(),extra:dictionary(),light:{},transition:{}};out[key]={...legacy,...current,elements:Object.assign(dictionary(),legacy.elements,current.elements),extra:Object.assign(dictionary(),legacy.extra,current.extra),light:{...legacy.light,...current.light},transition:{...legacy.transition,...current.transition}};delete out['18:vestibule|committee'];}
 for(const record of Object.values(out))migrateExtraPositions(record);
 return out;
}
function migrateExtraPositions(record){
 const packs=record.graphicsPacks||{},ordered=[packs.alternative,...Object.entries(packs).filter(([id])=>id!=='alternative').map(([,p])=>p)].filter(Boolean);
 for(const k of Object.keys(record.extra||{})){
  const original=record.elements[k];if(!original)continue;
  for(const axis of ['x','y']){
   const legacy=ordered.find(p=>Number.isFinite(p.elements?.[k]?.[axis]));
   if(legacy)original[axis]=legacy.elements[k][axis];
   for(const pack of ordered)if(pack.elements?.[k])delete pack.elements[k][axis];
  }
 }
}
let data=dictionary();try{data=sanitize(JSON.parse(localStorage.getItem(STORAGE)||'{}'));}catch{}
function ensureTestScene(){if(!own(data,TEST_SCENE))data[TEST_SCENE]={name:'Тест взаимодействий',background:TEST_ART,elements:dictionary(),extra:dictionary(),light:{},transition:{}};for(const [id,r] of Object.entries(data)){if(isTestScene(id)&&typeof r.background==='string'&&r.background.split('?')[0]===TEST_ART_PATH)r.background=TEST_ART;}return data[TEST_SCENE];}
ensureTestScene();

// One-time, independent fixtures. Preserve every existing test-scene edit.
function seedTestScene(){
 const defs=bridge()?.testHallDefaults?.();if(!defs)return;
 const stamp='@test:fixtures:324';if(own(data,stamp))return;
 const r=ensureTestScene(),annex='custom:interaction-test-1',w=defs.words;
 const clone=v=>JSON.parse(JSON.stringify(v));
 const put=(id,p)=>{if(!own(r.elements,id))r.elements[id]=p;};
 const extra=(id,p,x,y)=>{if(!own(r.extra,id)){r.extra[id]={source:''};put(id,{x:x-50,y:y-70,caption:true,...p});}};
 const dlg=(id,label,rows)=>put(id,{dialogueName:label,lines:clone(rows),dialogueScale:100,dialoguePresentation:'classic'});
 const thought=(id,label,text)=>dlg(id,label,[{speaker:'irel',text,side:'right',thought:true,pose:''}]);
 const target=id=>typeof id==='string'&&id.startsWith('custom:interaction-test')?id:annex;
 const mapTarget=value=>{try{const p=JSON.parse(value);if(Array.isArray(p)&&p[0]==='scene')return JSON.stringify(['scene',target(p[1])]);return value;}catch{return value;}};
 const isolate=p=>{const q=clone(p);if(q.route)q.route=target(q.route);if(q.action?.startsWith('way:'))q.action='extra-test-'+q.action.slice(4).toLowerCase();if(q.quarrelTarget)q.quarrelTarget=mapTarget(q.quarrelTarget);for(const o of q.quarrelOutcomes||[])if(o.target)o.target=mapTarget(o.target);for(const row of q.lines||[])for(const o of row.choices||[]){if(o.target)o.target=mapTarget(o.target);for(const v of o.outcomes||[])if(v.target)v.target=mapTarget(v.target);}delete q.guardFull;delete q.guardSourceScene;delete q.guardSourceId;return q;};
 // All four hall controls and the exact installed native thought text.
 extra('extra-test-room',{kind:'arrow',label:w.room,route:annex},50,62);
 for(const [key,x,y,rotation] of [['commonHall',50,88,180],['admin',82,70,55],['common',20,70,-55]]){
   const id='extra-test-'+key.toLowerCase(),ref='dialogue-test-'+key.toLowerCase(),lineKey=key==='admin'?'adminLineBefore':key+'Line';
   thought(ref,w[key],w[lineKey]);extra(id,{kind:'arrow',label:w[key],rotation,dialogueRef:ref},x,y);
 }
 // Also copy author-edited hall records on this device, not references to them.
 for(const scope of ['1|hall','story:hall','story:hall-before','story:floor:department','department']){
   const source=data[scope];if(!source)continue;
   for(const [k,p] of Object.entries(source.elements||{})){
     if(k.startsWith('way:')){const id='extra-test-'+k.slice(4).toLowerCase();if(r.elements[id]){const original=r.elements[id],q=isolate(p);r.elements[id]={...original,...q,kind:q.kind==='original'?original.kind:q.kind||original.kind};}}
     else if(k.startsWith('dialogue-')||own(source.extra||{},k)){put(k,isolate(p));}
   }
   for(const [k,p] of Object.entries(source.extra||{}))if(!own(r.extra,k)){r.extra[k]={...clone(p),source:p.source?.startsWith('way:')?'extra-test-'+p.source.slice(4).toLowerCase():p.source,...(p.route?{route:target(p.route)}:{})};}
 }
 for(const g of defs.guard){
   const ref='dialogue-test-guard-'+g.phase;put(ref,{...isolate(g),dialogueName:g.dialogueName||'Разговор с охраной',dialogueScale:g.dialogueScale??100});
   extra('extra-test-guard-'+g.phase,{kind:'chat',dialogueRef:ref,label:g.dialogueName||'Разговор с охраной'},g.phase==='first'?35:65,43);
 }
 extra('extra-test-eye',{kind:'eye',label:'Осмотр',lines:[{speaker:'irel',text:w.commonHallLine,thought:true,side:'right',pose:''}]},15,40);
 extra('extra-test-hidden',{kind:'hidden',label:'Скрытый предмет',caption:false},27,56);
 extra('extra-test-slider',{kind:'switch',label:'Слайдер',swipeMode:'invert',swipeDirection:'up',sound:'crystal'},84,42);
 extra('extra-test-power',{kind:'power',label:'Вкл. / выкл.',sound:'relay',powerOn:false},68,59);
 extra('extra-test-action',{kind:'hand',label:'Действие'},42,30);
 if(!own(data,annex))data[annex]={name:'Тест перехода',background:TEST_ART,elements:{'extra-test-return':{kind:'arrow',route:TEST_SCENE,x:0,y:13,rotation:180,caption:true}},extra:{'extra-test-return':{source:'',route:TEST_SCENE}},light:{},transition:{}};
 data[stamp]={elements:dictionary(),extra:dictionary(),light:{},transition:{}};
 persist();
}

let replaySource=null;
let newButtonKey='';
let active=false,selected='',undo=[],redo=[],lastScene='',lastSignature='',drag=null,pinch=null,seq=0,frame=0,dirty=false;
const histories=new Map();const touches=new Map(),base=new WeakMap(),extras=new Map();
const style=document.createElement('style');
style.textContent='#algar-editor-toggle{position:absolute;right:2%;top:2%;z-index:10001;padding:.55em .8em;color:#f4d8a4;background:#211b16e8;border:1px solid #ad8c57;border-radius:6px;font:600 14px system-ui;touch-action:manipulation}#algar-editor-panel{position:absolute;right:2%;top:11%;width:min(330px,43%);max-height:84%;overflow:auto;z-index:10002;background:#211b16f5;color:#f4d8a4;padding:10px;border:1px solid #ad8c57;border-radius:8px;font:13px system-ui;touch-action:pan-y;overscroll-behavior:contain;box-sizing:border-box}#algar-editor-panel[hidden],#algar-editor-toggle[hidden]{display:none!important}#algar-editor-panel label{display:block;margin:7px 0}#algar-editor-panel input:not([type=color]),#algar-editor-panel select{width:100%;box-sizing:border-box}#algar-editor-panel button{margin:3px 2px;padding:6px;background:#473725;color:#ffe7b8;border:1px solid #9a7950;border-radius:4px;font:inherit}#algar-editor-panel button:disabled{opacity:.4}#algar-editor-panel p{margin:6px 0}#algar-editor-panel summary{cursor:pointer;margin:8px 0}#prologue.algar-editor-active #p-nav button,#prologue.algar-editor-active #p-door-next,#prologue.algar-editor-active #p-switch,#prologue.algar-editor-active #p-chair,#prologue.algar-editor-active #p-dialogue,#prologue.algar-editor-active #p-alan,#prologue.algar-editor-active #beta-office-actors img,#prologue.algar-editor-active #committee-katrin-actors img,#prologue.algar-editor-active #p-katrin-pose{touch-action:none;pointer-events:auto}#prologue.algar-editor-active [data-ae-removed]{visibility:visible!important;opacity:.35!important}#prologue:not(.algar-editor-active) [data-ae-removed]{visibility:hidden!important;pointer-events:none!important}.algar-editor-selected{outline:2px dashed #ffdc8f!important;outline-offset:2px!important}#algar-editor-light{position:absolute;inset:0;pointer-events:none;z-index:1;mix-blend-mode:screen;opacity:0}#algar-editor-light.ae-pulse{animation:ae-light-pulse 2s ease-in-out infinite alternate}@keyframes ae-light-pulse{from{opacity:var(--ae-low)}to{opacity:var(--ae-high)}}.ae-icon-override{position:absolute;inset:0;display:grid;place-items:center;color:#ffe7b8;font:700 2em system-ui;pointer-events:none;text-shadow:0 0 8px #dba34a}.ae-custom-icon .way-mark,.ae-custom-icon .look-mark,.ae-custom-icon .note-outer-ring{visibility:hidden}.ae-extra{z-index:9}';
style.textContent += '#algar-editor-toggle{right:9.5%;top:9%;font-size:clamp(10px,1.08cqw,14px);padding:.4cqw .65cqw}#algar-editor-panel{width:min(310px,46%);padding:6px;font-size:clamp(10px,1.15cqw,12px);max-height:88%}#ae-handle{display:block;cursor:grab;touch-action:none;padding:5px;background:#473725;user-select:none}#algar-editor-panel label{margin:3px 0}#algar-editor-panel .ae-range{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr) 3.2em;align-items:center;gap:4px}#algar-editor-panel .ae-range input{margin:0;min-width:0}#algar-editor-panel .ae-range output{text-align:right;font-variant-numeric:tabular-nums}#algar-editor-panel button{padding:3px;margin:2px 1px}#algar-editor-panel p{margin:3px 0}.ae-detached-label{position:absolute!important;transform:translateX(-50%)!important;pointer-events:none!important;z-index:10;white-space:normal;text-align:center;max-width:19cqw;color:#f4d8a4;background:#211b16e8;padding:.25cqw .5cqw;border-radius:3px;font-size:1.08cqw;line-height:1.15}';

style.textContent+='#algar-editor-panel{overflow:hidden;display:flex;flex-direction:column}#ae-handle{flex:none}#ae-scroll{overflow:auto;min-height:0;overscroll-behavior:contain;touch-action:pan-y}';
style.textContent+='#algar-editor-panel select,#algar-editor-panel input[type=text],#algar-editor-panel option{color:#000!important;background:#fff!important}#prologue [data-ae-deleted]{visibility:hidden!important;pointer-events:none!important}#prologue .ae-extra.p-hidden-detail.ae-discovered{opacity:1!important;visibility:visible!important}';
style.textContent+='#ae-add-types:not([hidden]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}#ae-add-types .ae-type-tile{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:65px;gap:4px}#ae-add-types .ae-thumbnail{position:relative!important;left:auto!important;top:auto!important;transform:none!important;display:grid;place-items:center;width:34px;height:40px;pointer-events:none}#ae-add-types .ae-hidden-thumbnail,#prologue.algar-editor-active .p-hidden-detail{border:1.5px dashed #f3cf93!important;border-radius:50%!important;background:#f3cf9322!important;outline:none!important;opacity:.65!important}';
style.textContent+='#ae-add-types:not([hidden]){grid-template-columns:repeat(3,minmax(0,1fr));gap:2px}#ae-add-types .ae-type-tile{min-height:0;padding:3px;gap:2px;font-size:10px;line-height:1.15;overflow:hidden}#ae-add-types .ae-thumbnail{width:30px!important;height:32px!important;flex:none;overflow:hidden;position:relative!important;border:0!important;background:none!important}#ae-add-types .ae-thumbnail .way-mark,#ae-add-types .ae-thumbnail .look-mark{width:24px!important;height:24px!important}#ae-add-types .ae-thumbnail .way-label{display:none!important}#ae-add-types .ae-thumbnail .switch-chevron{width:12px!important;height:8px!important}#ae-add-types .ae-thumbnail .switch-arrow-stack{gap:1px!important}#ae-add-types .ae-thumbnail .note-outer-ring{width:20px!important;height:20px!important;animation:ae-demo-reveal 2.4s infinite!important}@keyframes ae-demo-reveal{0%,20%{opacity:0;transform:translate(-50%,-50%) scale(.3)}45%,80%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.2)}}#prologue.algar-editor-active .p-hidden-detail{border:0!important;background:transparent!important;opacity:1!important;overflow:visible!important}#prologue.algar-editor-active .p-hidden-detail::after{content:"";position:absolute;left:50%;top:50%;width:4.5cqw;height:4.5cqw;transform:translate(-50%,-50%);border:1.5px dashed #f3cf93;border-radius:50%;background:#f3cf9322;opacity:.7;pointer-events:none}#ae-fields textarea{width:100%;box-sizing:border-box;color:#000;background:#fff}#ae-fields .ae-dialog-row{border-top:1px solid #9a7950;padding:4px 0}';
style.textContent+='#prologue.algar-editor-active #ae-dialogue-actor{pointer-events:auto!important;touch-action:none}';
style.textContent+='#stage:not([data-graphics-pack="alternative"]) .ae-power[aria-pressed=true] .look-diamond{background:#75613a!important;box-shadow:0 0 12px #f4d8a4!important}.ae-power[aria-pressed=false] .look-diamond svg{opacity:.65}';
style.textContent+='#ae-dialogue-window{position:absolute;inset:5% 8%;z-index:10005;background:#211b16fa;color:#f4d8a4;border:1px solid #ad8c57;border-radius:8px;display:flex;flex-direction:column;padding:8px;font:12px system-ui}#ae-dialogue-window[hidden]{display:none!important}#ae-dialogue-window header{display:flex;justify-content:space-between;align-items:center;font-weight:bold}#ae-dialogue-window .ae-dialogue-body{overflow:auto;min-height:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;align-content:start;touch-action:pan-y}#ae-dialogue-window .ae-dialog-card{border:2px solid;border-radius:5px;padding:5px;min-width:0}#ae-dialogue-window .ae-dialog-handle{padding:7px;color:#fff;touch-action:none;cursor:grab}#ae-dialogue-window .ae-drop{outline:2px dashed #fff}#ae-dialogue-window label{display:block}#ae-dialogue-window select,#ae-dialogue-window textarea{width:100%;box-sizing:border-box;background:#fff;color:#000}#ae-dialogue-window button{background:#473725;color:#ffe7b8;border:1px solid #9a7950;border-radius:4px;padding:4px}#ae-dialogue-window .ae-pose-grid{display:flex;flex-wrap:wrap;gap:3px}#ae-dialogue-window .ae-pose-grid button{width:42px;height:60px;font-size:9px;padding:2px}#ae-dialogue-window .ae-pose-grid img{width:100%;height:100%;object-fit:contain}#ae-dialogue-window .ae-pose-selected{outline:2px solid #ffe4a0}';
style.textContent+='#prologue.ae-dialogue-running #p-nav,#prologue.ae-dialogue-running .ae-extra,#prologue.ae-dialogue-running #p-switch,#prologue.ae-dialogue-running #p-chair,#prologue.ae-dialogue-running #p-door-next,#prologue.ae-dialogue-running #p-back,#prologue.ae-dialogue-running #committee-map-button,#prologue.ae-dialogue-running #algar-editor-toggle,#prologue.ae-dialogue-running .ae-detached-label{visibility:hidden!important;pointer-events:none!important}#prologue.ae-dialogue-running #ae-dialogue-actor:not([hidden]){display:block!important;visibility:visible!important;opacity:1!important}';
style.textContent+='#prologue.ae-dialogue-running > :not(#p-world):not(#p-dialogue):not(#ae-dialogue-actor):not(#p-blink):not([data-ae-layout]){display:none!important;visibility:hidden!important;pointer-events:none!important}';
style.textContent+='#prologue.ae-dialogue-running :is(button,input,select,textarea,.ae-detached-label):not(#p-dialogue *):not([data-ae-layout] *),#prologue.ae-dialogue-running #algar-editor-panel,#prologue.ae-dialogue-running #ae-dialogue-window{display:none!important;visibility:hidden!important;pointer-events:none!important}';
style.textContent+='#ae-scene-name-row{display:flex;gap:4px;align-items:center;margin-bottom:6px}#ae-scene-name{flex:1;min-width:0;width:100%;padding:5px}#ae-scene-name::placeholder{color:#888}#ae-scene-name:focus::placeholder{color:transparent}#ae-scene-confirm{flex:none;min-width:28px}#ae-add-types .ae-thumbnail{display:grid!important;visibility:visible!important;opacity:1!important;place-items:center;overflow:visible!important}#ae-add-types .ae-thumbnail svg{display:block!important;width:26px!important;height:26px!important;visibility:visible!important;opacity:1!important}#ae-add-types .ae-thumbnail .way-mark,#ae-add-types .ae-thumbnail .look-mark,#ae-add-types .ae-thumbnail .switch-swipe-shell{display:grid!important;position:relative!important;inset:auto!important;transform:none!important;visibility:visible!important;opacity:1!important}';
style.textContent+='.way-mark.ae-portal-active>svg:not(.ae-portal){display:none!important}.way-mark .ae-portal{display:block!important;width:100%;height:100%}.ae-portal-arrow{animation:ae-portal-enter 2s ease-in-out infinite alternate}@keyframes ae-portal-enter{0%,15%{transform:translateY(-5px)}85%,100%{transform:translateY(65px)}}';
style.textContent+='#ae-handle{position:relative;padding-right:30px}#ae-close{position:absolute;right:3px;top:0;font-size:20px;line-height:1}';
style.textContent+='#prologue .p-way .way-mark,#prologue #p-door-next .way-mark{width:6.0543cqw!important;height:6.65973cqw!important}#prologue .p-way .way-mark.ae-portal-active,#prologue #p-door-next .way-mark.ae-portal-active{width:6.9657cqw!important;height:7.66227cqw!important}';
style.textContent+='#algar-editor-panel .ae-section{display:flex;flex-direction:column;gap:4px;border:1px solid #806342;border-radius:5px;padding:6px;margin:5px 0;background:#2d241b}#algar-editor-panel .ae-section>strong{color:#f4d8a4;border-bottom:1px solid #806342;padding-bottom:4px}';
style.textContent+=`
#algar-editor-panel{width:min(565px,62%);max-height:88%}
#ae-scroll{display:flex;flex-direction:column;overflow:hidden;min-height:0}
#ae-columns{display:grid;grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr);gap:6px;min-height:0;overflow:hidden;align-items:start}
#algar-editor-panel #ae-columns>.ae-section{min-width:0;min-height:0;max-height:100%;margin:4px 0;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;box-sizing:border-box}
#algar-editor-panel #ae-columns>.ae-section>*{flex-shrink:0}
#algar-editor-panel #ae-status{flex:none}
#ae-transition{border-top:1px solid #806342;padding-top:5px;margin-top:3px}
#ae-transition .ae-route-path{min-width:0;margin:6px 0 7px;padding:5px 6px 6px;border:1px solid #806342;border-radius:4px;background:#211b164d}
#ae-transition .ae-route-path legend{padding:0 4px;color:#e3c69d;font-weight:600;font-size:.95em}
#ae-transition .ae-route-path>label{margin:4px 0 2px}
#ae-transition .ae-route-row{display:flex;align-items:center;gap:4px}
#ae-transition .ae-route-row select{flex:1;min-width:0;width:0!important}
#ae-transition .ae-clip{flex:none;display:grid;place-items:center;min-width:26px;height:26px;margin:0!important}
#ae-transition .ae-clip svg{width:18px;height:18px;display:block;transform:rotate(32deg)}
#algar-editor-panel :is(.ae-clip,#ae-grid-toggle)[aria-pressed=true]{background:#4b5c3c;border-color:#a5d294;box-shadow:0 0 7px #9ac98155;color:#e3ffd3}
#ae-transition .ae-transition-note{font-size:.92em;color:#d3d5ab;line-height:1.3}
#ae-grid-options{border:1px solid #806342;border-radius:4px;padding:4px}
#ae-grid-options[hidden],#ae-scene-grid[hidden]{display:none!important}
#ae-grid-options .ae-grid-steps{display:grid;grid-template-columns:minmax(0,1fr);gap:3px}
#algar-editor-panel #ae-grid-options .ae-grid-steps label{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 6px;align-items:center;margin:2px 0}
#ae-grid-options .ae-grid-steps output{font-variant-numeric:tabular-nums;color:#f1d3a0}
#algar-editor-panel #ae-grid-options input[type=range]{grid-column:1/-1;width:100%;margin:1px 0 3px;accent-color:#d6b479;touch-action:pan-y}
#ae-grid-options small{color:#d8c6a9;display:block}
#ae-scene-grid{position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none;overflow:hidden}
`;
document.head.append(style);
const toggle=document.createElement('button');toggle.type='button';toggle.id='algar-editor-toggle';toggle.textContent='⚙ Редактор';root.append(toggle);
const panel=document.createElement('section');panel.id='algar-editor-panel';panel.hidden=true;panel.innerHTML='<strong id="ae-handle">⠿ Редактор сцены<button id="ae-close" type="button" aria-label="Закрыть редактор">×</button></strong><div id="ae-scroll"><div id="ae-columns"><section class="ae-section" id="ae-scenes-column"><strong>Сцены</strong><label for="ae-scene-name">Название сцены</label><div id="ae-scene-name-row"><input id="ae-scene-name" type="text" maxlength="100" placeholder="Введите название сцены"><button id="ae-scene-confirm" type="button" aria-label="Подтвердить название сцены">✓</button></div><button id="ae-background">Фон сцены</button><button id="ae-art">Графика и слои</button><button id="ae-create-scene">Создать сцену</button><button id="ae-all-scenes">Все сцены</button><button id="ae-delete-scene">Удалить эту сцену</button><button id="ae-navigator">Навигатор сцен</button><button id="ae-characters">Менеджер персонажей</button><button id="ae-scene-dialogues">Диалоги сцены</button><div id="ae-transition"></div></section><section class="ae-section" id="ae-buttons-column"><strong>Кнопки</strong><button id="ae-grid-toggle" type="button" aria-pressed="false">▦ Сетка</button><div id="ae-grid-options" hidden><div class="ae-grid-steps"><label for="ae-grid-x"><span>Шаг по горизонтали</span><output id="ae-grid-x-value" for="ae-grid-x">120 px</output><input id="ae-grid-x" type="range" min="60" max="240" step="5" value="120"></label><label for="ae-grid-y"><span>Шаг по вертикали</span><output id="ae-grid-y-value" for="ae-grid-y">120 px</output><input id="ae-grid-y" type="range" min="60" max="240" step="5" value="120"></label></div><button id="ae-grid-reset" type="button">Выставить сетку по стандарту</button><small>Шаг на холсте 3840 × 2160. Центр кнопки притягивается к перекрестию при перемещении.</small></div><button data-act="add">Добавить тип взаимодействия</button><div id="ae-add-types" hidden></div><div id="ae-fields"></div><div id="ae-actions"><button data-act="duplicate">Дублировать</button><button data-act="remove">Скрыть / вернуть</button><button data-act="delete">В корзину</button><button data-act="reset">Сброс элемента</button></div><details id="ae-trash"><summary>Корзина удалённых элементов</summary><div id="ae-trash-list"></div></details></section></div><p id="ae-status" role="status"></p></div>';
root.append(panel);
const inspector=document.createElement('section');
inspector.id='ae-inspector';inspector.className='ae-section';inspector.hidden=true;
inspector.innerHTML='<div class="ae-inspector-head"><strong>Настройки элемента</strong><button type="button" aria-label="Снять выделение">×</button></div>';
inspector.querySelector('button').onclick=()=>select('');
inspector.append(panel.querySelector('#ae-fields'),panel.querySelector('#ae-actions'));
panel.querySelector('#ae-columns').append(inspector);
style.textContent+=`
#algar-editor-panel{box-sizing:border-box;width:min(480px,58%)}
#algar-editor-panel.has-element{width:min(795px,79%)}
#algar-editor-panel.has-element #ae-columns{grid-template-columns:minmax(0,.9fr) minmax(0,1fr) minmax(0,1.32fr)}
#algar-editor-panel #ae-inspector[hidden]{display:none!important}
#algar-editor-panel #ae-inspector{border-color:#c99c5e;background:#33281e}
#algar-editor-panel .ae-inspector-head{position:sticky;top:-6px;display:flex;align-items:center;justify-content:space-between;background:#33281e;z-index:2;padding:3px 0}
#algar-editor-panel .ae-inspector-head button{font-size:18px;width:30px;height:28px;line-height:1;padding:0}
#algar-editor-panel #ae-columns button{overflow-wrap:anywhere;white-space:normal}
#algar-editor-panel #ae-inspector select,#algar-editor-panel #ae-inspector fieldset{min-width:0;max-width:100%;box-sizing:border-box}
#algar-editor-panel #ae-actions{display:grid;grid-template-columns:1fr 1fr;gap:4px}
#algar-editor-panel #ae-add-types:not([hidden]){grid-template-columns:repeat(2,minmax(0,1fr))}
@media(max-width:850px){#algar-editor-panel.has-element{width:96%}#algar-editor-panel:not(.has-element){width:70%}}
#ae-dialogue-window .ae-dialogue-body.ae-scene-dialogues{display:flex;flex-direction:column;gap:5px;align-items:stretch;font-size:clamp(12px,1.05cqw,14px)}
#ae-dialogue-window .ae-scene-dialogues>*{flex-shrink:0;min-width:0}
#ae-dialogue-window .ae-scene-dialogues .ae-entry-order-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,370px),1fr));gap:5px 10px}
#ae-dialogue-window .ae-scene-dialogues .ae-entry-order-row{gap:4px;align-items:center}
#ae-dialogue-window .ae-scene-dialogues button{font-size:inherit;line-height:1.2;min-height:32px;padding:4px 7px;margin:0}
#ae-dialogue-window .ae-scene-dialogues .ae-entry-order-controls button{font-size:16px;padding:3px 6px}
#ae-dialogue-window .ae-scene-dialogues p{margin:2px 0}
#ae-dialogue-window .ae-scene-dialogues .ae-entry-order-name{align-self:stretch}
`;
const collapseSections=[panel.querySelector('#ae-scenes-column'),panel.querySelector('#ae-buttons-column'),inspector];
 function collapseBlock(section,closed){section.classList.toggle('ae-collapsed',closed);const b=section.querySelector('.ae-collapse');panel.classList.toggle('all-collapsed',collapseSections.every(s=>s.classList.contains('ae-collapsed')));b.textContent=closed?'▸':'▾';b.setAttribute('aria-expanded',String(!closed));}
 for(const section of collapseSections){const heading=section.firstElementChild,b=document.createElement('button');b.type='button';b.className='ae-collapse';b.setAttribute('aria-label','Свернуть или раскрыть блок');heading.append(b);b.onclick=()=>{collapseBlock(section,!section.classList.contains('ae-collapsed'));try{localStorage.setItem('algar.collapse.'+section.id,String(section.classList.contains('ae-collapsed')));}catch{}};let closed=false;try{closed=localStorage.getItem('algar.collapse.'+section.id)==='true';}catch{}collapseBlock(section,closed);}
 style.textContent+='#algar-editor-panel .ae-collapsed>*:not(:first-child){display:none!important}#algar-editor-panel .ae-collapse{float:right;width:28px;min-height:24px;padding:0}#algar-editor-panel .ae-collapsed{align-self:start}#algar-editor-panel.all-collapsed{width:min(360px,65%)}#algar-editor-panel:has(#ae-scenes-column.ae-collapsed):has(#ae-buttons-column.ae-collapsed):not(.all-collapsed){width:min(510px,70%)}';
 const handle=panel.querySelector('#ae-handle');let panelDrag=null;
function positionPanel(x,y){const r=root.getBoundingClientRect(),p=panel.getBoundingClientRect();panel.style.right='auto';panel.style.left=clamp(x,0,Math.max(0,r.width-p.width))+'px';panel.style.top=clamp(y,0,Math.max(0,r.height-p.height))+'px';}
handle.addEventListener('pointerdown',e=>{if(e.button>0)return;const p=panel.getBoundingClientRect(),r=root.getBoundingClientRect();panelDrag={id:e.pointerId,x:e.clientX,y:e.clientY,left:p.left-r.left,top:p.top-r.top};handle.setPointerCapture(e.pointerId);e.preventDefault();});
handle.addEventListener('pointermove',e=>{if(panelDrag?.id===e.pointerId)positionPanel(panelDrag.left+e.clientX-panelDrag.x,panelDrag.top+e.clientY-panelDrag.y);});
for(const event of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(event,()=>{if(panelDrag){try{localStorage.setItem('algar.editor.position',JSON.stringify({x:parseFloat(panel.style.left),y:parseFloat(panel.style.top)}));}catch{}}panelDrag=null;});
window.addEventListener('resize',()=>{if(!panel.hidden&&panel.style.left)positionPanel(parseFloat(panel.style.left),parseFloat(panel.style.top));});
const light=document.createElement('div');light.id='algar-editor-light';light.setAttribute('aria-hidden','true');document.getElementById('p-world').append(light);
const q=s=>panel.querySelector(s),fields=q('#ae-fields'),status=q('#ae-status');
const say=s=>status.textContent=s;
// Grid dimensions are reference-scene pixels, independent of screen zoom.
const gridStorage='algar.beta.editorGrid.v1',standardGrid={x:120,y:120},gridMin=60,gridMax=240,gridIncrement=5;
const normalizedGridStep=v=>clamp(Math.round(v/gridIncrement)*gridIncrement,gridMin,gridMax);
let gridEnabled=false,gridStep={...standardGrid};
try{const v=JSON.parse(localStorage.getItem(gridStorage)||'null');if(Number.isFinite(v?.x)&&Number.isFinite(v?.y))gridStep={x:normalizedGridStep(v.x),y:normalizedGridStep(v.y)};}catch{}
const sceneGrid=document.createElementNS('http://www.w3.org/2000/svg','svg');sceneGrid.id='ae-scene-grid';sceneGrid.setAttribute('hidden','');sceneGrid.setAttribute('aria-hidden','true');sceneGrid.setAttribute('viewBox','0 0 3840 2160');sceneGrid.setAttribute('preserveAspectRatio','none');
const gridLines=document.createElementNS('http://www.w3.org/2000/svg','path');gridLines.setAttribute('fill','none');gridLines.setAttribute('stroke','#b5e9d4');gridLines.setAttribute('stroke-opacity','.46');gridLines.setAttribute('stroke-width','1');gridLines.setAttribute('vector-effect','non-scaling-stroke');sceneGrid.append(gridLines);
const centerGridLines=document.createElementNS('http://www.w3.org/2000/svg','path');centerGridLines.setAttribute('fill','none');centerGridLines.setAttribute('stroke','#ff4848');centerGridLines.setAttribute('stroke-opacity','.95');centerGridLines.setAttribute('stroke-width','1.6');centerGridLines.setAttribute('vector-effect','non-scaling-stroke');sceneGrid.append(centerGridLines);root.append(sceneGrid);
// Grid origin is the exact center of the reference scene on both axes.
// Rendering, snapping and new-button placement share the same index range.
function centeredGridPositions(size,step){
 const half=size/2,count=Math.floor(half/step),positions=[];
 for(let k=-count;k<=count;k++)positions.push(half+k*step);
 return positions;
}
function gridGeometry(xStep,yStep){
 const lines=[];
 for(const x of centeredGridPositions(3840,xStep))if(x!==1920)lines.push('M'+x+' 0V2160');
 for(const y of centeredGridPositions(2160,yStep))if(y!==1080)lines.push('M0 '+y+'H3840');
 return {lines:lines.join(' '),middle:'M1920 0V2160 M0 1080H3840'};
}
function syncGrid(){
 sceneGrid.toggleAttribute('hidden',!active||!gridEnabled);
 const geometry=gridGeometry(gridStep.x,gridStep.y);if(gridLines.getAttribute('d')!==geometry.lines)gridLines.setAttribute('d',geometry.lines);if(centerGridLines.getAttribute('d')!==geometry.middle)centerGridLines.setAttribute('d',geometry.middle);
 q('#ae-grid-toggle').setAttribute('aria-pressed',String(gridEnabled));
 q('#ae-grid-options').hidden=!gridEnabled;
 for(const axis of ['x','y']){const input=q('#ae-grid-'+axis);if(Number(input.value)!==gridStep[axis])input.value=gridStep[axis];q('#ae-grid-'+axis+'-value').textContent=gridStep[axis]+' px';}
}
function saveGrid(){try{localStorage.setItem(gridStorage,JSON.stringify(gridStep));}catch{}syncGrid();}
q('#ae-grid-toggle').onclick=()=>{gridEnabled=!gridEnabled;syncGrid();};
for(const axis of ['x','y']){
 const input=q('#ae-grid-'+axis);
 input.oninput=()=>{const v=input.valueAsNumber;if(Number.isFinite(v))gridStep[axis]=normalizedGridStep(v);syncGrid();};
 input.onchange=saveGrid;
}
q('#ae-grid-reset').onclick=()=>{gridStep={...standardGrid};saveGrid();};
// Stable artwork anchors, independent of labels, hit areas and animated outlines.
const artAnchors=new Map();
function alphaCenter(pixels,w,h){
 let max=0;for(let i=3;i<pixels.length;i+=4)max=Math.max(max,pixels[i]);
 if(!max)return {x:.5,y:.5};
 const threshold=Math.max(1,Math.ceil(max*.65));let l=w,t=h,r=-1,b=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(pixels[(y*w+x)*4+3]>=threshold){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
 return r>=l?{x:(l+r+1)/(2*w),y:(t+b+1)/(2*h)}:{x:.5,y:.5};
}
function loadArtAnchors(file,atlas=false){
 const image=new Image();image.onload=()=>{const c=document.createElement('canvas');try{
  const ctx=c.getContext('2d',{willReadFrequently:true});if(!ctx)return;
  const w=Math.floor(image.naturalWidth/(atlas?10:1)),h=Math.floor(image.naturalHeight/(atlas?3:1));if(!w||!h)return;
  c.width=w;c.height=h;
  for(let i=0;i<(atlas?10:1);i++){ctx.clearRect(0,0,w,h);ctx.drawImage(image,i*w,0,w,h,0,0,w,h);artAnchors.set(atlas?'atlas:'+i:file,{...alphaCenter(ctx.getImageData(0,0,w,h).data,w,h),w,h});}
 }catch(err){console.warn('Grid artwork anchor',file,err);}finally{c.width=0;c.height=0;image.onload=null;image.removeAttribute('src');}};
 image.src='assets/alternate/ui/rem207/'+file;
}
loadArtAnchors('atlas.webp',true);
for(const file of ['arrow-0.webp','portal-0.webp','switch-0.webp'])loadArtAnchors(file);
function rectCenter(e){const b=e.getBoundingClientRect();return {x:(b.left+b.right)/2,y:(b.top+b.bottom)/2};}
function hasBox(e){if(!e)return false;const b=e.getBoundingClientRect();return b.width>0&&b.height>0;}
function svgAnchor(e,x,y){
 // Safari's getScreenCTM can omit CSS transforms on HTML ancestors. Measure
 // a tiny invisible SVG geometry at the actual artwork anchor in screen space.
 let probe;
 try{
  const parent=e.localName==='svg'?e:e.parentElement;
  if(parent&&parent.namespaceURI==='http://www.w3.org/2000/svg'){
   probe=document.createElementNS(parent.namespaceURI,'rect');
   probe.setAttribute('data-ae-anchor-probe','');probe.setAttribute('aria-hidden','true');
   probe.setAttribute('x',String(x-.005));probe.setAttribute('y',String(y-.005));
   probe.setAttribute('width','.01');probe.setAttribute('height','.01');
   if(parent!==e&&e.hasAttribute('transform'))probe.setAttribute('transform',e.getAttribute('transform'));
   probe.style.cssText='display:inline!important;opacity:0!important;pointer-events:none!important;fill:none!important;stroke:none!important';
   parent.append(probe);
   const b=probe.getBoundingClientRect();
   if(b.width>0&&b.height>0&&Number.isFinite(b.left)&&Number.isFinite(b.top))return {x:b.left+b.width/2,y:b.top+b.height/2};
  }
 }catch{}finally{probe?.remove();}
 try{const m=e.getScreenCTM();if(m){const p={x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f};if(Number.isFinite(p.x)&&Number.isFinite(p.y))return p;}}catch{}
 return rectCenter(e);
}
function svgBodyCenter(e){try{const b=e.getBBox();return svgAnchor(e,b.x+b.width/2,b.y+b.height/2);}catch{return rectCenter(e);}}
function rasterSVGCenter(e,file){
 const a=artAnchors.get(file)||{x:.5,y:.5},x=Number(e.getAttribute('x')),y=Number(e.getAttribute('y')),w=Number(e.getAttribute('width')),h=Number(e.getAttribute('height'));
 if(w>0&&h>0){const fit=a.w&&a.h?Math.min(w/a.w,h/a.h):1,aw=a.w?a.w*fit:w,ah=a.h?a.h*fit:h;return svgAnchor(e,x+w/2+(a.x-.5)*aw,y+h/2+(a.y-.5)*ah);}
 return rectCenter(e);
}
function localSize(e){
 const s=getComputedStyle(e),num=k=>parseFloat(s[k])||0;
 return {w:num('width')+(s.boxSizing==='border-box'?0:num('paddingLeft')+num('paddingRight')+num('borderLeftWidth')+num('borderRightWidth')),h:num('height')+(s.boxSizing==='border-box'?0:num('paddingTop')+num('paddingBottom')+num('borderTopWidth')+num('borderBottomWidth'))};
}
function htmlAnchor(e,dx=0,dy=0){
 const c=rectCenter(e);
 try{for(let node=e;node&&node!==root;node=node.parentElement){
  const s=getComputedStyle(node);if(s.transform&&s.transform!=='none'){const m=new DOMMatrixReadOnly(s.transform),x=m.a*dx+m.c*dy,y=m.b*dx+m.d*dy;dx=x;dy=y;}
 }}catch{}
 return {x:c.x+dx,y:c.y+dy};
}
function atlasCenter(mark,index){
 const a=artAnchors.get('atlas:'+index);if(!a)return rectCenter(mark);
 const {w,h}=localSize(mark);return htmlAnchor(mark,(a.x-.5)*w,(a.y-.5)*h);
}
function buttonCenter(e){
 const comic=document.getElementById('stage')?.dataset.graphicsPack==='alternative';
 const portal=e.querySelector('.way-mark.ae-portal-active .ae-portal');
 if(portal){
  const painted=portal.querySelector('.rem208-portal-art .rem208-state-0');
  if(comic&&hasBox(painted))return rasterSVGCenter(painted,'portal-0.webp');
  const ring=portal.querySelector(':scope > ellipse[cx="50"][cy="58"]');
  return hasBox(ring)?svgAnchor(ring,50,58):svgAnchor(portal,50,58);
 }
 const way=e.querySelector('.way-mark');
 if(way){
  const painted=way.querySelector('.rem208-arrow-art .rem208-state-0');
  if(comic&&hasBox(painted))return rasterSVGCenter(painted,'arrow-0.webp');
  const echo=way.querySelector('.way-shaft .way-echo'),body=echo?.nextElementSibling;
  if(hasBox(body))return svgBodyCenter(body);
  if(hasBox(way))return rectCenter(way);
 }
 const shell=e.querySelector('.switch-swipe-shell');
 if(hasBox(shell)){
  const a=comic&&artAnchors.get('switch-0.webp');
  if(a){const {w,h}=localSize(shell),fit=Math.min(w*1.86/a.w,h*1.10/a.h),dy=(a.y-.5)*a.h*fit*(e.dataset.swipeDirection==='down'?-1:1);return htmlAnchor(shell,(a.x-.5)*a.w*fit,dy);}
  return rectCenter(shell);
 }
 const diamond=e.querySelector('.look-diamond,.chair-icon,.switch-icon');
 if(hasBox(diamond)){
  if(comic&&getComputedStyle(diamond).backgroundImage.includes('atlas.webp')){
   const raw=parseFloat(getComputedStyle(diamond).getPropertyValue('--rem208-x'));return atlasCenter(diamond,Number.isFinite(raw)?Math.round(raw*9/100):1);
  }
  return rectCenter(diamond);
 }
 const note=e.querySelector('.note-outer-ring');
 if(hasBox(note))return comic?atlasCenter(note,4):rectCenter(note);
 if(e.matches('.p-hidden-detail'))return rectCenter(e);
 const mark=e.querySelector('.look-mark,.chair-ring,.switch-ring');
 return rectCenter(hasBox(mark)?mark:e);
}
function gridPitch(r){return {x:r.width*gridStep.x/3840,y:r.height*gridStep.y/2160};}
function snapCenter(x,y,r){
 const pitch=gridPitch(r);
 const cx=r.left+r.width/2,cy=r.top+r.height/2,nx=Math.floor(1920/gridStep.x),ny=Math.floor(1080/gridStep.y);
 return {x:cx+clamp(Math.round((x-cx)/pitch.x),-nx,nx)*pitch.x,y:cy+clamp(Math.round((y-cy)/pitch.y),-ny,ny)*pitch.y};
}
function alignButtonCenter(e,p,target,r){
 for(let i=0;i<3;i++){
  const c=buttonCenter(e),dx=target.x-c.x,dy=target.y-c.y;
  if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)<.04)break;
  p.x=clamp((p.x||0)+dx*100/r.width,-100,100);p.y=clamp((p.y||0)+dy*100/r.height,-100,100);
  apply(e,p);dirty=true;
 }
}
function snapCurrentButton(target=null,keepCenter=false){
 const e=find(selected),r=root.getBoundingClientRect();
 if((!gridEnabled&&!keepCenter)||!(e instanceof HTMLButtonElement)||!r.width||!r.height)return;
 const p=item(selected,true),c=buttonCenter(e),g=target||(gridEnabled?snapCenter(c.x,c.y,r):c);
 alignButtonCenter(e,p,g,r);refresh(false);
}
function fixedButtonCenter(e){
 if(!(e instanceof HTMLButtonElement))return null;
 const r=root.getBoundingClientRect();if(!r.width||!r.height)return null;
 const c=buttonCenter(e);return gridEnabled?snapCenter(c.x,c.y,r):c;
}
function rec(create=false){const k=checkpointKey()||sceneKey();if(!own(data,k)&&create)data[k]={elements:dictionary(),extra:dictionary(),light:{},transition:{}};return data[k];}
function activeGraphicsPack(){return window.algarBetaBackgrounds?.activePack?.()||'original';}
const packVisualKeys=new Set([...specs.map(s=>s[0]),'glowInvert','arrowShape','caption']);
const packIdOK=id=>/^(alternative|pack-[a-z0-9-]{1,60})$/.test(id);
function packScene(r,id,create=false){if(!r||id==='original'||!packIdOK(id))return null;if(create){r.graphicsPacks||=dictionary();r.graphicsPacks[id]||={elements:dictionary()};}return r.graphicsPacks?.[id]||null;}
function item(k,create=false){const r=rec(create);if(!r)return undefined;if(!own(r.elements,k)&&create)r.elements[k]={};const original=r.elements[k],id=activeGraphicsPack();if(!original||id==='original')return original;
 const visual=()=>packScene(r,id)?.elements?.[k],separate=n=>packVisualKeys.has(n)&&!(own(r.extra,k)&&(n==='x'||n==='y'));
 return new Proxy(original,{get(t,n){const p=visual();return separate(n)&&p&&own(p,n)?p[n]:t[n];},set(t,n,v){if(!separate(n)){t[n]=v;return true;}const pack=packScene(r,id,true);if(!own(pack.elements,k)){const defaults={};for(const key of packVisualKeys)if(separate(key)&&own(t,key))defaults[key]=t[key];pack.elements[k]=defaults;}pack.elements[k][n]=v;return true;},ownKeys(t){return [...new Set([...Reflect.ownKeys(t),...Object.keys(visual()||{}).filter(separate)])];},getOwnPropertyDescriptor(t,n){const p=visual();if(separate(n)&&p&&own(p,n))return {configurable:true,enumerable:true,writable:true,value:p[n]};return Object.getOwnPropertyDescriptor(t,n);},deleteProperty(t,n){if(separate(n)){const p=visual();if(p)delete p[n];return true;}return delete t[n];}});}
function layersFor(r,id=activeGraphicsPack(),create=false){if(!r)return [];const fallback=r.layers??Object.values(r.graphicsPacks||{}).find(p=>Array.isArray(p.layers))?.layers??[];if(id==='original')return create?(r.layers||=JSON.parse(JSON.stringify(fallback))):(r.layers??fallback);const p=packScene(r,id,create);if(create&&!own(p,'layers'))p.layers=JSON.parse(JSON.stringify(fallback));return p?.layers??fallback;}
const sceneInput=q('#ae-scene-name'),sceneConfirm=q('#ae-scene-confirm');let nameScene=null;
const nameIdentity=()=>{if(['story:admin-deputy','story:beta-access','story:beta-unlock'].includes(checkpointKey()))return 'scene:directorate-door';if(checkpointKey()?.startsWith('custom:'))return checkpointKey();const s=state();return s.room?'room:'+s.room:'scene:'+s.id;};
window.algarBetaSceneAlias=id=>aliasFor(id);
function aliasFor(id){return window.algarSceneCatalog?.titleFor(id)||data['@name:room:'+id]?.name||Object.entries(data).find(([k,v])=>k.split('|')[0].endsWith(':'+id)&&v.name)?.[1]?.name;}
window.algarSceneNavigatorAPI={createVariant,nativeLinks:()=>{const from=checkpointKey()||sceneKey();return elements().filter(b=>b instanceof HTMLButtonElement&&nativeKind(b)==='arrow'&&b.dataset.floorTarget&&!item(key(b))?.deleted&&!item(key(b))?.removed&&!item(key(b))?.route).map(b=>({from,to:b.dataset.floorTarget,native:true}));},unassignedArrows:()=>Object.entries(data).filter(([k])=>!k.startsWith('@')).flatMap(([source,r])=>Object.entries(r.extra||{}).filter(([id,c])=>{const p=r.elements?.[id];return p?.kind==='arrow'&&!p.deleted&&!p.removed&&!p.route&&!c.route&&!c.source;}).map(([id])=>({from:source,elementId:id}))),configuredLinks:()=>Object.entries(data).filter(([k])=>!k.startsWith('@')).flatMap(([source,r])=>Object.entries(r.elements||{}).filter(([id,p])=>!p.deleted&&!p.removed&&(p.route||r.extra?.[id]?.route)).map(([id,p])=>({from:source,to:p.route||r.extra[id].route,sourceKey:source,elementId:id,userCreated:true,configured:true}))),routes:()=>namedRoutes(),allRoutes:()=>namedRoutes(true),editScene:id=>{if(window.algarSceneCatalog?.archived(id))return false;if(id.startsWith('runtime:')){if(window.algarSceneCatalog?.current()!==id)return false;}else if(!routeTravel(id))return false;mode(true);return true;},current:()=>state(),checkpoint:()=>checkpointKey(),customScenes:()=>Object.entries(data).filter(([id])=>id.startsWith('custom:')).map(([id,v])=>({id,key:id,name:v.name,bg:v.background,location:v.location,variantOf:v.variantOf})),renameCustom:(id,name)=>{if(data[id]&&name){data[id].name=name;delete data[id].shortName;persist();bridge()?.refreshName?.();}},createScene:(source,duplicate=false)=>createCustomScene(source,duplicate),openDialogues:id=>{if(id){try{if(!routeTravel(id))return false;}catch{return false;}}mode(true);openSceneDialogues();return true;},exportData:()=>JSON.parse(JSON.stringify(data)),importData:v=>{data=sanitize(v);ensureTestScene();lastSignature='';refresh();persist();renderFields();},background:()=>bg.getAttribute('src'),connect:(source,target)=>{const k=source==='vestibule'||source==='18:vestibule|committee'?'story:floor:vestibule':source;const r=data[k]||(data[k]={elements:dictionary(),extra:dictionary(),light:{},transition:{}});const id='extra-link-'+Date.now().toString(36)+'-'+(++seq);r.extra[id]={source:'',route:target};r.elements[id]={kind:'arrow',route:target,caption:true,x:0,y:0};persist();refresh();return id;},disconnect:(source,id)=>{const r=data[source];if(!r?.elements?.[id])return false;if(r.extra?.[id]&&id.startsWith('extra-link-')){delete r.extra[id];delete r.elements[id];}else{delete r.elements[id].route;if(r.extra?.[id])delete r.extra[id].route;}persist();refresh();return true;},visit:id=>{mode(false);return routeTravel(id);}};
const testLaunch=document.getElementById('interactionTestLaunch');
if(testLaunch){const enable=()=>{testLaunch.disabled=!bridge()?.customScene;};document.addEventListener('algar-story-ready',enable);if(bridge())enable();testLaunch.addEventListener('click',()=>{if(!root.hidden||!bridge())return;if(window.algarSceneCatalog?.archived(TEST_SCENE)){alert('Тестовая сцена находится в корзине. Восстановите её в навигаторе сцен.');return;}ensureTestScene();seedTestScene();persist();mode(false);if(!bridge().customScene(TEST_SCENE,data[TEST_SCENE]))return;lastSignature='';refresh();window.dispatchEvent(new Event('algar:scene-catalog-change'));});}
function createCustomScene(source,duplicate=false){const origin=source||checkpointKey()||sceneKey(),label=namedRoutes().find(x=>x.id===origin)?.label||sceneInput.value||state().room||state().id;const prefix=isTestScene(origin)?TEST_SCENE+'-':'custom:';let n=1;while(Object.hasOwn(data,prefix+n))n++;const id=prefix+n,shortName='Новая сцена №'+n;const old=data[origin];const r=duplicate&&old?sanitize({[id]:old})[id]:{elements:dictionary(),extra:dictionary(),light:{},transition:{}};r.name=shortName+' из ('+label+')';r.shortName=shortName;const sourceRow=window.algarSceneCatalog?.rows().find(x=>x.id===(window.algarSceneCatalog?.canonical(origin)||origin));if(duplicate)r.location=old?.location||sourceRow?.location||sourceRow?.id||origin;else delete r.location;const asset=old?.background||sourceRow?.bg||bg.getAttribute('src')||'';if(validImage(asset))r.background=asset;else delete r.background;data[id]=r;window.algarSceneNavigatorAPI.connect(origin,id);persist();return id;}
function createVariant(parent,name){if(!parent||!name)return '';let i=1;while(Object.hasOwn(data,'custom:variant-'+i))i++;const id='custom:variant-'+i,old=data[parent];const r=old?sanitize({[id]:old})[id]:{elements:dictionary(),extra:dictionary(),light:{},transition:{}};const row=window.algarSceneCatalog?.rows().find(x=>x.id===parent);r.name=name.slice(0,100);delete r.shortName;r.location=parent;r.variantOf=parent;const asset=old?.background||row?.bg;if(validImage(asset))r.background=asset;data[id]=r;persist();return id;}
function namedRoutes(includeArchived=false){return [...Object.entries(data).filter(([id])=>id.startsWith('custom:')).map(([id,v])=>({id,label:v.name||id,group:isTestScene(id)?'Тестовые сцены':'Новые сцены',state:'ready'})),...(bridge()?.routes()||[]).filter(x=>x.id!=='vestibule').map(x=>({...x,label:aliasFor(x.id)||x.label})),...(window.algarNavigatorStory||[]).map(x=>({id:x.id,label:data[x.id]?.name||x.name,group:'Сюжетные состояния',state:x.status||'ready'}))].filter(x=>includeArchived||!window.algarSceneCatalog?.archived(x.id)).map(x=>({...x,group:window.algarSceneCatalog?.groupFor(x.id)||x.group,label:window.algarSceneCatalog?.titleFor(x.id)||x.label}));}
function syncSceneName(){const k=nameIdentity();if(k!==nameScene){nameScene=k;sceneInput.value=window.algarSceneCatalog?.titleFor(window.algarSceneCatalog.current())||(k.startsWith('custom:')?data[k]?.name:null)||data['@name:'+k]?.name||(k==='scene:directorate-door'?(rec()?.name||'Дверь дирекции'):state().room?aliasFor(state().room):rec()?.name)||'';sceneConfirm.style.color='';}}
function saveSceneName(){
 const catalog=window.algarSceneCatalog;
 if(catalog&&(!checkpointKey()?.startsWith('custom:')||sceneInput.value.trim()))catalog.setTitle(catalog.current(),sceneInput.value.trim());
 if(checkpointKey()?.startsWith('custom:')){const r=rec(true);r.name=sceneInput.value.trim()||r.name;delete r.shortName;persist();bridge()?.refreshName?.();refresh(false);return;}const k=nameIdentity(),v=sceneInput.value.trim();nameScene=k;const record=rec(true);if(v){record.name=v;data['@name:'+k]={name:v,elements:dictionary(),extra:dictionary(),light:{},transition:{}};}else{delete data['@name:'+k];for(const [id,r] of Object.entries(data))if(k==='scene:directorate-door'?['story:admin-deputy','story:beta-access','story:beta-unlock'].includes(id):id===sceneKey()||(state().room&&id.split('|')[0].endsWith(':'+state().room)&&!id.includes('door')))delete r.name;}sceneInput.value=v;persist();sceneConfirm.style.color='#a9e3a1';sceneInput.blur();bridge()?.refreshName?.();refresh(false);renderFields();}
sceneConfirm.onclick=saveSceneName;sceneInput.oninput=()=>{sceneConfirm.style.color='';};sceneInput.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();saveSceneName();}};
function persist(){try{localStorage.setItem(STORAGE,JSON.stringify(data));dirty=false;}catch{say('Хранилище недоступно');}}
window.addEventListener('pagehide',()=>{if(dirty)persist();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&dirty)persist();});
function restoreScene(raw){const k=checkpointKey()||sceneKey(),v=JSON.parse(raw);if(v)data[k]=sanitize({[k]:v})[k];else delete data[k];}
function trimHistory(list){let chars=0;for(let i=list.length-1;i>=0;i--){chars+=list[i].length;if(i<list.length-1&&(chars>2000000||list.length-i>40)){list.splice(0,i+1);break;}}}
function snapshot(){const raw=JSON.stringify(rec()||null);if(undo[undo.length-1]!==raw)undo.push(raw);trimHistory(undo);redo=[];buttons();}
function buttons(){}
function change(k,v){if(!selected)return;const geometry=['scale','rotation','mirror','arrowShape','caption','swipeDirection'].includes(k),center=geometry?fixedButtonCenter(find(selected)):null;item(selected,true)[k]=v;if(k==='swipeMode'||k==='swipeDirection'){sliderDirections.delete(selected);window.algarBetaNativeSliderSync?.();}dirty=true;refresh(false);if(center)snapCurrentButton(center,true);}
function key(e){
 if(e.dataset.aeExtra)return e.dataset.aeExtra;if(e.dataset.aeStableKey)return e.dataset.aeStableKey;
 if(e.id==='p-dialogue')return e.id+':'+(state().dialogue||'default');
 if(e.id)return e.id;
 if(e.dataset.floorTarget)return 'floor:'+e.dataset.floorTarget;
 if(e.dataset.way)return 'way:'+e.dataset.way;
 if(e.dataset.look&&e.dataset.look!=='beta-action')return 'look:'+e.dataset.look;
 if(e.matches('#beta-office-actors img,#committee-katrin-actors img'))return e.parentElement.id+':'+Array.from(e.parentElement.children).indexOf(e);
 return 'control:'+(e.getAttribute('aria-label')||e.dataset.look||Array.from(nav.children).indexOf(e));
}
const sceneArchiveStyle=document.createElement('style');sceneArchiveStyle.textContent='#p-nav button[data-ae-deleted]+.committee-witness,#prologue:not(.algar-editor-active) #p-nav button[data-ae-removed]+.committee-witness{display:none!important}#prologue [data-ae-scene-blocked]{display:none!important;pointer-events:none!important}';sceneArchiveStyle.textContent+='#prologue:not(.algar-editor-active) [data-ae-chain-only]{visibility:hidden!important;pointer-events:none!important}';sceneArchiveStyle.textContent+='#stage #prologue[data-ae-entry-pending]:not(.algar-editor-active) :is(#p-nav button,#p-nav button *,button.ae-extra,button.ae-extra *,#p-door-next,#p-door-next *,#p-switch,#p-switch *,#p-chair,#p-chair *,#committee-map-button,#committee-location,#p-journal-button,.ae-detached-label,#algar-editor-toggle){visibility:hidden!important;pointer-events:none!important}';sceneArchiveStyle.textContent+=`
#stage #prologue:not(.algar-editor-active) :is([data-ae-event-hidden],[data-ae-story-hidden]){visibility:hidden!important;pointer-events:none!important}
#stage #prologue.algar-editor-active button[data-ae-story-hidden][hidden]{display:block!important}
#stage #prologue.algar-editor-active button[data-ae-conditional]:not([data-ae-deleted]){visibility:visible!important;pointer-events:auto!important;opacity:.72!important;filter:none!important;animation:none!important;outline:none!important;box-shadow:none!important;background:transparent!important}
#stage #prologue.algar-editor-active button[data-ae-conditional] :is(.look-diamond,.switch-icon,.chair-icon,.switch-ring,.chair-ring,.note-outer-ring,.look-ring){background:#d9bd8312!important;border:1.5px dashed #f3cf93!important;box-shadow:none!important;animation:none!important}
#stage #prologue.algar-editor-active button[data-ae-conditional] :is(.look-diamond,.switch-icon,.chair-icon)::after{display:none!important}
#stage #prologue.algar-editor-active button[data-ae-conditional] svg :is(path,ellipse,circle,rect,polygon,polyline,line):not(defs *){fill:transparent!important;stroke:#f3cf93!important;stroke-dasharray:2.5 2!important;stroke-opacity:1!important;stroke-linecap:round!important;animation:none!important;vector-effect:non-scaling-stroke}
#stage #prologue.algar-editor-active button[data-ae-conditional] .way-echo{display:none!important}
#stage #prologue.algar-editor-active button.p-hidden-detail[data-ae-conditional]{border:1.5px dashed #f3cf93!important;border-radius:50%!important;aspect-ratio:1!important}
#stage #prologue.algar-editor-active button[data-ae-conditional].algar-editor-selected{outline:2px solid #a9eaff!important;outline-offset:3px!important}
#stage #prologue:not(.algar-editor-active) [data-ae-story-hidden]+.committee-witness,#stage #prologue:not(.algar-editor-active) [data-ae-event-hidden]+.committee-witness{visibility:hidden!important;pointer-events:none!important}
`;document.head.append(sceneArchiveStyle);
const selector='#rem201-irel-guard,#ae-dialogue-actor,button.ae-extra,#p-nav button,#p-door-next,#p-switch,#p-chair,#p-alan,#p-katrin-pose,#beta-office-actors img,#committee-katrin-actors img';
const visible=e=>e.isConnected&&(!e.closest('[hidden]')||active&&e.hasAttribute('data-ae-story-hidden')&&!e.parentElement?.closest('[hidden]'))&&getComputedStyle(e).display!=='none';
const elements=()=>Array.from(root.querySelectorAll(selector)).filter(visible);
const find=k=>elements().find(e=>key(e)===k&&!item(k)?.deleted);
const title=e=>e.getAttribute('aria-label')||({'ae-dialogue-actor':'Персонаж диалога','p-alan':'А́лан','rem201-irel-guard':'Ирэль Каор','p-dialogue':'Окно диалога','p-katrin-pose':'Катрин Крейн'}[e.id])||(e.parentElement.id==='beta-office-actors'?'Персонаж кабинета '+(Array.from(e.parentElement.children).indexOf(e)+1):e.parentElement.id==='committee-katrin-actors'?'Персонаж приёмной '+(Array.from(e.parentElement.children).indexOf(e)+1):key(e));
const props=['transform','transformOrigin','translate','rotate','scale','opacity','filter','width','height'];const labels=new WeakMap();const detached=new Map();const labelOf=e=>e.querySelector('.way-label,.chair-tag,.look-label');
function removeLabel(e){const d=detached.get(e);if(d){d.node.remove();if(d.original)d.original.style.visibility=d.visibility;detached.delete(e);}}
function placeLabel(e,p){if(!(e instanceof HTMLButtonElement)){return;}const original=labelOf(e);const show=p?.caption??!!(original&&!original.hidden);if(!show||p?.deleted||e.hasAttribute('data-ae-deleted')||p?.removed&&!active||!active&&(e.hasAttribute('data-ae-chain-only')||e.hasAttribute('data-ae-event-hidden')||e.hasAttribute('data-ae-story-hidden'))){removeLabel(e);if(original)original.style.visibility=p?.caption===false?'hidden':'';return;}let d=detached.get(e);if(!d){const node=document.createElement('span');node.className='ae-detached-label';node.setAttribute('aria-hidden','true');root.append(node);d={node,original,visibility:original?.style.visibility||''};detached.set(e,d);if(original)original.style.visibility='hidden';}const destination=p?.route||rec()?.extra[key(e)]?.route||e.dataset.floorTarget||e.dataset.way;const value=(p?.kind||nativeKind(e))==='arrow'?(data[destination]?.shortName||namedRoutes().find(x=>(window.algarSceneCatalog?.canonical(x.id)||x.id)===(destination?(window.algarSceneCatalog?.canonical(destination)||destination):''))?.label||original?.textContent||title(e)):(p?.label??original?.textContent??title(e));if(d.node.textContent!==value)d.node.textContent=value;if(d.node.hidden!==!value)d.node.hidden=!value;const mark=e.querySelector('.way-mark,.look-mark,.note-outer-ring,.switch-ring')||e;const b=mark.getBoundingClientRect(),r=root.getBoundingClientRect();d.node.style.left=(b.left+b.width/2-r.left)+'px';d.node.style.top=(b.bottom-r.top+4)+'px';d.node.style.opacity=String((p?.opacity??100)/100);}
const originalVisual=new WeakMap();
function nativeKind(e){if(originalVisual.has(e))return originalVisual.get(e).kind;if(e.id==='p-switch')return 'switch';if(e.matches('.p-hidden-detail,[data-look=note]'))return 'hidden';if(e.matches('.p-way,#p-door-next'))return 'arrow';if(e.matches('[data-look=talk],[data-look=reception]'))return 'chat';if(e.matches('[data-look=beta-action],#p-chair'))return 'hand';return 'eye';}
function restoreVisual(e){const v=originalVisual.get(e);if(!v)return;removeLabel(e);e.className=v.className;delete e.dataset.aeVisual;e.replaceChildren(...v.children);originalVisual.delete(e);}
function visual(e,kind){if(!kind||kind==='original'||kind===nativeKind(e)&&!originalVisual.has(e)&&!e.dataset.aeExtra){restoreVisual(e);return;}if(e.dataset.aeVisual===kind&&originalVisual.has(e))return;restoreVisual(e);originalVisual.set(e,{kind:nativeKind(e),className:e.className,children:Array.from(e.childNodes)});const template=bridge()?.visual(kind);if(!template){originalVisual.delete(e);return;}removeLabel(e);e.classList.remove('p-way','p-look','p-hidden-detail','ae-native-switch','ae-discovered','look-discovered');e.classList.add(...template.className.split(' ').filter(Boolean));e.innerHTML=template.html;e.dataset.aeVisual=kind;for(const n of e.querySelectorAll('[id]')){const old=n.id;n.id='ae-'+(++seq)+'-'+old;for(const x of e.querySelectorAll('[fill],[stroke]'))for(const a of ['fill','stroke'])if(x.getAttribute(a)?.includes('#'+old))x.setAttribute(a,x.getAttribute(a).replace('#'+old,'#'+n.id));}}
function clear(e){arrowShape(e);
 removeLabel(e);restoreVisual(e);delete e.dataset.aeVisual;
 const b=base.get(e);if(b){for(const p of props)e.style[p]=b[p];base.delete(e);}
 const label=labelOf(e);if(label&&labels.has(e)){if(label.textContent!==labels.get(e))label.textContent=labels.get(e);labels.delete(e);}e.removeAttribute('data-ae-deleted');e.removeAttribute('data-ae-removed');e.removeAttribute('data-ae-chain-only');e.removeAttribute('data-ae-conditional');e.removeAttribute('data-ae-event-hidden');e.classList.remove('ae-custom-icon');
 e.querySelector(':scope > .ae-icon-override')?.remove();
}
function depthArrowMarkup(shape,id){
 const side=shape!=='depth',flip=shape==='depth-left'?'translate(100 0) scale(-1 1)':'';
 // Centered perspective silhouette; the side variant is a projective-looking skew, not a curled arrow.
 const d=side?'M72 21 L92 45 L76 42 L76 82 L8 76 L50 40 L32 38 Z':'M50 20 L79 42 L66 42 L83 78 L17 78 L34 42 L21 42 Z';
 const inset=side?'M70.8 27 L83.5 41 L71.8 38.8 L71.8 76.8 L19 73.3 L57 39.4 L43 37.2 Z':'M50 26 L67.8 39 L59.3 39 L75.6 73.5 L24.4 73.5 L40.7 39 L32.2 39 Z';
 const facets=side?'M70.8 27 L19 73.3 L71.8 76.8 Z':'M50 26 L24.4 73.5 L50 68 L75.6 73.5 Z';
 const highlight=side?'M32 38 L72 21 L92 45 M8 76 L76 82':'M21 42 L50 20 L79 42 M17 78 H83';
 const diamond=(x,y,k)=>'<g transform="translate('+x+' '+y+') scale('+k+')"><path d="M0 -7 L5.3 0 L0 7 L-5.3 0Z" fill="url(#'+id+'-gold)" stroke="#916039" stroke-width=".75"/><path d="M0 -4.1 L2.9 0 L0 4.1 L-2.9 0Z" fill="#fff1c5" stroke="#f8dca0" stroke-width=".65"/></g>';
 return '<defs><linearGradient id="'+id+'-gold" x1="0" y1="0" x2=".85" y2="1"><stop stop-color="#fff1c5"/><stop offset=".25" stop-color="#d8a35d"/><stop offset=".48" stop-color="#edcf92"/><stop offset=".7" stop-color="#a36d36"/><stop offset="1" stop-color="#f6d69a"/></linearGradient><linearGradient id="'+id+'-blue" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#7775bd"/><stop offset=".4" stop-color="#404789"/><stop offset="1" stop-color="#222345"/></linearGradient></defs><g transform="'+flip+'"><path class="way-echo" d="'+d+'"/><path d="'+d+'" fill="#372719" stroke="#36271a" stroke-width="3.5" stroke-linejoin="round"/><path d="'+d+'" fill="url(#'+id+'-gold)" stroke="#edc98d" stroke-width="1.15" stroke-linejoin="round"/><path d="'+inset+'" fill="url(#'+id+'-blue)" stroke="#956b41" stroke-width=".85" stroke-linejoin="round"/><path d="'+facets+'" fill="#a5a0e2" opacity=".12"/><path d="'+highlight+'" fill="none" stroke="#fff1c5" stroke-opacity=".85" stroke-width=".8" stroke-linejoin="round"/>'+(side?diamond(23,50,.78)+diamond(89,65,1):diamond(9,53,1)+diamond(91,53,1))+'</g>';
}
function arrowShape(e,shape='straight'){
 const mark=e.querySelector('.way-mark');if(!mark)return;let portal=mark.querySelector('.ae-portal');if(shape==='portal'){if(!portal){portal=document.createElementNS('http://www.w3.org/2000/svg','svg');portal.setAttribute('viewBox','-8 -22 116 132');portal.setAttribute('class','ae-portal');const id='portal-'+(++seq);portal.innerHTML='<defs><linearGradient id="'+id+'" x1="0" y1="0" x2=".85" y2="1"><stop stop-color="#fff1c5"/><stop offset=".48" stop-color="#edcf92"/><stop offset="1" stop-color="#986b3c"/></linearGradient><clipPath id="'+id+'-clip"><path d="M-12 -40H112V55Q50 79 -12 55Z"/></clipPath><filter id="'+id+'-glow" x="-60%" y="-150%" width="220%" height="400%"><feGaussianBlur stdDeviation="3"/></filter></defs><ellipse cx="50" cy="58" rx="35" ry="12" fill="none" stroke="#f9d69f" stroke-width="4" opacity=".65" filter="url(#'+id+'-glow)"/><ellipse cx="50" cy="58" rx="35" ry="12" fill="none" stroke="#f3cf93" stroke-width="1.8"/><g class="rem-portal-detail"><ellipse class="rem-portal-inner" cx="50" cy="58" rx="31" ry="9"/><ellipse class="rem-portal-arc" cx="50" cy="58" rx="36" ry="12.5" pathLength="100" stroke-dasharray="14 8 3 12 20 43"/><g class="rem-portal-sparks"><path d="M17 51l1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5 3-1.5zM83 51l1.2 2.5 2.5 1.2-2.5 1.2-1.2 2.5-1.2-2.5-2.5-1.2 2.5-1.2z"/><circle cx="34" cy="70" r="1.1"/><circle cx="67" cy="47" r="1"/></g></g><g clip-path="url(#'+id+'-clip)"><g class="ae-portal-arrow"><g transform="translate(50 34) rotate(180) scale(.9) translate(-50 -49)"><path d="M50 10 77 44 61 38 61 76 50 88 39 76 39 38 23 44Z" fill="#372719" stroke="#36271a" stroke-width="3.5"/><path d="M50 10 77 44 61 38 61 76 50 88 39 76 39 38 23 44Z" fill="url(#'+id+')" stroke="#edc98d" stroke-width="1.15"/><path d="M50 17 70 40 56.8 34 56.8 73 50 81 43.2 73 43.2 34 30 40Z" fill="none" stroke="#956b41" stroke-width=".8"/><path d="M50 29V75m-5-6 5 6 5-6" fill="none" stroke="#ad814f" stroke-width="1.1"/></g></g></g><path d="M-5 58l4-4 4 4-4 4zM97 58l4-4 4 4-4 4z" fill="#e9c78b" stroke="#9b7044" stroke-width=".6"/>';const modern="<g class=\"rem202-portal\"><defs><radialGradient id=\"PORTAL-core\"><stop stop-color=\"#16174e\" stop-opacity=\".85\"/><stop offset=\".62\" stop-color=\"#302a85\" stop-opacity=\".66\"/><stop offset=\".85\" stop-color=\"#7766ff\" stop-opacity=\".38\"/><stop offset=\"1\" stop-color=\"#6555ff\" stop-opacity=\"0\"/></radialGradient><linearGradient id=\"PORTAL-energy\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop stop-color=\"#a7eaff\"/><stop offset=\".3\" stop-color=\"#8f6bff\"/><stop offset=\".6\" stop-color=\"#f8c7ff\"/><stop offset=\"1\" stop-color=\"#577cff\"/></linearGradient></defs><path d=\"M50 0C11 0 11 96 50 96S89 0 50 0Z\" fill=\"url(#PORTAL-core)\" stroke=\"none\"/><g fill=\"none\" stroke-linecap=\"round\"><path class=\"rem202-halo\" d=\"M50 2C14 2 14 94 50 94S86 2 50 2Z\" stroke=\"#6747ff\" stroke-width=\"9\"/><path class=\"rem202-ring\" d=\"M50 3C16 3 16 93 50 93S84 3 50 3Z\" stroke=\"url(#PORTAL-energy)\" stroke-width=\"3.3\"/><path class=\"rem202-thread\" pathLength=\"100\" d=\"M50 1C9 10 23 83 50 95S91 12 50 1Z\" stroke=\"#c3a9ff\" stroke-width=\"1.5\" stroke-dasharray=\"14 5 3 8 21 49\"/><path class=\"rem202-thread rem202-reverse\" pathLength=\"100\" d=\"M50 4C85 14 82 85 50 93S15 22 50 4Z\" stroke=\"#bceeff\" stroke-width=\"1.9\" stroke-dasharray=\"22 10 4 14 10 40\"/><path class=\"rem202-runes\" d=\"M50 -7C1 -7 1 103 50 103S99 -7 50 -7Z\" stroke=\"#aa8cff\" stroke-width=\".8\" stroke-dasharray=\"1 5\"/><path class=\"rem202-runes\" d=\"M50 -9l3 6-3 6-3-6zM50 93l3 6-3 6-3-6zM10 48l5-3 5 3-5 3zM80 48l5-3 5 3-5 3z\" stroke=\"#d4b8ff\" stroke-width=\"1.2\"/></g><g class=\"rem202-sparks\" fill=\"#e1efff\"><path d=\"M22 18l1 4 4 1-4 1-1 4-1-4-4-1 4-1zM76 68l1 4 4 1-4 1-1 4-1-4-4-1 4-1z\"/><circle cx=\"78\" cy=\"21\" r=\"1.2\"/><circle cx=\"21\" cy=\"76\" r=\"1.4\"/><circle cx=\"63\" cy=\"7\" r=\".9\"/></g><g class=\"rem202-travel\" fill=\"none\" stroke=\"#fff1ce\" stroke-width=\"2.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M39 37L50 48 61 37M39 48L50 59 61 48\"/></g></g>".replaceAll('PORTAL',id+'-rem202');portal.insertAdjacentHTML('beforeend',modern+"<g class=\"rem208-portal-art\"><image class=\"rem208-state rem208-state-0\" x=\"-21\" y=\"-22\" width=\"142\" height=\"142\" href=\"assets/alternate/ui/rem207/portal-0.webp\" preserveAspectRatio=\"xMidYMid meet\"/><image class=\"rem208-state rem208-state-1\" x=\"-21\" y=\"-22\" width=\"142\" height=\"142\" href=\"assets/alternate/ui/rem207/portal-1.webp\" preserveAspectRatio=\"xMidYMid meet\"/><image class=\"rem208-state rem208-state-2\" x=\"-21\" y=\"-22\" width=\"142\" height=\"142\" href=\"assets/alternate/ui/rem207/portal-2.webp\" preserveAspectRatio=\"xMidYMid meet\"/><g class=\"rem208-currents\" fill=\"none\" stroke-linecap=\"round\"><path class=\"rem208-stream\" pathLength=\"100\" d=\"M50 0 C5 6 14 92 50 98 S94 10 50 0Z\" stroke=\"#9affeb\" stroke-width=\"1.5\" stroke-dasharray=\"14 12 3 19 8 44\"/><path class=\"rem208-stream rem208-counter\" pathLength=\"100\" d=\"M50 4 C93 15 74 96 50 94 S7 22 50 4Z\" stroke=\"#c6fffa\" stroke-width=\"1.25\" stroke-dasharray=\"7 8 17 20 3 45\"/><path class=\"rem208-inner-current\" pathLength=\"100\" d=\"M39 22 C77 2 82 66 44 78 C15 88 23 37 50 38 C72 39 64 66 49 57\" stroke=\"#4fe5d4\" stroke-width=\".95\" stroke-dasharray=\"9 16 3 14 5 53\"/></g><g class=\"rem208-sparks\" fill=\"#d5fffa\"><path d=\"M19 18l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM80 79l1 3 3 1-3 1-1 3-1-3-3-1 3-1z\"/><circle cx=\"77\" cy=\"13\" r=\"1.1\"/><circle cx=\"21\" cy=\"88\" r=\".9\"/><circle cx=\"66\" cy=\"5\" r=\".7\"/><circle cx=\"32\" cy=\"97\" r=\".8\"/></g></g>");mark.append(portal);}mark.classList.add('ae-portal-active');return;}mark.classList.remove('ae-portal-active');portal?.remove();const svg=mark.querySelector('svg'),g=svg?.querySelector('.way-shaft>g');if(!g)return;
 shape=normalizeArrowShape(shape)||'straight';
 if(shape==='straight'){
  if(g.dataset.aeShape&&g._aeOriginal!==undefined){g.innerHTML=g._aeOriginal;if(g._aeTransform===null)g.removeAttribute('transform');else g.setAttribute('transform',g._aeTransform);delete g.dataset.aeShape;}if(!g.querySelector('.rem204-arrow'))g.insertAdjacentHTML('beforeend',"<g class=\"rem204-arrow\" fill=\"#352019\" fill-opacity=\".29\" stroke=\"#ffe0a6\" stroke-width=\"1.85\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><g transform=\"rotate(-90 50 49)\"><path d=\"M65 19 Q68 27 74 31 L96 49 65 79 Q63 73 58 69 L80 49 58 29 Q63 26 65 19Z\"/><path d=\"M5 49 C18 43 31 43 42 39 Q48 37 51 34 L69 49 51 64 Q46 59 40 57 C29 54 16 54 5 49Z\"/></g><g class=\"rem208-arrow-art\" transform=\"rotate(-90 50 49)\"><image class=\"rem208-state rem208-state-0\" x=\"-18\" y=\"-19\" width=\"136\" height=\"136\" href=\"assets/alternate/ui/rem207/arrow-0.webp\" preserveAspectRatio=\"xMidYMid meet\"/><image class=\"rem208-state rem208-state-1\" x=\"-18\" y=\"-19\" width=\"136\" height=\"136\" href=\"assets/alternate/ui/rem207/arrow-1.webp\" preserveAspectRatio=\"xMidYMid meet\"/><image class=\"rem208-state rem208-state-2\" x=\"-18\" y=\"-19\" width=\"136\" height=\"136\" href=\"assets/alternate/ui/rem207/arrow-2.webp\" preserveAspectRatio=\"xMidYMid meet\"/></g></g>");return;
 }
 if(g.dataset.aeShape===shape)return;
 if(g._aeOriginal===undefined){g._aeOriginal=g.innerHTML;g._aeTransform=g.getAttribute('transform');}
 // Direction is baked into the perspective shape; the editor rotation remains available.
 g.removeAttribute('transform');
 g.innerHTML=depthArrowMarkup(shape,'ae-depth-'+(++seq))+"<g class=\"rem204-arrow\" fill=\"#352019\" fill-opacity=\".29\" stroke=\"#ffe0a6\" stroke-width=\"1.85\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><g transform=\"rotate(-90 50 49)\"><path d=\"M65 19 Q68 27 74 31 L96 49 65 79 Q63 73 58 69 L80 49 58 29 Q63 26 65 19Z\"/><path d=\"M5 49 C18 43 31 43 42 39 Q48 37 51 34 L69 49 51 64 Q46 59 40 57 C29 54 16 54 5 49Z\"/></g><g class=\"rem208-arrow-art\" transform=\"rotate(-90 50 49)\"><image class=\"rem208-state rem208-state-0\" x=\"-18\" y=\"-19\" width=\"136\" height=\"136\" href=\"assets/alternate/ui/rem207/arrow-0.webp\" preserveAspectRatio=\"xMidYMid meet\"/><image class=\"rem208-state rem208-state-1\" x=\"-18\" y=\"-19\" width=\"136\" height=\"136\" href=\"assets/alternate/ui/rem207/arrow-1.webp\" preserveAspectRatio=\"xMidYMid meet\"/><image class=\"rem208-state rem208-state-2\" x=\"-18\" y=\"-19\" width=\"136\" height=\"136\" href=\"assets/alternate/ui/rem207/arrow-2.webp\" preserveAspectRatio=\"xMidYMid meet\"/></g></g>";const modern=g.querySelector('.rem204-arrow');modern?.setAttribute('transform','translate(50 49) rotate('+(shape==='depth-left'?-55:shape==='depth-right'?55:0)+') scale(.9 .7) translate(-50 -49)');g.dataset.aeShape=shape;
}
function apply(e,p){
 e.toggleAttribute('data-ae-chain-only',e instanceof HTMLButtonElement&&!!(linkedDialogue(p)||p)?.dialogueAfter&&!guardStoryNative(e));
 const destination=p?.route||rec()?.extra[key(e)]?.route||e.dataset.floorTarget;e.toggleAttribute('data-ae-scene-blocked',!!destination&&!!window.algarSceneCatalog?.archived(destination));
 if(!p){arrowShape(e);if(base.has(e))clear(e);return;}if(e instanceof HTMLButtonElement)visual(e,p.kind||({arrow:'arrow',eye:'eye',hand:'hand',chat:'chat'}[p.icon]));
 arrowShape(e,p.arrowShape||'straight');if(!base.has(e))base.set(e,Object.fromEntries(props.map(k=>[k,e.style[k]])));
 const b=base.get(e),r=root.getBoundingClientRect(),f=(p.scale??100)/100;
 e.style.translate='none';e.style.rotate='none';e.style.scale='none';
 e.style.transformOrigin='50% 50%';const native=b.transform|| (e instanceof HTMLButtonElement?'translate(-50%,-50%)':'');e.style.transform='translate('+((p.x||0)*r.width/100)+'px,'+((p.y||0)*r.height/100)+'px) '+(native==='none'?'':native)+' rotate('+(p.rotation||0)+'deg) scale('+(p.mirror?-f:f)+','+f+')';
 e.style.opacity=p.opacity===undefined?b.opacity:String(p.opacity/100);
 e.style.filter=(p.brightness!==undefined?'brightness('+p.brightness+'%) ':'')+(p.glow?'drop-shadow(0 0 '+(p.glow/8)+'px '+(p.glowInvert?'#080604':'#ffd88c')+')':'')||b.filter;
 e.style.width=p.width?p.width+'%':b.width;e.style.height=p.height?p.height+'%':b.height;
 if(p.kind==='power')e.setAttribute('aria-pressed',String(!!p.powerOn));e.toggleAttribute('data-ae-deleted',!!p.deleted||!!(p.dialogueRef&&rec()?.elements?.[p.dialogueRef]?.deleted));e.toggleAttribute('data-ae-removed',!!p.removed);if(p.kind==='switch'&&e.id!=='p-switch')e.dataset.swipeDirection=window.algarBetaSliderDirection?.(e)||'up';
 const label=labelOf(e);if(label){if(!labels.has(e))labels.set(e,label.textContent);const canon=id=>id?(window.algarSceneCatalog?.canonical(id)||id):'';const target=namedRoutes().find(x=>canon(x.id)===canon(p.route||e.dataset.floorTarget||e.dataset.way));const value=(p.kind||nativeKind(e))==='arrow'?(target?.label||labels.get(e)):(p.label??labels.get(e));if(label.textContent!==value)label.textContent=value;}

}
function makeExtra(k,config){
 let e=extras.get(k);if(e&&e.isConnected)return e;
 const source=find(config.source);
 if(source&&source instanceof HTMLButtonElement){
  e=source.cloneNode(true);
  for(const n of [e,...e.querySelectorAll('[id]')])if(n.id){const prev=n.id,next=k+'-'+prev;n.id=next;for(const p of e.querySelectorAll('[fill],[stroke],[href]'))for(const a of ['fill','stroke','href'])if(p.getAttribute(a)?.includes('#'+prev))p.setAttribute(a,p.getAttribute(a).replace('#'+prev,'#'+next));}
  e.removeAttribute('data-ae-removed');e.classList.remove('algar-editor-selected','ae-custom-icon');e.querySelector('.ae-icon-override')?.remove();
  const b=base.get(source);if(b)for(const p of props)e.style[p]=b[p];
 }else{
  e=document.createElement('button');e.type='button';e.className='p-way';e.style.left='50%';e.style.top='70%';e.innerHTML='<span class="way-mark" aria-hidden="true" style="font-size:2em;color:#f4d8a4">↑</span><span class="way-label"></span>';
 }
 e.classList.add('ae-extra');e.dataset.aeExtra=k;const label=source?title(source):(item(k)?.label||namedRoutes().find(x=>x.id===config.route)?.label||types.find(([id])=>id===item(k)?.kind)?.[1]||'Взаимодействие');e.setAttribute('aria-label',label);if(!source&&e.querySelector('.way-label'))e.querySelector('.way-label').textContent=label;
 (nav.hidden?root:nav).append(e);extras.set(k,e);return e;
}
function applyLight(r){
 const p={},a=(p.intensity||0)/100;
 light.style.backgroundColor=p.color||'#ffc67a';light.style.opacity=String(a);
 light.style.setProperty('--ae-low',String(a*(1-(p.pulse||0)/100)));light.style.setProperty('--ae-high',String(a));
 light.classList.toggle('ae-pulse',a>0&&p.pulse>0);
}
// Give built-in conversations stable IDs. Never overwrite an edited or trashed entry.
function witnessDefaults(){
 if(nav.hidden||root.hidden||state().mode!=='committee')return;
 for(const button of nav.querySelectorAll('button[data-witness]:not([data-ae-extra])')){
  const person=window.algarWitnesses.find(p=>p.id===button.dataset.witness);
  if(!person)continue;
  const r=rec(true),k=key(button),ref='dialogue-'+k;
  if(own(r.elements,k)||own(r.elements,ref))continue;
  r.elements[ref]={dialogueName:person.name,lines:person.lines.map(line=>({...line})),dialogueScale:100,dialoguePresentation:'classic'};
  r.elements[k]={kind:'chat',dialogueRef:ref,caption:false,label:person.name};
 }
}
function refresh(rebuild=true){
 syncEntryGate();syncNativeHiddenControls();
 if(bridge()?.dialoguePreviewActive?.())return;
 witnessDefaults();
 const k=checkpointKey()||sceneKey(),r=rec();syncSceneName();renderArtLayers(k,r);
 if(k!==lastScene){newButtonKey='';if(lastScene){histories.delete(lastScene);histories.set(lastScene,{undo,redo});}const h=histories.get(k);histories.delete(k);undo=h?.undo||[];redo=h?.redo||[];while(histories.size>3)histories.delete(histories.keys().next().value);sliderDirections.clear();for(const e of root.querySelectorAll(selector))clear(e);for(const e of extras.values())e.remove();extras.clear();selected='';drag=pinch=null;touches.clear();lastScene=k;lastSignature='';}
 for(const [id,e] of extras)if(!r?.extra[id]){e.remove();extras.delete(id);}
 for(const [id,c] of Object.entries(r?.extra||{}))makeExtra(id,c);
 const list=elements();migrateSceneEffect(r,list);for(const e of detached.keys())if(!list.includes(e))removeLabel(e);
 for(const e of list){const p=item(key(e));apply(e,p);applyAppearance(e,p);placeLabel(e,p);e.classList.toggle('algar-editor-selected',active&&key(e)===selected);e.toggleAttribute('data-ae-new-button',active&&key(e)===newButtonKey);}
 applyLight(null);
 const sig=list.map(e=>key(e)).join('|');
 if(active&&rebuild&&sig!==lastSignature){lastSignature=sig;renderList(list);renderFields();}
}
function renderTrash(){const box=q('#ae-trash-list');box.replaceChildren();for(const [k,p] of Object.entries(rec()?.elements||{})){if(!p.deleted||p.permanent)continue;const row=document.createElement('div'),b=document.createElement('button');row.textContent=p.trashName||k;b.textContent='Вернуть';b.onclick=()=>{snapshot();delete p.deleted;delete p.trashName;delete p.removed;selected=k;lastSignature='';refresh();persist();renderFields();};const del=document.createElement('button');del.textContent='Удалить окончательно';del.onclick=()=>{if(!confirm('Удалить элемент окончательно?'))return;const r=rec();if(r.extra[k]){delete r.extra[k];delete r.elements[k];extras.get(k)?.remove();extras.delete(k);}else{p.permanent=true;}undo=[];redo=[];lastSignature='';refresh();persist();renderFields();};row.append(b,del);box.append(row);}if(!box.children.length)box.textContent='Корзина пуста';}
function renderList(list=elements()){

 if(!find(selected))selected='';renderTrash();
}
function control(parent,label,value,min,max,step,callback,magnet=null){
 const l=document.createElement('label'),s=document.createElement('span'),i=document.createElement('input');const o=document.createElement('output');l.className='ae-range';s.textContent=label;o.textContent=value;i.type='range';i.min=min;i.max=max;i.step=step;i.value=value;
 i.addEventListener('pointerdown',snapshot);i.addEventListener('keydown',e=>{if(!e.repeat)snapshot();});
 i.addEventListener('input',()=>{let v=+i.value;if(magnet!==null&&Math.abs(v-magnet)<=Math.max(step,(max-min)*.025)){v=magnet;i.value=String(v);}o.textContent=i.value;callback(v);});i.addEventListener('change',persist);l.append(s,i,o);parent.append(l);
}
function selectControl(parent,label,value,options,callback){
 const l=document.createElement('label'),i=document.createElement('select');l.append(document.createTextNode(label));
 for(const [v,t] of options)i.add(new Option(t,v));i.value=value;
 i.onchange=()=>{snapshot();callback(i.value);persist();};l.append(i);parent.append(l);
}
const dialogueWindow=document.createElement('section');dialogueWindow.id='ae-dialogue-window';dialogueWindow.hidden=true;root.append(dialogueWindow);new MutationObserver(()=>{if(dialogueWindow.hidden&&dialogueWindow.childNodes.length)dialogueWindow.replaceChildren();}).observe(dialogueWindow,{attributes:true,attributeFilter:['hidden']});
const colorKey='algar.beta.dialogueColors';let characterColors={};try{characterColors=JSON.parse(localStorage.getItem(colorKey)||'{}')||{};}catch{}
const charColor=id=>/^#[0-9a-f]{6}$/i.test(characterColors[id]||'')?characterColors[id]:['#b98b52','#668eae','#9a759e','#719a85','#ba7777'][Array.from(id||'').reduce((n,c)=>n+c.charCodeAt(0),0)%5];
let thoughtsOnly=false;
const guardStoryRecord='story:guard';
const guardStoryKey=(phase,lang)=>'script:guard-'+phase+'-'+lang;
function guardStorySaved(phase,lang){return data[guardStoryRecord]?.elements?.[guardStoryKey(phase,lang)];}
function guardStoryPhase(id){return /^script:guard-(first|repeat)-(ru|en|es)$/.exec(id||'');}
function guardSourceRecord(scope,id){
 const p=data[scope]?.elements?.[id];return p&&!p.deleted&&!guardStoryPhase(id)&&Array.isArray(p.lines)?p:null;
}
function guardSourceScopes(){
 return [...new Set([bridge()?.guardStoryAvailable?.()?(checkpointKey()||sceneKey()):'', 'story:guard','2:guard|guard','2|guard','story:floor:guard','story:guard-talk','story:guard-denial','story:guard-repeat'].filter(Boolean))];
}
function legacyGuardSource(){
 for(const scope of guardSourceScopes()){
  const b=data[scope]?.elements?.['look:talk'];if(!b||b.deleted)continue;
  const id=b.dialogueRef||'look:talk',p=guardSourceRecord(scope,id);if(p?.lines.some(r=>dialogueRowPlayable(r)))return {scope,id};
 }return null;
}
function renderGuardSource(parent,phase,lang,id){
 const b=guardStorySaved(phase,lang);if(!b)return;
 const wrap=document.createElement('label'),select=document.createElement('select'),hint=document.createElement('small');wrap.append('Какой диалог воспроизводится в игре');
 const value=JSON.stringify([b.guardSourceScene||'',b.guardSourceId||'']);
 select.add(new Option('Сюжетный диалог (редактируется здесь)',JSON.stringify(['',''])));
 for(const scope of guardSourceScopes())for(const [ref,p] of Object.entries(data[scope]?.elements||{})){
  if((isDialogueId(ref)||ref==='look:talk')&&guardSourceRecord(scope,ref))select.add(new Option((p.dialogueName||p.label||'Разговор с охраной')+' · '+scope,JSON.stringify([scope,ref])));
 }
 if(!Array.from(select.options).some(o=>o.value===value))select.add(new Option('Сохранённая связь недоступна',value));
 select.value=value;hint.textContent='Выбранный диалог используется и в игре, и в навигаторе. Старые реплики не удаляются.';
 select.onchange=()=>{const [scope,ref]=JSON.parse(select.value);if(ref&&!guardSourceRecord(scope,ref))return;b.guardSourceScene=scope;b.guardSourceId=ref;dirty=true;persist();drawDialogue(id);};
 wrap.append(select,hint);parent.append(wrap);
}
function restoreGuardVoss(){const marker='algar.beta.guard-voss-recovery-406';try{if(localStorage.getItem(marker))return;const id='script:guard-first-ru',scope='story:guard',saved={"lines":[{"speaker":"irel","text":"Алан, друууужище! Приветствую тебя! Как твои дела?!","pose":"assets/characters/irel/cast-3.webp","side":"right","thought":false,"hideAfter":false,"actorX":70.40632455205319,"actorY":null,"actorFloor":null,"actorSize":null,"windowX":0,"windowY":0,"windowScale":100,"actorOffsetY":5.549633690337186,"magicOff":true},{"speaker":"alan","text":"Привет, Каор, у меня всё хорошо. Надеюсь у тебя так же..","pose":"assets/characters/alan/cast-3.webp","side":"left","thought":false,"hideAfter":false,"actorX":30.456575808334602,"actorY":null,"actorFloor":null,"actorSize":null,"windowX":0,"windowY":0,"windowScale":100,"actorOffsetY":0.8121415156591038,"magicOff":true},{"speaker":"irel","text":"Слуууушай… я пока  регистрировала своего задержанного у мадам Восс, его уже увели в комнату допроса к тебе, я пройду с ним пообщаюсь? Откроешь дверь?","pose":"assets/characters/irel/cast-2.webp","side":"right","thought":false,"hideAfter":false,"actorX":70.58398050860362,"actorY":null,"actorFloor":null,"actorSize":null,"windowX":0,"windowY":0,"windowScale":100,"actorOffsetY":5.459395744152863},{"speaker":"alan","text":"Мне кажется, дело отдали другому следователю…  у тебя точно есть допуск?","pose":"assets/characters/alan/cast-12.webp","side":"left","thought":false,"hideAfter":false,"actorX":28.756154509923356,"actorY":null,"actorFloor":null,"actorSize":116,"windowX":0,"windowY":0,"windowScale":100,"actorOffsetY":8.30189104895973},{"speaker":"irel","text":"Допуск? Конечно есть… Это же я задержала этого нарушителя и привела в Комитет.","pose":"assets/characters/irel/cast-5.webp","side":"right","thought":false,"hideAfter":false,"actorX":68.57900614182022,"actorY":null,"actorFloor":null,"actorSize":null,"windowX":0,"windowY":0,"windowScale":100,"actorOffsetY":7.489749533300623},{"speaker":"alan","text":"И всё же, дай мне пару мигов я все проверю.","pose":"assets/characters/alan/cast-19.webp","side":"left","thought":false,"hideAfter":false,"actorX":28.578498553372924,"actorY":null,"actorFloor":null,"actorSize":120,"windowX":0,"windowY":0,"windowScale":100,"actorOffsetY":11.189505326858761},{"speaker":"alan","text":"Так и знал - тебя нет в списке, это дело назначено на следователя Брайк. Ирэль, ты опять суёшь свой нос не в своё дело?","pose":"assets/characters/alan/cast-20.webp","side":"left","thought":false,"hideAfter":false,"actorX":29.619054870311153,"actorY":null,"actorFloor":null,"actorSize":114,"windowX":0,"windowY":0,"windowScale":100,"actorOffsetY":5.639871636521543,"magicOff":true},{"rowType":"magic","magicOnly":true,"magicAnchor":"previous","speaker":"","text":"","effects":[{"magicId":"admission","magicGlow":true,"magicSound":true,"magicX":95.64728803819932,"magicY":13.965890459981578,"magicAngle":18,"magicAlpha":100,"magicLines":2,"magicGlowX":87.57345316925523,"magicGlowY":22.05198223308419,"magicGlowSize":77}]},{"speaker":"irel","text":"Я думаю, в административном корпусе что-то перепутали с разрешениями. А́лан, ну будь душкой, разреши пожалуйста пройти.","pose":"assets/characters/irel/cast-17.webp","side":"right","thought":false,"hideAfter":false,"actorX":69.18811227856455,"actorY":null,"actorFloor":null,"actorSize":null,"windowX":0,"windowY":0,"windowScale":100,"actorOffsetY":6.767845963825864},{"speaker":"alan","text":"Ирэль, ты же знаешь наши порядки и помнишь о своих проблемах в Комитете? ","pose":"assets/characters/alan/alan-talk-3-v1.webp","side":"left","thought":false,"hideAfter":false,"actorX":30.532714075427645,"actorY":null,"actorFloor":null,"actorSize":null,"windowX":0,"windowY":0,"windowScale":100,"actorOffsetY":1.2633312465808426},{"speaker":"irel","text":"Мог и не напоминать лишний раз. Я и так у вас тут как прокажённая. Значит, не дашь мне войти?","pose":"assets/characters/irel/cast-9.webp","side":"right","thought":false,"hideAfter":false,"actorX":71.95446931627836,"actorY":null,"actorFloor":null,"actorSize":109,"windowX":0,"windowY":0,"windowScale":100,"actorOffsetY":4.286302443756384},{"speaker":"alan","text":"К сожалению, нет, не пропущу!","pose":"assets/characters/alan/cast-7.webp","side":"left","thought":false,"hideAfter":false,"actorX":29.009948733566823,"actorY":null,"actorFloor":null,"actorSize":null,"windowX":0,"windowY":0,"windowScale":100,"actorOffsetY":3.0229711971755493,"choices":[]},{"speaker":"irel","text":"","rowType":"choices","noPrevious":false,"pose":"assets/characters/irel/cast-18.webp","side":"right","thought":false,"hideAfter":false,"actorX":71.95446931627836,"actorY":null,"actorFloor":null,"actorSize":109,"windowX":0,"windowY":0,"windowScale":100,"actorOffsetY":4.286302443756384,"choices":[{"text":"А если мы сделаем вид, что меня нет в списке?","reply":"Не испытывай моё терпение, Каор. Ты прекрасно знаешь, чем это для меня закончится.","speaker":"irel","responder":"alan","target":"","moodDelta":-20,"angry":true,"reactionPose":"assets/characters/alan/cast-8.webp","outcomes":[]},{"text":"А ты не знаешь, кто именно запретил мне допрос?","reply":"Я не знаю, это распоряжение руководства.","speaker":"irel","responder":"alan","target":"","moodDelta":0,"angry":false,"reactionPose":"assets/characters/alan/cast-12.webp","outcomes":[]},{"text":"Ладно. Не хочу создавать тебе проблем.","reply":"Спасибо, Ирэль. Я бы помог, если бы мог.","speaker":"irel","responder":"alan","target":"","moodDelta":15,"angry":false,"reactionPose":"assets/characters/alan/alan-talk-4-v1.webp","outcomes":[]}]}],"dialogueName":"Первый разговор с охраной","guardFull":true,"dialogueScale":165,"dialogueX":0.46063651591289734,"dialogueY":100,"transitionEffect":null};const current=data[scope]?.elements?.[id];if(current?.lines?.some(r=>/мадам Восс/i.test(r.text||''))&&!current.guardSourceId){localStorage.setItem(marker,'1');return;}const backup=JSON.stringify(data);localStorage.setItem('algar.beta.before-guard-voss-recovery-406',backup);const r=data[scope]||(data[scope]={elements:dictionary(),extra:dictionary(),light:{},transition:{}});const restored=sanitize({[scope]:{elements:{[id]:saved},extra:{},light:{},transition:{}}})[scope].elements[id];if(!restored?.lines?.length)throw Error('recovery');r.elements[id]={...restored,guardFull:true,guardSourceScene:'',guardSourceId:''};persist();if(!dirty)localStorage.setItem(marker,'1');}catch(err){console.warn('Guard recovery:',err);}}
function guardStoryData(phase,language,create=false){
 if(phase==='first'&&language==='ru')restoreGuardVoss();
 const story=bridge()?.guardStory?.(phase);if(!story||story.language!==language)return null;
 const old=guardStorySaved(phase,language);const migrateChoices=p=>{if(phase==='first'&&p?.lines?.length){const defaults=bridge()?.defaultGuardChoices?.()||[];if(!p.lines.some(r=>r.rowType==='choices'))p.lines=bridge()?.ensureGuardFinalQuestions?.(p.lines,defaults)||p.lines;for(const row of p.lines)for(const o of row.choices||[]){const d=defaults.find(x=>x.text===o.text&&x.responder===o.responder);if(d){if(!Number.isFinite(o.moodDelta))o.moodDelta=d.moodDelta;if(typeof o.angry!=='boolean')o.angry=d.angry;if(!Array.isArray(o.outcomes)&&o.reply===d.reply&&o.target===d.target)o.outcomes=d.outcomes;}}p.lines=bridge()?.upgradeGuardMoodRows?.(p.lines)||p.lines;}return p;};if(old?.guardFull)return migrateChoices(guardSourceRecord(old.guardSourceScene,old.guardSourceId)||old);
 const record={dialogueName:story.title,guardFull:true,dialoguePresentation:old?.dialoguePresentation==='history'?'history':'classic',dialogueScale:old?.dialogueScale??100,dialogueX:old?.dialogueX??0,dialogueY:old?.dialogueY??0,lines:(old?.lines?.length?(bridge()?.guardLegacyRows?.(phase)||story.rows):story.rows).map((r,i)=>({...r,text:typeof old?.lines?.[i]?.text==='string'?old.lines[i].text:r.text}))};
 if(phase==='first'){const legacy=legacyGuardSource();if(legacy){record.guardSourceScene=legacy.scope;record.guardSourceId=legacy.id;}}
 if(create){if(!own(data,guardStoryRecord))data[guardStoryRecord]={elements:dictionary(),extra:dictionary(),light:{},transition:{}};data[guardStoryRecord].elements[guardStoryKey(phase,language)]=record;dirty=true;persist();}
 return migrateChoices(guardSourceRecord(record.guardSourceScene,record.guardSourceId)||record);
}
window.algarBetaGuardLine=(phase,lang,index)=>guardStoryData(phase,lang,false)?.lines?.[index]?.text;
window.algarBetaGuardDialogue=(phase,lang)=>guardStoryData(phase,lang,false);
function guardStoryNative(el){return !!el&&!el.dataset.aeExtra&&el.dataset.look==='talk'&&bridge()?.guardStoryAvailable?.();}
function nativeConversationControl(el){
 if(!el||el.dataset.aeExtra||inTestScene())return '';
 return el.dataset.look==='reception'&&[13,14].includes(window.algarBetaNativeDialogueScene?.())?'katrin':'';
}
function openNativeConversation(id){
 nativeSelection=id;thoughtsOnly=false;
 openDialogue(nativeEditKey(id,'all'));
}
function appendNativeConversationControl(parent,id){
 const source=window.algarBetaNativeDialogueRows?.(id)||[];
 if(!source.length)return;
 const record=inspectionGroupRecord(id,false),label=record?.dialogueName||window.algarBetaNativeDialogueCatalog?.().find(x=>x.id===id)?.label||id;
 const b=document.createElement('button');b.type='button';b.textContent='Редактор: '+label+' ('+(record?.lines?.length??source.length)+' реплик)';
 b.onclick=ev=>{ev.preventDefault();ev.stopPropagation();openNativeConversation(id);};parent.append(b);
}
function openGuardStory(phase){const story=bridge()?.guardStory?.(phase);if(!story)return;guardStoryData(phase,story.language,true);thoughtsOnly=false;openDialogue(guardStoryKey(phase,story.language));}
function editableDialogue(id){return isDialogueId(id)||!!guardStoryPhase(id)||!!nativeEditParts(id);}
function dialogueRecord(id){const native=nativeEditParts(id);if(native)return nativeEditRecord(native[0],native[1],true);const m=guardStoryPhase(id);return m?guardStoryData(m[1],m[2],true):isDialogueId(id)?namedDialogue(id):item(id,true);}
function dialoguePreview(id,rows,origin,layout,settings){
 settings={...settings,preview:true,presentation:dialogueRecord(id)?.dialoguePresentation==='history'?'history':'classic'};
 const m=guardStoryPhase(id),api=bridge();const previewSettings=!layout?{...settings,onEnd:()=>{mode(true);openDialogue(id);}}:settings;const started=m?api?.guardPreview?.(rows,layout,previewSettings):api?.customDialogue?.(rows,origin,layout,previewSettings);
 if(!started){mode(true);openDialogue(id);say('Не удалось открыть просмотр диалога');}return started;
}

const isDialogueId=id=>typeof id==='string'&&/^dialogue-[a-z0-9-]{1,80}$/.test(id);
function dialogueCatalog(r=rec()){return Object.entries(r?.elements||{}).filter(([id,p])=>isDialogueId(id)&&!p.deleted&&typeof p.dialogueName==='string').map(([id,p])=>({id,name:p.dialogueName||'Без названия',record:p}));}
function namedDialogue(id,r=rec()){return isDialogueId(id)?dialogueCatalog(r).find(x=>x.id===id)?.record:null;}
function linkedDialogue(p,r=rec()){return namedDialogue(p?.dialogueRef,r);}
function dialogueButtons(id,r=rec()){return Object.entries(r?.elements||{}).filter(([k,p])=>!isDialogueId(k)&&!p.deleted&&(p.dialogueRef===id||p.passage?.id===id)).map(([k])=>k);}
function dialogueOrigin(id){const native=nativeEditParts(id);if(native)return native[0].startsWith('inspection:')?find('look:'+native[0].slice(11))||null:elements().find(e=>nativeConversationControl(e)===native[0])||null;if(guardStoryPhase(id))return elements().find(guardStoryNative)||null;return isDialogueId(id)?dialogueButtons(id).map(find).find(Boolean)||null:find(id);}
function makeDialogue(name='',lines=[]){
 const r=rec(true);let n=1;const list=dialogueCatalog(r);while(list.some(x=>x.name==='Диалог №'+n))n++;
 let id;do{id='dialogue-'+Date.now().toString(36)+'-'+(++seq).toString(36);}while(own(r.elements,id));
 r.elements[id]={dialogueName:name.trim().slice(0,100)||'Диалог №'+n,lines:lines.map(x=>({...x})),dialogueScale:100,dialogueX:0,dialogueY:0,dialoguePresentation:'classic'};return id;
}
function attachNamedDialogue(k,id){
 const r=rec(true),p=r.elements[k]||(r.elements[k]={});if(!namedDialogue(id,r))return false;
 // Keep legacy lines as a recoverable backup; linked dialogue takes precedence.
 p.dialogueRef=id;dirty=true;persist();return true;
}
function ensureNamedDialogue(k,name=''){
 const r=rec(true),p=r.elements[k]||(r.elements[k]={});const existing=linkedDialogue(p,r);
 if(existing){if(name.trim())existing.dialogueName=name.trim().slice(0,100);dirty=true;persist();return p.dialogueRef;}
 const id=makeDialogue(name||p.dialogueName||p.label||'',p.lines||[]);if(Number.isFinite(p.dialogueScale))r.elements[id].dialogueScale=p.dialogueScale;if(p.dialoguePresentation==='history')r.elements[id].dialoguePresentation='history';for(const k of ['dialogueX','dialogueY'])if(Number.isFinite(p[k]))r.elements[id][k]=p[k];for(const field of ['dialogueAfter','dialogueEntryScene','dialogueEntryPinned','dialogueOrder'])if(own(p,field)){r.elements[id][field]=p[field];delete p[field];}for(const q of Object.values(r.elements))if(q.dialogueAfter===k)q.dialogueAfter=id;attachNamedDialogue(k,id);return id;
}
// A chain is stored in the destination record, with stable predecessor IDs.
const SCENE_ENTRY='@scene-entry';
const orderOf=p=>Number.isFinite(p?.dialogueOrder)?p.dialogueOrder:100000;
const orderedEntries=entries=>entries.sort((a,b)=>orderOf(a.record)-orderOf(b.record));
function chainEntries(r=rec()){
 return orderedEntries(Object.entries(r?.elements||{}).filter(([id,p])=>!p.deleted&&!guardStoryPhase(id)&&(isDialogueId(id)||(!p.dialogueRef&&(p.kind==='eye'||p.kind==='chat'||Array.isArray(p.lines))))).map(([id,p])=>({id,record:p,thought:p.kind==='eye'||!!(p.lines?.length&&p.lines.every(x=>x.thought)),name:p.dialogueName||p.label||(!isDialogueId(id)&&find(id)?title(find(id)):id)})));
}
function chainError(entries,id,after){
 if(!after||after===SCENE_ENTRY)return '';
 if(after===id)return 'Диалог не может запускать сам себя.';
 if(entries.some(x=>x.id!==id&&x.record.dialogueAfter===after))return 'После этого блока уже назначено продолжение. Сначала измените его связь.';
 const links=new Map(entries.map(x=>[x.id,x.record.dialogueAfter]));links.set(id,after);
 const seen=new Set();let cur=id;
 while(cur){if(seen.has(cur))return 'Эта связь создаёт бесконечный цикл.';seen.add(cur);cur=links.get(cur);}
 return '';
}
function chainNativeSources(){
 const s=state(),all=window.algarBetaNativeDialogueCatalog?.()||[],result=[];
 if(s.mode==='guard'){
  result.push({id:'native:guard-first',name:'Сюжет: первый разговор с охраной'},{id:'native:guard-repeat',name:'Сюжет: повторный отказ охраны'});
  for(const x of all.filter(x=>x.id.startsWith('inspection:')||x.id==='note-reaction'))result.push({id:'native:'+x.id,name:x.label});
 }else if(s.mode==='hall')for(const x of all.filter(x=>x.id.startsWith('hall:')))result.push({id:'native:'+x.id,name:x.label});
 else if(s.mode==='admin')for(const x of all.filter(x=>x.id.startsWith('admin:')||x.id==='katrin'))result.push({id:'native:'+x.id,name:x.label});
 return result;
}
function renderChainChoice(parent,id,p){
 // Native scripted steps retain their original progression.
 if(guardStoryPhase(id)||nativeEditParts(id))return;
 const wrap=document.createElement('div'),select=document.createElement('select'),hint=document.createElement('small'),label=document.createElement('label'),row=document.createElement('div'),pin=document.createElement('button');
 label.textContent='Запуск диалога / мысли';label.append(select);row.className='ae-entry-trigger';pin.type='button';pin.className='ae-entry-pin';
 pin.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3 21 8M18 5l-5 5 1 4-2 2-4-4-4 4m4-4-4-4 2-2 4 1 5-5M4 20l5-5"/></svg>';
 const entries=chainEntries(),choices=[...entries.filter(x=>x.id!==id&&x.record.lines?.some(r=>dialogueRowPlayable(r))).map(x=>({id:x.id,name:(x.thought?'Мысли: ':'Диалог: ')+x.name})),...chainNativeSources()];
 select.add(new Option('Обычный запуск (по кнопке)',''));select.add(new Option('После перехода на эту сцену',SCENE_ENTRY));
 for(const x of choices)select.add(new Option('После: '+x.name,x.id));
 if(p.dialogueAfter&&p.dialogueAfter!==SCENE_ENTRY&&!choices.some(x=>x.id===p.dialogueAfter))select.add(new Option('Связь недоступна: '+p.dialogueAfter,p.dialogueAfter));
 select.value=p.dialogueAfter||'';
 const info=()=>{const isEntry=select.value===SCENE_ENTRY;pin.hidden=!isEntry;pin.setAttribute('aria-pressed',String(isEntry&&!!p.dialogueEntryPinned));pin.title=pin.getAttribute('aria-pressed')==='true'?'Открепить: показывать только один раз за прохождение':'Закрепить: показывать при каждом входе на сцену';pin.setAttribute('aria-label',pin.title);
 hint.textContent=isEntry?(p.dialogueEntryPinned?'Закреплено: при каждом новом входе на эту сцену.':'Один раз за прохождение, при первом входе на эту сцену.')+' Кнопка скрыта в игре.':select.value?'Автоматически после последней реплики выбранного блока. Кнопка этого блока скрыта в игре, но доступна в редакторе.':'Существующие условия запуска не меняются.';};
 const save=()=>{dirty=true;persist();refresh(false);info();};
 select.onchange=()=>{const value=select.value,error=chainError(chainEntries(),id,value);if(error){select.value=p.dialogueAfter||'';hint.textContent=error;return;}snapshot();if(value)p.dialogueAfter=value;else delete p.dialogueAfter;if(value===SCENE_ENTRY)p.dialogueEntryScene=entrySceneIdentity();else{delete p.dialogueEntryScene;delete p.dialogueEntryPinned;}save();};
 pin.onclick=()=>{if(select.value!==SCENE_ENTRY)return;snapshot();p.dialogueEntryPinned=!p.dialogueEntryPinned;p.dialogueEntryScene=entrySceneIdentity();save();};
 row.append(label,pin);wrap.append(row,hint);parent.append(wrap);info();
}
// A visit is a physical scene, not a render, a speaker change or a dialogue mode.
function entrySceneIdentity(){return bridge()?.entrySceneKey?.()||'';}
let entryVisit=null;const entrySeen=new Set();
function entryCandidates(identity,scope,records=data){
 const result=[];
 for(const [owner,r] of Object.entries(records)){
  if(owner.startsWith('@')||isTestScene(owner)!==isTestScene(identity))continue;
  for(const entry of chainEntries(r)){
   const p=entry.record;
   if(p.dialogueAfter===SCENE_ENTRY&&(p.dialogueEntryScene===identity||!p.dialogueEntryScene&&owner===scope)&&p.lines?.some(row=>dialogueRowPlayable(row)))result.push({...entry,owner,onceKey:JSON.stringify([identity,owner,entry.id])});
  }
 }
 return result.sort((a,b)=>orderOf(a.record)-orderOf(b.record)||Number(b.owner===scope)-Number(a.owner===scope));
}
function entryAllowed(scope){return entryVisit?.identity===entrySceneIdentity()&&entryVisit?.runningScope===scope;}
// The mutation observer calls this synchronously in its microtask, before
// any animation frame can paint a newly created interaction button.
function syncEntryGate(){
 if(root.hidden){entryVisit=null;entrySeen.clear();interactionEvents.clear();root.removeAttribute('data-ae-entry-pending');return;}
 if(!bridge()||bridge()?.dialoguePreviewActive?.())return;
 const identity=entrySceneIdentity();if(!identity){root.removeAttribute('data-ae-entry-pending');return;}
 if(entryVisit?.identity!==identity)entryVisit={identity,queue:null,runningScope:null};
 const visit=entryVisit;
 const pending=visit.queue===null?entryCandidates(identity,chainScope()).some(x=>x.record.dialogueEntryPinned||!entrySeen.has(x.onceKey)):visit.queue.length>0;
 root.toggleAttribute('data-ae-entry-pending',!active&&(pending||visit.runningScope!==null));
}
window.algarBetaSyncEntryGate=syncEntryGate;
function tickEntryDialogues(){
 syncEntryGate();
 if(root.hidden||!bridge()||bridge()?.dialoguePreviewActive?.())return;
 const identity=entrySceneIdentity();if(!identity||entryVisit?.identity!==identity)return;
 const visit=entryVisit;
 if(active||!dialogueWindow.hidden||state().busy||transitionRunning||!document.getElementById('p-dialogue')?.hidden)return;
 if(visit.queue===null)visit.queue=entryCandidates(identity,chainScope()).filter(x=>x.record.dialogueEntryPinned||!entrySeen.has(x.onceKey));
 visit.runningScope=null;
 while(visit.queue.length){
  const job=visit.queue.shift(),r=data[job.owner],entry=chainEntries(r).find(x=>x.id===job.id);
  if(!entry||entry.record.dialogueAfter!==SCENE_ENTRY||entry.record.dialogueEntryScene!==identity&&!!entry.record.dialogueEntryScene||!entry.record.dialogueEntryPinned&&entrySeen.has(job.onceKey))continue;
  visit.runningScope=job.owner;
  root.setAttribute('data-ae-entry-pending','');
  if(launchChainEntry(entry,r,job.owner)){entrySeen.add(job.onceKey);return;}
  visit.runningScope=null;
 }
 syncEntryGate();
}
// Session-only event ledger. Saved editor data contains conditions, not
// gameplay progress; a fresh playthrough starts with all custom events unset.
const interactionEvents=new Set();
const eventKey=(kind,scope,id)=>JSON.stringify([kind,scope,id]);
const eventScope=()=>entrySceneIdentity()||chainScope();
function eventSatisfied(condition,events=interactionEvents,flags=bridge()?.interactionFlags?.()||{}){
 if(!condition)return true;
 try{const [kind,scope,id]=JSON.parse(condition);return kind==='story'?flags[id]===true:events.has(eventKey(kind,scope,id));}catch{return false;}
}
function markInteractionEvent(kind,scope,id){
 if(active||root.hidden||!scope||!id)return;
 interactionEvents.add(eventKey(kind,scope,id));schedule();
}
function syncNativeHiddenControls(){
 const available=bridge()?.hiddenInteractionControls?.()||[];
 for(const id of ['p-switch','p-chair']){
  const e=document.getElementById(id);if(e)e.toggleAttribute('data-ae-story-hidden',available.includes(id));
 }
}
function applyAppearance(e,p){
 if(!(e instanceof HTMLButtonElement))return;
 const locked=!eventSatisfied(p?.appearAfter);
 e.toggleAttribute('data-ae-event-hidden',locked);
 e.toggleAttribute('data-ae-conditional',locked||e.hasAttribute('data-ae-story-hidden'));
}
function interactionOptions(e,p){
 const k=key(e),scope=chainScope(),physical=eventScope(),options=[['','Сразу при входе на сцену']];
 const add=(value,label)=>{if(!options.some(x=>x[0]===value))options.push([value,label]);};
 for(const entry of chainEntries().filter(x=>x.record.lines?.some(r=>dialogueRowPlayable(r))&&x.id!==(p.dialogueRef||k)))add(eventKey('dialogue',scope,entry.id),'После диалога / мысли: '+entry.name);
 if(!inTestScene()){
  if(bridge()?.guardStoryAvailable?.()){add(eventKey('native','story','native:guard-first'),'После первого разговора с охраной');add(eventKey('native','story','native:guard-repeat'),'После повторного разговора с охраной');}
  for(const entry of window.algarBetaNativeDialogueCatalog?.()||[])add(eventKey('native','story','native:'+entry.id),'После: '+entry.label);
  for(const [id,label] of [['guardDenied','Получен отказ Алана'],['noteDiscovered','Записка обнаружена'],['noteRead','Записка прочитана'],['guardLeft','Алан покинул пост'],['directorAccess','Получен допуск у Катрин'],['directorOpened','Открыт проход к дирекции'],['keltFinished','Разговор с Вэраном завершён'],['chairSeated','Ирэль села на стул']])add(eventKey('story','story',id),'Сюжет: '+label);
 }
 for(const other of elements())if(other instanceof HTMLButtonElement&&other!==e&&!item(key(other))?.deleted&&!other.hasAttribute('data-ae-deleted'))add(eventKey('action',physical,key(other)),'После взаимодействия: '+title(other));
 if(p.appearAfter&&!options.some(x=>x[0]===p.appearAfter))add(p.appearAfter,'Сохранённое событие');
 return options;
}
function renderAppearance(parent,e,p){
 const options=interactionOptions(e,p);
 const wrap=document.createElement('div'),hint=document.createElement('small');wrap.className='ae-dialog-card';
 selectControl(wrap,'Появление на сцене',p.appearAfter||'',options,v=>{snapshot();change('appearAfter',v);persist();renderFields();});
 hint.textContent=e.hasAttribute('data-ae-story-hidden')?'Кнопка сейчас скрыта штатным сюжетным условием. Дополнительное событие не отменяет исходное условие.':p.appearAfter?'До события кнопка видна только в редакторе пунктиром. После события появляется до конца прохождения.':'Без дополнительного условия появления.';
 wrap.append(hint);parent.append(wrap);
}
// Passage rules are independent of visibility. A blocked tap never starts travel.
function cleanPassage(rule){
 if(!rule||typeof rule.id!=='string'||!/^(dialogue-|native:).+/.test(rule.id)||rule.id.length>250||!Array.isArray(rule.until))return;
 const until=[...new Set(rule.until.filter(v=>typeof v==='string'&&v.length<=500))];
 return {id:rule.id,until,all:rule.all===true};
}
function passageOpen(rule,scope){
 if(!rule.until.length)return eventSatisfied(eventKey('dialogue',scope,rule.id));
 return rule.all?rule.until.every(v=>eventSatisfied(v)):rule.until.some(v=>eventSatisfied(v));
}
function passageRecord(id){
 if(!id.startsWith('native:'))return namedDialogue(id);
 const name=id.slice(7),saved=nativeEditRecord(name,'0');
 if(saved)return saved;
 const lines=window.algarBetaNativeDialogueRows?.(name);
 return lines?.length?{lines}:null;
}
function blockPassage(rule){
 const scope=chainScope();
 if(passageOpen(rule,scope))return false;
 const record=passageRecord(rule.id);
 if(!record||!launchChainEntry({id:rule.id,record},rec(),scope,new Set(),true))unconfigured('Заполните диалог перед переходом');
 return true;
}
function passageSources(e,p,labels){
 const c=rec()?.extra?.[key(e)],source=(c?.source&&find(c.source))||e;
 const route=p.route||c?.route,way=source.dataset.way;
 const ids=new Set();
 const add=id=>{if(id&&labels.has("native:"+id))ids.add('native:'+id);};
 if(linkedDialogue(p))ids.add(p.dialogueRef);
 if(!inTestScene()){
  add(({admin:'hall:adminLineBefore',commonHall:'hall:commonHallLine',common:'hall:commonLine',deputy:'admin:deputy',records:'admin:records',registration:'admin:registration',betaKeltDoor:'beta-after-office'})[way]);
  add(({'story:hall-common':'hall:commonLine','story:hall-exit':'hall:commonHallLine','story:hall-admin-blocked':'hall:adminLineBefore','story:admin-deputy':'admin:deputy','story:admin-records':'admin:records','story:admin-registration':'admin:registration','story:beta-knock':'beta-knock'})[route]);
  for(const id of [source.dataset.floorTarget,route])if(id){
   add(({admin:'committee-locked:admin',interrogation:'committee-locked:interrogation',directorate:'admin:deputy',office:'beta-knock',keltdoor:'beta-after-office'})[id]);
   add('committee-unrendered:'+id);
  }
 }
 return [...ids];
}
function passageConditions(e){
 const options=new Map(interactionOptions(e,{}).slice(1));
 // The original, unedited story may complete without an editor callback.
 for(const [id,flag] of [['beta-office','keltFinished'],['katrin','directorAccess'],['guard-first','guardDenied'],['seated','chairSeated']]){
  const native=eventKey('native','story','native:'+id),story=eventKey('story','story',flag);
  if(options.has(story)&&options.has(native))options.delete(native);
 }
 const scenes=new Map(namedRoutes().map(x=>[x.id,x.label]));
 for(const [scope,r] of Object.entries(data)){
  if(scope.startsWith('@')||scope===chainScope()||isTestScene(scope)!==inTestScene())continue;
  for(const d of dialogueCatalog(r))if(d.record.lines?.some(x=>dialogueRowPlayable(x)))options.set(eventKey('dialogue',scope,d.id),'После диалога: '+(r.name||scenes.get(scope)||scope)+' · '+d.name);
 }
 return options;
}
function renderPassage(parent,e,p){
 const box=document.createElement('div'),heading=document.createElement('strong');
 box.className='ae-dialog-card';heading.textContent='Диалог перед переходом';box.append(heading);parent.append(box);
 const rule=p.passage,labels=new Map((window.algarBetaNativeDialogueCatalog?.()||[]).map(d=>['native:'+d.id,d.label]));
 const sources=passageSources(e,p,labels);
 const note=text=>{const el=document.createElement('small');el.textContent=text;box.append(el);};
 const button=(text,action)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.style.whiteSpace='normal';b.onclick=action;box.append(b);};
 const edit=id=>{thoughtsOnly=false;if(id.startsWith('native:')){nativeSelection=id.slice(7);openDialogue(nativeEditKey(nativeSelection,'0'));}else openDialogue(id);};
 const save=value=>{change('passage',value);persist();renderFields();};
 const choices=new Map([['',sources.length?'По исходным правилам':'Без диалога']]);
 for(const id of sources)choices.set(id,labels.get(id)||namedDialogue(id)?.dialogueName||id);
 for(const d of dialogueCatalog())choices.set(d.id,d.name);
 if(rule&&!choices.has(rule.id))choices.set(rule.id,labels.get(rule.id)||'Диалог недоступен');
 selectControl(box,'Показывать',rule?.id||'',[...choices],id=>save(id?{until:[],all:false,...rule,id}:null));
 button('+ Создать диалог',()=>{snapshot();const id=makeDialogue('Перед переходом · '+title(e));save({until:[],all:false,...rule,id});edit(id);});
 if(!rule){
  for(const id of sources)button('Изменить · '+choices.get(id),()=>edit(id));
  if(e.id==='p-door-next'&&state().mode==='story')button('Открыть сюжетный разговор',()=>openNativeConversation('interrogation-story'));
  if(!p.dialogueRef&&p.lines?.length)button('Изменить диалог кнопки',()=>{snapshot();const id=ensureNamedDialogue(key(e),title(e));save({id,until:[],all:false});edit(id);});
  if(sources.length)note('Чтобы задать своё условие, выберите диалог выше. Правки исходного текста действуют во всех местах его использования.');
  return;
 }
 if(passageRecord(rule.id))button('Редактировать диалог',()=>edit(rule.id));
 if(!passageRecord(rule.id)?.lines?.some(x=>dialogueRowPlayable(x)))note('Пока диалог пуст или недоступен, переход закрыт.');
 const options=passageConditions(e);
 if(rule.until.length>1)selectControl(box,'Открыть путь',rule.all?'all':'any',[['any','При любом условии'],['all','При всех условиях']],v=>save({...rule,all:v==='all'}));
 for(const value of rule.until)button('× Убрать · '+(options.get(value)||'Недоступное условие'),()=>{snapshot();save({...rule,until:rule.until.filter(x=>x!==value)});});
 selectControl(box,'Открыть путь после','',[['','+ Добавить условие'],...[...options].filter(([v])=>!rule.until.includes(v))],v=>{if(v)save({...rule,until:[...rule.until,v]});});
 note(rule.until.length?'До выполнения условия каждое нажатие запускает диалог.':'Без условий достаточно один раз закончить этот диалог.');
 note('Следующее нажатие запустит обычный переход. Сюжетные ограничения сохраняются.');
 const c=rec()?.extra?.[key(e)];
 if(c&&!c.source&&!p.route&&!c.route)note('Выберите сцену в разделе «Путь перехода».');
}
function chainScope(){return checkpointKey()||sceneKey();}
window.algarBetaDialogueScope=chainScope;
function launchChainEntry(entry,r,scope,visited=new Set(),passage=false){
 if(!entry||entry.record.deleted||visited.has(entry.id)||visited.size>=200)return false;
 const p=entry.record,rows=playableDialogueLines(p.lines||[]).map(x=>entry.thought?{...x,thought:true}:x);
 if(!rows.length)return false;
 const nextVisited=new Set(visited);nextVisited.add(entry.id);
 const origin=entry.thought?find(entry.id):null;
 return !!bridge()?.customDialogue?.(rows,origin,null,{scale:p.dialogueScale??100,x:p.dialogueX??0,y:p.dialogueY??0,presentation:p.dialoguePresentation==='history'?'history':'classic',moodScope:scope+'|'+entry.id,onEnd:(completed,target)=>{if(completed){markInteractionEvent('dialogue',scope,entry.id);if(passage){
   // A reply may branch to another conversation, but cannot bypass a locked route.
   if(entry.id.startsWith('native:'))markInteractionEvent('native','story',entry.id);
   if(target){let parts;try{parts=JSON.parse(target);}catch{return;}
    if(parts?.[0]==='dialogue')queueMicrotask(()=>{if(!active&&!root.hidden&&scope===chainScope())launchChainEntry(chainEntries(r).find(x=>x.id===parts[1]),r,scope,nextVisited,true);});
   }
   return;
  }
  const r=data[scope];for(const [id,p] of Object.entries(r?.elements||{}))if(p.dialogueRef===entry.id)markInteractionEvent('action',eventScope(),id);if(!isDialogueId(entry.id))markInteractionEvent('action',eventScope(),entry.id);if(target)window.algarBetaRunChoice(target,scope,nextVisited);else queueMicrotask(()=>continueChain(entry.id,scope,nextVisited));}}});
}
function continueChain(id,scope=chainScope(),visited=new Set([id])){
 if(active||root.hidden||!dialogueWindow.hidden||state().busy||bridge()?.dialoguePreviewActive?.()||(chainScope()!==scope&&!entryAllowed(scope)))return false;
 const r=data[scope],entries=chainEntries(r),next=entries.find(x=>x.record.dialogueAfter===id&&!visited.has(x.id)&&x.record.lines?.some(row=>dialogueRowPlayable(row)));
 return next?launchChainEntry(next,r,scope,visited):false;
}
window.algarBetaPassageCompleted=id=>markInteractionEvent('native','story','native:'+id);
window.algarBetaDialogueCompleted=(id,scope=chainScope())=>{const events=Object.values(data).flatMap(r=>r.sceneEvents||[]);const matches=events.filter(x=>x.trigger===id);if((matches.length?matches.some(x=>x.enabled):id==='native:katrin'))requestAnimationFrame(()=>window.algarInventory?.receiveLinkor?.());if(id?.startsWith('native:'))markInteractionEvent('native','story',id);else markInteractionEvent('dialogue',scope,id);queueMicrotask(()=>continueChain(id,scope));};
window.algarBetaRunChoice=(target,scope,visited=new Set())=>queueMicrotask(()=>{
 if(root.hidden||active||bridge()?.dialoguePreviewActive?.())return;
 let parts;try{parts=JSON.parse(target);}catch{return;}
 if(!Array.isArray(parts))return;
 const [kind,id]=parts;
 if(kind==='finish')return;
 if(kind==='scene'){if(entryAllowed(scope)&&entryVisit.queue)entryVisit.queue.length=0;const travel=()=>routeTravel(id);if(!(window.algarBetaMoodTravel?window.algarBetaMoodTravel(travel):travel()))unconfigured();return;}
 if(kind==='dialogue'){const r=data[scope],entry=chainEntries(r).find(x=>x.id===id);if(!launchChainEntry(entry,r,scope,visited))unconfigured();return;}
 if(kind==='action'){if(entryAllowed(scope)&&entryVisit.queue)entryVisit.queue.length=0;const el=find(id);if(el?.isConnected&&!el.hidden){el.click();}else unconfigured();}
});
const moodRecordKey=()=>inTestScene()?'@dialogue:mood:interaction-test':'@dialogue:mood';
window.algarBetaMoodConfig=id=>data[moodRecordKey()]?.elements?.['mood:'+id]||{};
function moodNumber(parent,label,value,min,max,callback){const l=document.createElement('label'),input=document.createElement('input');l.textContent=label;input.type='number';input.min=min;input.max=max;input.step=1;input.value=value;input.onchange=()=>{const v=clamp(Math.round(Number(input.value)||0),min,max);input.value=v;callback(v);};l.append(input);parent.append(l);}
function moodTargets(editKey,current){
 const targets=[[JSON.stringify(['finish']),'Завершить разговор']];
 for(const entry of chainEntries().filter(x=>x.id!==editKey&&x.record.lines?.some(r=>dialogueRowPlayable(r))))targets.push([JSON.stringify(['dialogue',entry.id]),'Диалог / мысли: '+entry.name]);
 for(const route of namedRoutes().filter(x=>(!inTestScene()||isTestScene(x.id))&&!['placeholder','unlinked'].includes(x.state)))targets.push([JSON.stringify(['scene',route.id]),'Сцена: '+route.label]);
 if(current&&!targets.some(([id])=>id===current))targets.push([current,'Сохранённое событие недоступно в этой сцене']);
 return targets;
}
function renderMoodOutcomes(parent,initial,baseWeight,onSave,onWeight,targets,quarrel=false){
 const wrap=document.createElement('details');wrap.className='ae-reply-choices';const title=document.createElement('summary');wrap.append(title);
 let rows=(initial||[]).map(o=>({...o}));
 const save=()=>{title.textContent='Непредсказуемые последствия ('+rows.length+')';onSave(rows.map(o=>({...o})));};
 title.textContent='Непредсказуемые последствия ('+rows.length+')';
 const hint=document.createElement('small');hint.textContent='Проверяется настроение после ответа. Среди подходящих вариантов выбирается один по относительным весам; базовый исход всегда возможен.';wrap.append(hint);
 moodNumber(wrap,'Вес базового исхода',baseWeight??100,1,1000,onWeight);
 const list=document.createElement('div');wrap.append(list);
 const draw=()=>{list.replaceChildren();rows.forEach((o,i)=>{
  const card=document.createElement('div');card.className='ae-reply-option';const name=document.createElement('strong');name.textContent='Исход '+(i+1);card.append(name);
  const set=(key,v)=>{o[key]=v;save();};
  moodNumber(card,'Настроение от',o.min??0,0,100,v=>set('min',v));moodNumber(card,'Настроение до',o.max??100,0,100,v=>set('max',v));moodNumber(card,'Вес исхода',o.weight??50,1,1000,v=>set('weight',v));
  const l=document.createElement('label'),t=document.createElement('textarea');l.textContent='Реакция персонажа (пусто — базовая)';t.rows=3;t.value=o.reply||'';t.oninput=()=>set('reply',t.value);l.append(t);card.append(l);
  const choices=targets.slice();if(quarrel)choices.unshift(['','Базовое событие после ссоры']);if(o.target&&!choices.some(([id])=>id===o.target))choices.push([o.target,'Сохранённое событие недоступно']);selectControl(card,'Событие после реакции',o.target||'',choices,v=>set('target',v));
  const del=document.createElement('button');del.type='button';del.textContent='Удалить исход';del.onclick=()=>{rows.splice(i,1);save();draw();};card.append(del);list.append(card);
 });};
 const add=document.createElement('button');add.type='button';add.textContent='+ Добавить возможный исход';add.onclick=()=>{if(rows.length>=12)return;rows.push({min:0,max:100,weight:50,reply:'',target:''});save();draw();};wrap.append(add);parent.append(wrap);draw();
}
function renderMoodSettings(parent,chars,editKey){
 if(thoughtsOnly)return;
 const wrap=document.createElement('details');wrap.className='ae-reply-choices';const title=document.createElement('summary');title.textContent='Настроение и ссора · настройки персонажей';wrap.append(title);
 const label=document.createElement('label'),sel=document.createElement('select'),fields=document.createElement('div');label.textContent='Собеседник';for(const ch of chars.filter(c=>c.id!=='irel'))sel.add(new Option(ch.name,ch.id));label.append(sel);wrap.append(label,fields);
 const hints=document.createElement('small');hints.textContent='Три злых ответа одному персонажу суммарно вызывают ссору. Настройки общие для персонажа во всех сценах.';wrap.append(hints);
 const draw=()=>{fields.replaceChildren();const id=sel.value;if(!id)return;const cfg=window.algarBetaMoodConfig(id),def=({alan:50,katrin:35,kelt:70,el:50})[id]??50;const set=(key,value)=>{const k=moodRecordKey(),r=data[k]||(data[k]={elements:dictionary(),extra:dictionary(),light:{},transition:{}});const rec=r.elements['mood:'+id]||(r.elements['mood:'+id]={});rec[key]=value;dirty=true;persist();};
 moodNumber(fields,'Начальное настроение (0–100)',cfg.moodStart??def,0,100,v=>set('moodStart',v));
 const l=document.createElement('label'),t=document.createElement('textarea');l.textContent='Реплика при ссоре (пусто — стандартная)';t.rows=3;t.value=cfg.quarrelText||'';t.oninput=()=>set('quarrelText',t.value);l.append(t);fields.append(l);
 const finish=JSON.stringify(['finish']);selectControl(fields,'После ссоры',cfg.quarrelTarget||finish,moodTargets(editKey,cfg.quarrelTarget),v=>set('quarrelTarget',v));
 renderMoodOutcomes(fields,cfg.quarrelOutcomes??bridge()?.moodDefaultQuarrelOutcomes?.(id),cfg.quarrelWeight,v=>set('quarrelOutcomes',v),v=>set('quarrelWeight',v),moodTargets(editKey,''),true);
 };sel.onchange=draw;parent.append(wrap);draw();
}
function renderReplyChoices(box,row,chars,editKey,edit){
 if(row.rowType!=='choices')return;
 const wrap=document.createElement('details');wrap.className='ae-reply-choices';const summary=document.createElement('summary');summary.textContent='Варианты ответа ('+(row.choices?.length||0)+')';wrap.append(summary);
 let options=(row.choices||[]).map(o=>({...o}));
 const save=()=>{edit('choices',options.map(o=>({...o})),false);summary.textContent='Варианты ответа ('+options.length+')';};
 const textField=(parent,label,value,fn,rows=2)=>{const l=document.createElement('label'),t=document.createElement('textarea');l.textContent=label;t.rows=rows;t.value=value||'';t.oninput=()=>fn(t.value);l.append(t);parent.append(l);};
 const list=document.createElement('div');wrap.append(list);
 const draw=()=>{list.replaceChildren();options.forEach((o,i)=>{
  const card=document.createElement('div');card.className='ae-reply-option';const title=document.createElement('strong');title.textContent='Ответ '+(i+1);card.append(title);
  const set=(k,v)=>{o[k]=v;save();};
  textField(card,'Текст варианта',o.text,v=>set('text',v));
  const speaker=o.speaker||'irel';
  const previous=(dialogueRecord(editKey)?.lines||[]);const position=previous.findIndex(r=>r===row);
  const responder=o.responder||previous[position-1]?.speaker||row.speaker;
  selectControl(card,'Кто отвечает',speaker,chars.map(c=>[c.id,c.name]),v=>{if(v===speaker)return;o.speaker=v;o.pose='';o.poseOverride=false;save();draw();});
  selectControl(card,'Кто реагирует',responder,chars.map(c=>[c.id,c.name]),v=>{if(v===responder)return;o.responder=v;o.reactionPose='';save();draw();});
  const poseTitle=document.createElement('strong');poseTitle.textContent='Поза реагирующего персонажа после выбора';card.append(poseTitle);
  card.append(poseCarousel({speaker:responder,pose:o.reactionPose||''},chars.find(c=>c.id===responder),src=>set('reactionPose',src),true,'Без изменения позы'));
  textField(card,'Ответ собеседника (необязательно)',o.reply,v=>set('reply',v),3);
  moodNumber(card,'Изменение настроения (−100…+100)',o.moodDelta??0,-100,100,v=>set('moodDelta',v));
  const angryLabel=document.createElement('label'),angryBox=document.createElement('input');angryBox.type='checkbox';angryBox.checked=o.angry===true;angryBox.onchange=()=>set('angry',angryBox.checked);angryLabel.append(angryBox,document.createTextNode(' Злой ответ (считается для ссоры)'));card.append(angryLabel);
  const targets=[['','Продолжить текущий диалог'],[JSON.stringify(['finish']),'Завершить диалог без продолжения']];
  for(const entry of chainEntries().filter(x=>x.id!==editKey&&x.record.lines?.some(r=>dialogueRowPlayable(r))))targets.push([JSON.stringify(['dialogue',entry.id]),'Диалог / мысли: '+entry.name]);
  for(const route of namedRoutes().filter(x=>(!inTestScene()||isTestScene(x.id))&&!['placeholder','unlinked'].includes(x.state)))targets.push([JSON.stringify(['scene',route.id]),'Сцена: '+route.label]);
  for(const el of elements().filter(x=>['hand','power','switch','hidden','arrow','chat','eye'].includes(item(key(x))?.kind||nativeKind(x))&&!guardStoryNative(x)))targets.push([JSON.stringify(['action',key(el)]),'Действие на сцене: '+titleForChoice(el)]);
  if(o.target&&!targets.some(([id])=>id===o.target))targets.push([o.target,'Сохранённое событие недоступно']);
  selectControl(card,'После ответа',o.target||'',targets,v=>set('target',v));
  renderMoodOutcomes(card,o.outcomes,o.outcomeWeight,v=>set('outcomes',v),v=>set('outcomeWeight',v),targets);
  const del=document.createElement('button');del.type='button';del.textContent='Удалить вариант';del.onclick=()=>{options.splice(i,1);save();draw();};card.append(del);list.append(card);
 });};
 const add=document.createElement('button');add.type='button';add.textContent='+ Добавить вариант ответа';add.onclick=()=>{if(options.length>=12)return;options.push({text:'',reply:'',speaker:row.speaker||'irel',responder:row.speaker==='alan'?'irel':'alan',target:'',moodDelta:0,angry:false});save();draw();};wrap.append(add);box.append(wrap);draw();wrap.open=true;
}
function titleForChoice(el){return el.getAttribute('aria-label')||el.title||key(el);}
const entryStyle=document.createElement('style');entryStyle.textContent='#ae-dialogue-window .ae-entry-trigger{display:flex;align-items:end;gap:8px}#ae-dialogue-window .ae-entry-trigger label{flex:1;min-width:0}#ae-dialogue-window .ae-entry-pin{flex:0 0 36px;height:36px;padding:4px;display:grid;place-items:center}#ae-dialogue-window .ae-entry-pin[hidden]{display:none!important}#ae-dialogue-window .ae-entry-pin[aria-pressed=true]{color:#f5d69c!important;background:#584322!important;border-color:#f5d69c!important;box-shadow:0 0 7px #d4ad6b66}#ae-dialogue-window .ae-entry-order-list{display:flex;flex-direction:column;gap:5px}#ae-dialogue-window .ae-entry-order-row{display:flex;align-items:stretch;gap:6px;min-width:0}#ae-dialogue-window .ae-entry-order-name{flex:1;min-width:0;text-align:left;white-space:normal;overflow-wrap:anywhere}#ae-dialogue-window .ae-entry-order-controls{display:flex;gap:4px;flex-shrink:0}#ae-dialogue-window .ae-entry-order-controls button{min-width:32px;font-size:19px;padding:4px 7px}#ae-dialogue-window .ae-dialog-delete{display:grid;place-items:center;min-width:32px;padding:4px;color:#b3483e!important;flex-shrink:0}';document.head.append(entryStyle);
const choiceEditorStyle=document.createElement('style');choiceEditorStyle.textContent='#ae-dialogue-window .ae-reply-choices{margin:8px 0;padding:6px;border:1px solid #a48f6d;border-radius:6px}#ae-dialogue-window .ae-reply-choices summary{cursor:pointer;font-weight:600}#ae-dialogue-window .ae-reply-option{border-top:1px solid #a48f6d;padding:8px 0;margin-top:8px}#ae-dialogue-window .ae-reply-option textarea,#ae-dialogue-window .ae-reply-option select{width:100%;box-sizing:border-box;color:#000!important;background:#fff!important}';document.head.append(choiceEditorStyle);
function renderDialogueName(parent,record,onSave){
 const label=document.createElement('label'),input=document.createElement('input');label.append(document.createTextNode('Название диалога'));input.type='text';input.maxLength=100;input.placeholder='Введите название диалога';input.value=record?.dialogueName||'';input.onchange=()=>{const v=input.value.trim();if(v)onSave(v);};label.append(input);parent.append(label);
}
function appendDialogueTrigger(parent){
 const wrap=document.createElement('div');wrap.className='ae-dialog-card';const title=document.createElement('strong');title.textContent='Чем запускается';wrap.append(title);
 const trigger=document.createElement('select');trigger.add(new Option('Выберите способ запуска',''));trigger.add(new Option('Нажатие на кнопку взаимодействия','button'));trigger.value='';
 const select=document.createElement('select');select.hidden=true;select.setAttribute('aria-label','Выберите название диалога');const fill=()=>{select.replaceChildren(new Option('Выберите название диалога',''));for(const d of dialogueCatalog())select.add(new Option(d.name,d.id));};
 trigger.onchange=()=>{select.hidden=trigger.value!=='button';fill();};
 select.onchange=()=>{const id=select.value;if(!namedDialogue(id))return;const bindings=dialogueButtons(id),existing=bindings.map(find).find(Boolean);if(existing){dialogueWindow.hidden=true;select.value='';selected=key(existing);refresh(false);renderFields();return;}if(bindings.length){say('Кнопка уже привязана, но не видна в этой версии сцены.');select.value='';return;}
 const k=add(false,'chat',id);if(k){dialogueWindow.hidden=true;selected=k;refresh(false);renderFields();}else select.value='';};
 wrap.append(trigger,select);const hint=document.createElement('small');hint.textContent='Кнопка появляется после выбора названия. Уже привязанная кнопка будет выделена вместо создания дубликата.';wrap.append(hint);parent.append(wrap);
}

const nativePresentationKey='@dialogue:presentation';
function renderPresentationChoice(parent,record,onSave,label='Подача диалога'){
 const wrap=document.createElement('label'),select=document.createElement('select');wrap.append(document.createTextNode(label));
 select.add(new Option('Классическая — одно окно','classic'));select.add(new Option('Лента — персональные окна','history'));select.value=record?.dialoguePresentation==='history'?'history':'classic';select.onchange=()=>{record.dialoguePresentation=select.value;onSave();};wrap.append(select);parent.append(wrap);
}
window.algarBetaNativeDialoguePresentation=id=>data[nativePresentationKey]?.elements?.[id]?.dialoguePresentation==='history'?'history':'classic';
// Native slots are stored separately per language; normal scene records and
// story triggers are never rewritten. Each slot can contain a complete dialogue.
const nativeEditKey=(id,slot)=>'native-edit|'+id+'|'+slot;
function nativeEditParts(key){if(typeof key!=='string'||!key.startsWith('native-edit|'))return null;const p=key.split('|');return p.length===3?[p[1],p[2]]:null;}
const nativeStorageKey=()=> '@dialogue:native:'+(window.algarBetaNativeDialogueLanguage?.()||'ru');
const groupedInspection=id=>id==='inspection:alan'||id==='inspection:crest'||['admin:arrival','admin:locked-handle','admin:lock-inspection','admin:bell-second'].includes(id);
const groupedConversation=id=>['katrin','beta-office','interrogation-story'].includes(id);
const groupedNative=id=>groupedInspection(id)||groupedConversation(id);
function inspectionGroupRecord(id,create=false){
 if(!groupedNative(id))return null;
 const storage=nativeStorageKey(),key=nativeEditKey(id,'all'),stored=data[storage]?.elements;
 if(stored?.[key])return stored[key];
 const source=window.algarBetaNativeDialogueRows?.(id)||[];
 if(!source.length)return null;
 const prior=source.map(row=>stored?.[nativeEditKey(id,row.slot)]||null);
 if(!create&&!prior.some(Boolean))return null;
 const common=prior.find(Boolean)||{};
 const label=window.algarBetaNativeDialogueCatalog?.().find(x=>x.id===id)?.label||id;
 // Preserve existing individual text, poses, choices and deletions. The first
 // previously configured shared transform becomes the common group transform.
 const lines=source.flatMap((sourceRow,i)=>{
  const {slot,sceneId,...row}=sourceRow;
  return (prior[i]?.lines??[row]).map(line=>({...line,...(groupedInspection(id)?{thought:true}:{nativeSlot:String(sourceRow.slot),pose:line.pose||(line.speaker===row.speaker?row.pose:'')||''})}));
 });
 const record={dialogueName:label,lines,dialogueScale:common.dialogueScale??100,dialogueX:common.dialogueX??0,dialogueY:common.dialogueY??0,dialoguePresentation:common.dialoguePresentation||window.algarBetaNativeDialoguePresentation(id)};
 if(create){const r=data[storage]||(data[storage]={elements:dictionary(),extra:dictionary(),light:{},transition:{}});r.elements[key]=record;}
 return record;
}
function resetNativeBlock(id,slot){
 const stored=data[nativeStorageKey()]?.elements;if(!stored)return;
 delete stored[nativeEditKey(id,slot)];
 if(slot==='all'&&groupedNative(id))for(const row of window.algarBetaNativeDialogueRows?.(id)||[])delete stored[nativeEditKey(id,row.slot)];
}
window.algarBetaNativeInspectionGroup=id=>groupedInspection(id)?inspectionGroupRecord(id,false):null;
window.algarBetaNativeConversationGroup=id=>groupedConversation(id)?inspectionGroupRecord(id,false):null;
function nativeEditRecord(id,slot,create=false){
 if(slot==='all'&&groupedNative(id))return inspectionGroupRecord(id,create);
 const storage=nativeStorageKey(),key=nativeEditKey(id,slot),existing=data[storage]?.elements?.[key];if(existing||!create)return existing||null;
 const source=window.algarBetaNativeDialogueRows?.(id)?.find(x=>x.slot===slot);if(!source)return null;
 const {slot:_,sceneId,...row}=source;
 const label=window.algarBetaNativeDialogueCatalog?.().find(x=>x.id===id)?.label||id;
 const record={dialogueName:label,lines:[row],dialogueScale:100,dialogueX:0,dialogueY:0,dialoguePresentation:window.algarBetaNativeDialoguePresentation(id)};
 const r=data[storage]||(data[storage]={elements:dictionary(),extra:dictionary(),light:{},transition:{}});r.elements[key]=record;return record;
}
window.algarBetaNativeDialogueOverride=(id,slot)=>groupedNative(id)&&inspectionGroupRecord(id,false)?null:nativeEditRecord(id,String(slot),false);
let nativeSelection='',nativeOnlyScene=true;
// Native inspection controls use the script, not empty user-authored button records.
const inspectionIds=['inspection:alan','inspection:crest','inspection:note'];
function nativeInspectionId(el,p){
 if(!el||el.dataset.aeExtra||inTestScene()||p?.dialogueRef||p?.lines?.some(r=>dialogueRowPlayable(r))||p?.kind&&p.kind!=='eye'&&p.kind!=='hidden')return '';
 const id=el.dataset.aeStableKey==='admin-lock-inspect'?'admin:lock-inspection':'inspection:'+el.dataset.look;
 return (inspectionIds.includes(id)||id==='admin:lock-inspection')&&window.algarBetaNativeDialogueRows?.(id)?.length?id:'';
}
function sceneInspectionGroups(){
 if(inTestScene()||![2,3].includes(window.algarBetaNativeDialogueScene?.())&&!bridge()?.guardStoryAvailable?.())return [];
 return inspectionIds.map(id=>({id,label:window.algarBetaNativeDialogueCatalog?.().find(x=>x.id===id)?.label||id,rows:window.algarBetaNativeDialogueRows?.(id)||[]})).filter(x=>x.rows.length);
}
function openInspectionGroup(id){
 if(groupedInspection(id)){nativeSelection=id;thoughtsOnly=true;openDialogue(nativeEditKey(id,'all'));return;}
 const group=sceneInspectionGroups().find(x=>x.id===id)||{id,label:window.algarBetaNativeDialogueCatalog?.().find(x=>x.id===id)?.label||id,rows:window.algarBetaNativeDialogueRows?.(id)||[]};
 dialogueWindow.hidden=false;dialogueWindow.replaceChildren();
 const head=document.createElement('header'),back=document.createElement('button'),close=document.createElement('button');head.textContent='Мысли · '+group.label;back.textContent='Все диалоги';back.onclick=openSceneDialogues;close.textContent='Закрыть';close.onclick=()=>{dialogueWindow.hidden=true;renderFields();};head.append(back,close);dialogueWindow.append(head);
 const body=document.createElement('div');body.className='ae-dialogue-body';dialogueWindow.append(body);
 const hint=document.createElement('p');hint.textContent='Исходные мысли Ирэль в порядке воспроизведения. Нажмите на мысль для редактирования. Условия появления осмотра в игре сохранены.';body.append(hint);
 const record={dialoguePresentation:window.algarBetaNativeDialoguePresentation(id)};
 renderPresentationChoice(body,record,()=>{const r=data[nativePresentationKey]||(data[nativePresentationKey]={elements:dictionary(),extra:dictionary(),light:{},transition:{}});r.elements[id]={dialoguePresentation:record.dialoguePresentation};dirty=true;persist();});
 for(const [i,row] of group.rows.entries()){
  const saved=nativeEditRecord(id,row.slot,false),lines=saved?.lines??[row],r=document.createElement('div'),b=document.createElement('button');r.className='ae-entry-order-row';b.className='ae-entry-order-name';b.style.whiteSpace='normal';b.textContent=(i+1)+'. '+(row.slot==='read'?'После прочтения · ':'')+(lines.map(x=>x.text).filter(Boolean).join(' / ')||'(Удалено)');b.onclick=()=>{nativeSelection=id;thoughtsOnly=true;openDialogue(nativeEditKey(id,row.slot));};
  r.append(b,dialogueDeleteButton(group.label+' · '+(i+1),()=>removeDialogueBlock(nativeEditKey(id,row.slot),group.label+' · '+(i+1),()=>openInspectionGroup(id))));body.append(r);
 }
}
function appendSceneInspectionGroups(parent){
 const groups=sceneInspectionGroups();if(!groups.length)return;
 const title=document.createElement('strong');title.textContent='Сюжетные мысли при осмотре';parent.append(title);
 for(const group of groups){const b=document.createElement('button');b.type='button';b.textContent=group.label+' ('+(groupedInspection(group.id)?(inspectionGroupRecord(group.id,false)?.lines?.length??group.rows.length):group.rows.reduce((n,row)=>n+(nativeEditRecord(group.id,row.slot,false)?.lines?.length??1),0))+')';b.onclick=()=>openInspectionGroup(group.id);parent.append(b);}
}
function renderNativePresentation(parent){
 const options=window.algarBetaNativeDialogueCatalog?.()||[];if(!options.length||inTestScene())return;
 const details=document.createElement('details');details.className='ae-dialog-card';details.open=true;const summary=document.createElement('summary');summary.textContent='Встроенные сюжетные диалоги и мысли';details.append(summary);
 const hint=document.createElement('p');hint.textContent='Непрерывные сюжетные разговоры и осмотры редактируются целиком: все реплики, мысли и варианты внутри одного блока. Отдельные реакции на игровые действия сохраняют собственные условия запуска. Для просмотра откройте соответствующую сцену.';details.append(hint);
 const filter=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=nativeOnlyScene;filter.append(check,document.createTextNode(' Только текущая сцена'));details.append(filter);
 const selector=document.createElement('select');selector.setAttribute('aria-label','Встроенный диалог или мысль');details.append(selector);const body=document.createElement('div');details.append(body);
 const rowsFor=id=>window.algarBetaNativeDialogueRows?.(id)||[];
 const currentScene=window.algarBetaNativeDialogueScene?.(),current=window.algarBetaNativeDialogueCurrent?.();
 const sceneMatch=(row,id)=>row.sceneId===currentScene||(id==='katrin'&&currentScene===13)||(row.sceneId===8&&[8,9,10,11].includes(currentScene))||(id.startsWith('inspection:')&&[2,3].includes(currentScene));
 const filterRows=id=>rowsFor(id).filter(row=>!nativeOnlyScene||sceneMatch(row,id)||row.sceneId==null&&(id.startsWith('committee-')||current?.id===id));
 function draw(){body.replaceChildren();const id=selector.value;if(!id)return;
 if(groupedNative(id)){const label=options.find(x=>x.id===id)?.label||id,record=inspectionGroupRecord(id,false),count=record?.lines?.length??rowsFor(id).length,row=document.createElement('div'),b=document.createElement('button');row.className='ae-entry-order-row';b.className='ae-entry-order-name';b.textContent=label+' · '+count+(groupedInspection(id)?' мыслей':' реплик');b.onclick=()=>{if(groupedInspection(id)){nativeSelection=id;thoughtsOnly=true;openDialogue(nativeEditKey(id,'all'));}else openNativeConversation(id);};row.append(b,dialogueDeleteButton(label,()=>removeDialogueBlock(nativeEditKey(id,'all'),label,draw)));body.append(row);return;}
 const record={dialoguePresentation:window.algarBetaNativeDialoguePresentation(id)};
 renderPresentationChoice(body,record,()=>{const r=data[nativePresentationKey]||(data[nativePresentationKey]={elements:dictionary(),extra:dictionary(),light:{},transition:{}});r.elements[id]={dialoguePresentation:record.dialoguePresentation};dirty=true;persist();});
 for(const row of filterRows(id)){const saved=nativeEditRecord(id,row.slot,false),b=document.createElement('button');b.type='button';b.style.cssText='display:block;width:100%;margin:4px 0;text-align:left;white-space:normal;overflow-wrap:anywhere';const lines=saved?.lines??[row];b.textContent=(row.thought?'Мысль':'Реплика')+' · '+(bridge()?.characters?.().find(c=>c.id===row.speaker)?.name||row.speaker)+' · '+(lines[0]?.text||'(пусто)').slice(0,135)+(saved?' ✎':'');b.onclick=()=>{nativeSelection=id;thoughtsOnly=!!row.thought;openDialogue(nativeEditKey(id,row.slot));};const lineRow=document.createElement('div');lineRow.className='ae-entry-order-row';b.className='ae-entry-order-name';lineRow.append(b,dialogueDeleteButton((row.thought?'Мысль':'Реплика')+' · '+row.text.slice(0,60),()=>removeDialogueBlock(nativeEditKey(id,row.slot),row.text.slice(0,60),draw)));body.append(lineRow);}
 const visibleRows=filterRows(id);if(visibleRows.length>1){const del=document.createElement('button');del.type='button';del.textContent='Удалить все реплики показанного блока';del.onclick=()=>{if(!confirm('Удалить все показанные реплики? Сюжетные события сохранятся.'))return;for(const row of visibleRows){const p=nativeEditRecord(id,row.slot,true);if(p)p.lines=[];}dirty=true;persist();draw();};body.append(del);}
 }
 function fill(){const available=options.filter(x=>filterRows(x.id).length);selector.replaceChildren();for(const opt of available)selector.add(new Option(opt.label,opt.id));if(!available.length){selector.add(new Option('Нет встроенных реплик на этой сцене',''));}selector.value=available.some(x=>x.id===nativeSelection)?nativeSelection:available.some(x=>x.id===current?.id)?current.id:available[0]?.id||'';draw();}
 check.onchange=()=>{nativeOnlyScene=check.checked;fill();};selector.onchange=()=>{nativeSelection=selector.value;draw();};parent.append(details);fill();
}
function removeDialogueBlock(id,label,redraw=openSceneDialogues){
 const native=nativeEditParts(id),guard=guardStoryPhase(id);
 if(!confirm('Удалить «'+label+'»? '+(native||guard?'Исходное сюжетное событие сохранится.':'Блок переместится в корзину, связанные кнопки будут скрыты.')))return;
 if(native){const p=nativeEditRecord(native[0],native[1],true);if(!p)return;p.lines=[];}
 else if(guard){const story=bridge()?.guardStory?.(guard[1]);if(!story)return;const r=data[guardStoryRecord]||(data[guardStoryRecord]={elements:dictionary(),extra:dictionary(),light:{},transition:{}});r.elements[id]={dialogueName:label,guardFull:true,guardSourceScene:'',guardSourceId:'',dialogueScale:100,dialoguePresentation:'classic',lines:[]};}
 else{snapshot();const p=item(id,true);if(!p)return;p.deleted=true;p.trashName=label;if(selected===id||item(selected)?.dialogueRef===id)selected='';}
 dirty=true;persist();lastSignature='';refresh();redraw();
}
function dialogueDeleteButton(label,action){
 const b=document.createElement('button');b.type='button';b.className='ae-dialog-delete';b.title='Удалить · '+label;b.setAttribute('aria-label',b.title);b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 3v7m4-7v7"/></svg>';b.onclick=action;return b;
}
function openSceneDialogues(){
 dialogueWindow.hidden=false;dialogueWindow.replaceChildren();const head=document.createElement('header');head.textContent='Диалоги сцены';const close=document.createElement('button');close.textContent='Закрыть';close.onclick=()=>{dialogueWindow.hidden=true;};head.append(close);dialogueWindow.append(head);const body=document.createElement('div');body.className='ae-dialogue-body ae-scene-dialogues';dialogueWindow.append(body);
 if(bridge()?.guardStoryAvailable?.()){for(const phase of ['first','repeat']){const story=bridge().guardStory(phase),b=document.createElement('button');b.textContent='Сюжет: '+(guardStorySaved(phase,story.language)?.dialogueName||story.title)+' ('+(guardStorySaved(phase,story.language)?.guardFull?guardStorySaved(phase,story.language).lines.length:story.rows.length)+')';b.onclick=()=>openGuardStory(phase);const row=document.createElement('div');row.className='ae-entry-order-row';b.className='ae-entry-order-name';row.append(b,dialogueDeleteButton(story.title,()=>removeDialogueBlock(guardStoryKey(phase,story.language),story.title)));body.append(row);}}
 if([13,14].includes(window.algarBetaNativeDialogueScene?.())&&!inTestScene()){const doorScene=['story:admin-deputy','story:beta-access','story:beta-unlock'].includes(checkpointKey());if(!doorScene&&state().mode!=='admin')appendNativeConversationControl(body,'katrin');for(const id of doorScene?['admin:locked-handle','admin:lock-inspection']:state().mode==='admin'?['admin:arrival','admin:bell-second']:[]){const rows=window.algarBetaNativeDialogueRows?.(id)||[];if(!rows.length)continue;const b=document.createElement('button');b.textContent=(window.algarBetaNativeDialogueCatalog?.().find(x=>x.id===id)?.label||id)+' ('+(inspectionGroupRecord(id,false)?.lines?.length??rows.length)+')';b.onclick=()=>openInspectionGroup(id);body.append(b);}}
 appendSceneInspectionGroups(body);
 // One ordered list for authored dialogue blocks and thought buttons.
 const pending=[];
 for(const el of elements()){
  if(!(el instanceof HTMLButtonElement)||guardStoryNative(el)||nativeConversationControl(el))continue;
  const k=key(el),p=item(k),kind=p?.kind&&p.kind!=='original'?p.kind:nativeKind(el);
  if(p?.deleted||!['chat','eye'].includes(kind)||nativeInspectionId(el,p))continue;
  if(p?.dialogueRef&&rec()?.elements?.[p.dialogueRef]?.deleted)continue;
  if(kind==='chat'&&p?.lines?.length&&!linkedDialogue(p)){ensureNamedDialogue(k,p.dialogueName||p.label||title(el));continue;}
  if(kind==='chat'&&linkedDialogue(p))continue;
  pending.push({id:k,record:p||{},thought:kind==='eye',kind,name:p?.dialogueName||p?.label||title(el)});
 }
 const heading=document.createElement('strong');heading.textContent='Порядок диалогов и мыслей';body.append(heading);
 const note=document.createElement('small');note.textContent='Автоматические блоки при входе идут сверху вниз. Диалоги по кнопкам и связанные продолжения сохраняют свои условия запуска.';body.append(note);
 const list=document.createElement('div');list.className='ae-entry-order-list';body.append(list);
 const entries=orderedEntries([...chainEntries(),...pending.filter(p=>!chainEntries().some(e=>e.id===p.id))]);
 const move=(i,direction)=>{const j=i+direction;if(j<0||j>=entries.length)return;const scroll=body.scrollTop;snapshot();[entries[i],entries[j]]=[entries[j],entries[i]];const r=rec(true);entries.forEach((entry,index)=>{const p=r.elements[entry.id]||(r.elements[entry.id]={});p.dialogueOrder=index;});dirty=true;persist();openSceneDialogues();dialogueWindow.querySelector('.ae-dialogue-body').scrollTop=scroll;};
 for(const [i,entry] of entries.entries()){
  const p=entry.record,row=document.createElement('div'),b=document.createElement('button'),controls=document.createElement('div');
  row.className='ae-entry-order-row';controls.className='ae-entry-order-controls';
  const trigger=p.dialogueAfter===SCENE_ENTRY?(p.dialogueEntryPinned?'📌 При каждом входе':'При первом входе'):p.dialogueAfter?'После другого блока':isDialogueId(entry.id)&&!dialogueButtons(entry.id).length?'Без запуска':'По кнопке';
  b.className='ae-entry-order-name';b.textContent=(i+1)+'. '+(entry.thought?'Мысли: ':'')+entry.name+' ('+(p.lines?.length||0)+') · '+trigger;
  b.onclick=()=>{selected=entry.id;thoughtsOnly=entry.thought;const el=find(entry.id),kind=entry.kind||p.kind||(el&&nativeKind(el));if(!isDialogueId(entry.id)&&kind==='chat')openDialogue(ensureNamedDialogue(entry.id,entry.name));else openDialogue(entry.id);};
  for(const [symbol,delta,label] of [['↑',-1,'Выше'],['↓',1,'Ниже']]){const arrow=document.createElement('button');arrow.type='button';arrow.textContent=symbol;arrow.title=label;arrow.setAttribute('aria-label',label+' · '+entry.name);arrow.disabled=i+delta<0||i+delta>=entries.length;arrow.onclick=()=>move(i,delta);controls.append(arrow);}
  controls.append(dialogueDeleteButton(entry.name,()=>removeDialogueBlock(entry.id,entry.name)));row.append(b,controls);list.append(row);
 }
 if(!entries.length)list.textContent='Пока нет диалогов и мыслей';
 const addDialog=document.createElement('button');addDialog.textContent='+ Новый диалог';addDialog.onclick=()=>{snapshot();const id=makeDialogue();dirty=true;persist();thoughtsOnly=false;openDialogue(id);};body.append(addDialog);
 renderNativePresentation(body);appendDialogueTrigger(body);const info=document.createElement('p');info.textContent='Название диалога не является подписью под кнопкой. Сюжетные разговоры охраны сохраняют свои исходные условия запуска.';body.append(info);
}
function renderDialogue(parent,p,thoughts=false){
 const k=selected,el=find(k),nativeConversation=nativeConversationControl(el);const adminNative={'admin-door-handle':['admin:locked-handle'],'admin-lock-inspect':['admin:lock-inspection'],'admin-bell':['admin:bell-second']}[k];if(adminNative){for(const id of adminNative){const b=document.createElement('button');b.textContent='Редактор сюжетных мыслей';b.onclick=()=>openInspectionGroup(id);parent.append(b);}if(k==='admin-bell'){const l=document.createElement('label'),n=document.createElement('input');l.textContent='Количество звонков до вызова Катрин';n.type='number';n.min=2;n.max=10;n.value=window.algarAdminBellCount?.()||3;n.onchange=()=>{window.algarAdminSetBellCount?.(n.value);n.value=window.algarAdminBellCount?.()||3;};l.append(n);parent.append(l);}return;}
 if(nativeConversation){appendNativeConversationControl(parent,nativeConversation);const linked=linkedDialogue(p);if(!linked?.lines?.some(dialogueRowPlayable)&&!p.lines?.some(dialogueRowPlayable))return;const note=document.createElement('small');note.textContent='Дополнительный пользовательский диалог кнопки сохранён отдельно.';parent.append(note);}
 if(thoughts){const native=nativeInspectionId(el,p);if(native){const open=document.createElement('button');open.textContent='Редактор сюжетных мыслей ('+(window.algarBetaNativeDialogueRows?.(native)?.length||0)+')';open.onclick=()=>openInspectionGroup(native);parent.append(open);return;}const open=document.createElement('button');open.textContent='Редактор мыслей ('+(p.lines?.length||0)+')';open.onclick=()=>{thoughtsOnly=true;openDialogue(k);};parent.append(open);return;}
 const linked=linkedDialogue(p);renderDialogueName(parent,linked||{dialogueName:p.dialogueName||''},name=>{snapshot();ensureNamedDialogue(k,name);renderFields();});
 selectControl(parent,'Выбрать диалог',linked?p.dialogueRef:'',[['','Выберите диалог'],...dialogueCatalog().map(x=>[x.id,x.name])],id=>{if(id){attachNamedDialogue(k,id);renderFields();}});
 const open=document.createElement('button');open.textContent=linked?'Редактор диалога ('+(linked.lines?.length||0)+')':'Создать новый диалог';
 open.onclick=()=>{thoughtsOnly=false;const id=linkedDialogue(p)?p.dialogueRef:ensureNamedDialogue(k,p.dialogueName||p.label||'');openDialogue(id);};parent.append(open);
}
function openDialogue(id=selected){dialogueWindow.hidden=false;drawDialogue(id);}

style.textContent+="#ae-dialogue-window .ae-dialogue-body.ae-edit-lines{display:flex;flex-direction:column;align-items:stretch;gap:8px;touch-action:pan-y}#ae-dialogue-window .ae-edit-lines>*{flex-shrink:0}#ae-dialogue-window .ae-dialog-timeline{display:flex;position:relative;align-items:stretch;gap:12px;padding:8px 8px 16px;overflow-x:auto;overflow-y:hidden;touch-action:pan-x;overscroll-behavior-x:contain;isolation:isolate}#ae-dialogue-window .ae-dialog-timeline>.ae-dialog-card{flex:0 0 min(260px,85%);box-sizing:border-box;position:relative;background:#211b16;transition:transform .18s ease}#ae-dialogue-window .ae-dialog-timeline>.ae-dragging{z-index:5;transition:none;opacity:.86;box-shadow:0 5px 18px #0009;pointer-events:none}#ae-dialogue-window .ae-dialog-timeline .ae-dialog-handle{cursor:grab;user-select:none;-webkit-user-select:none;touch-action:none}#ae-dialogue-window .ae-pose-carousel{min-width:0;margin:6px 0}#ae-dialogue-window .ae-pose-strip{position:relative;display:flex;gap:5px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;overscroll-behavior-x:contain;touch-action:pan-x;scrollbar-width:none;padding:5px 0}#ae-dialogue-window .ae-pose-strip::-webkit-scrollbar{display:none}#ae-dialogue-window .ae-pose-strip:before,#ae-dialogue-window .ae-pose-strip:after{content:\"\";flex:0 0 calc(27% - 5px)}#ae-dialogue-window .ae-pose-strip button{flex:0 0 46%;min-width:0;height:112px;scroll-snap-align:center;opacity:.48;transition:opacity .15s,transform .15s;transform:scale(.88);display:flex;align-items:center;justify-content:center;overflow:hidden}#ae-dialogue-window .ae-pose-strip button.ae-current-pose{opacity:1;transform:scale(1);border-color:#f5d69c;box-shadow:inset 0 0 0 1px #f5d69c}#ae-dialogue-window .ae-pose-strip img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none}#ae-dialogue-window .ae-pose-carousel select{margin-top:5px;min-height:28px}#ae-dialogue-window .ae-dialog-timeline:empty{display:none}@media(prefers-reduced-motion:reduce){#ae-dialogue-window .ae-dialog-timeline>.ae-dialog-card,#ae-dialogue-window .ae-pose-strip button{transition:none}}";
function previousSpeakerLine(rows,index){const speaker=rows[index]?.speaker;if(!speaker)return null;for(let i=index-1;i>=0;i--)if(rows[i]?.speaker===speaker)return rows[i];return null;}
// Open the source itself, not a scaled thumbnail. Keep the chosen pose and scroll position.
function openPoseDetail(src,label,preview){
 if(!src||!preview||dialogueWindow.hidden)return;
 dialogueWindow.querySelector('.ae-pose-detail')?.remove();
 const overlay=document.createElement('div');overlay.className='ae-pose-detail';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Просмотр позы: '+label);overlay.tabIndex=-1;
 overlay.style.cssText='position:absolute;inset:0;z-index:100;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:8px;box-sizing:border-box;background:#101419f5;overflow:hidden;border-radius:8px;touch-action:manipulation;cursor:zoom-out;';
 const caption=document.createElement('strong');caption.textContent=label;caption.style.cssText='color:#f4d8a4;flex:none;text-align:center';
 const img=document.createElement('img');img.alt=label;img.draggable=false;img.decoding='async';img.style.cssText='display:block;flex:1 1 0;min-height:0;min-width:0;width:100%;height:100%;max-width:100%;object-fit:contain;image-rendering:auto;transform:none;filter:none;opacity:1;';
 const info=document.createElement('small');info.textContent='Загрузка исходника…';info.style.cssText='flex:none;color:#f4d8a4;text-align:center';
 let fallback=false;img.onload=()=>{info.textContent=img.naturalWidth+' × '+img.naturalHeight+' px · тап для закрытия';};
 img.onerror=()=>{if(!fallback&&!window.algarCharacterManager?.isCustom(src)&&preview!==src){fallback=true;img.src=src;}else info.textContent='Не удалось загрузить изображение · тап для закрытия';};
 const close=()=>overlay.remove();
 overlay.onclick=ev=>{ev.preventDefault();ev.stopPropagation();close();};
 overlay.onkeydown=ev=>{if(['Escape','Enter',' '].includes(ev.key)){ev.preventDefault();ev.stopPropagation();close();}};
 overlay.append(caption,img,info);dialogueWindow.append(overlay);img.src=preview;overlay.focus({preventScroll:true});
}
// Edit an individual call projection. The dim reference image is editor-only.
function openCallMaskDetail(src,label,preview,row,onSave){
 if(!src||!preview||dialogueWindow.hidden||!window.algarCallMask)return;
 dialogueWindow.querySelector('.ae-pose-detail')?.remove();
 const api=window.algarCallMask,mask=api.values(row);
 const overlay=document.createElement('div');overlay.className='ae-pose-detail ae-call-mask-detail';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Маска зова: '+label);overlay.tabIndex=-1;
 const heading=document.createElement('strong');heading.textContent='Маска зова · '+label;
 const stage=document.createElement('div');stage.className='ae-mask-stage';
 const reference=document.createElement('img'),img=document.createElement('img');
 reference.className='ae-mask-reference';img.className='ae-mask-projection';
 for(const el of [reference,img]){el.alt='';el.draggable=false;el.decoding='async';}
 const circle=document.createElement('div');circle.className='ae-mask-circle';circle.setAttribute('aria-label','Переместить круглую маску');
 const grip=document.createElement('span');grip.className='ae-mask-radius';grip.setAttribute('aria-label','Изменить радиус маски');circle.append(grip);
 stage.append(reference,img,circle);
 const controls=document.createElement('div');controls.className='ae-mask-controls';
 const slider=(title,key,min,max)=>{const l=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output');l.append(document.createTextNode(title));input.type='range';input.min=min;input.max=max;input.step='1';input.value=mask[key];out.textContent=Math.round(mask[key])+'%';l.append(input,out);controls.append(l);input.oninput=()=>{mask[key]=Number(input.value);paint();};return {input,out,key};};
 const radius=slider('Размер','callMaskRadius',5,100),softness=slider('Растворение','callMaskSoftness',5,100);
 const hint=document.createElement('small');hint.textContent='Перетащи круг или его край. Тап вне круга — сохранить и закрыть.';
 overlay.append(heading,stage,controls,hint);dialogueWindow.append(overlay);
 function paint(){
  const g=api.geometry(mask,img);
  for(const s of [radius,softness]){s.input.value=mask[s.key];s.out.textContent=Math.round(mask[s.key])+'%';}
  if(!g){circle.hidden=true;return;}circle.hidden=false;
  const gradient=api.gradient(mask,img);img.style.maskImage=gradient;img.style.webkitMaskImage=gradient;
  circle.style.left=g.x+'px';circle.style.top=g.y+'px';circle.style.width=2*g.r+'px';circle.style.height=2*g.r+'px';
 }
 let closed=false,drag=null;
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(paint):null;observer?.observe(stage);
 function close(){if(closed)return;closed=true;observer?.disconnect();onSave({...mask});overlay.remove();}
 let fallback=false;img.onload=paint;img.onerror=()=>{if(!fallback&&!window.algarCharacterManager?.isCustom(src)&&preview!==src){fallback=true;reference.src=img.src=src;}else hint.textContent='Не удалось загрузить позу. Тап вне изображения — закрыть.';};
 stage.addEventListener('pointerdown',ev=>{
  if(ev.button>0||drag)return;
  const bounds=stage.getBoundingClientRect(),g=api.geometry(mask,img);if(!g){close();return;}
  const x=ev.clientX-bounds.left,y=ev.clientY-bounds.top,d=Math.hypot(x-g.x,y-g.y);
  const resizing=ev.target===grip||Math.abs(d-g.r)<=12;
  if(!resizing&&d>g.r){ev.preventDefault();ev.stopPropagation();close();return;}
  ev.preventDefault();ev.stopPropagation();
  drag={id:ev.pointerId,resize:resizing,x:ev.clientX,y:ev.clientY,mx:mask.callMaskX,my:mask.callMaskY};
  stage.setPointerCapture(ev.pointerId);
 });
 stage.addEventListener('pointermove',ev=>{
  if(!drag||drag.id!==ev.pointerId)return;
  const w=img.clientWidth,h=img.clientHeight,scale=Math.min(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
  if(!iw||!ih)return;
  if(drag.resize){const b=stage.getBoundingClientRect(),g=api.geometry(mask,img);mask.callMaskRadius=Math.max(5,Math.min(100,100*Math.hypot(ev.clientX-b.left-g.x,ev.clientY-b.top-g.y)/Math.min(iw,ih)));}
  else{mask.callMaskX=Math.max(0,Math.min(100,drag.mx+(ev.clientX-drag.x)*100/iw));mask.callMaskY=Math.max(0,Math.min(100,drag.my+(ev.clientY-drag.y)*100/ih));}
  paint();ev.preventDefault();
 });
 const end=ev=>{if(drag?.id===ev.pointerId)drag=null;};for(const type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,end);
 overlay.addEventListener('click',ev=>{ev.stopPropagation();if(ev.target===overlay||ev.target===heading||ev.target===hint)close();});
 overlay.addEventListener('keydown',ev=>{if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();close();}});
 img.src=reference.src=preview;paint();overlay.focus({preventScroll:true});
}
style.textContent+='#ae-dialogue-window .ae-call-mask-detail{position:absolute;inset:0;z-index:100;display:flex;flex-direction:column;align-items:stretch;gap:6px;padding:8px;box-sizing:border-box;background:#101419fa;color:#f4d8a4;border-radius:8px;text-align:center;overflow:hidden;touch-action:none}#ae-dialogue-window .ae-mask-stage{position:relative;flex:1;min-height:0;overflow:hidden;touch-action:none;cursor:crosshair;background:#090e13}#ae-dialogue-window .ae-mask-stage img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center;pointer-events:none}#ae-dialogue-window .ae-mask-reference{opacity:.16}#ae-dialogue-window .ae-mask-projection{filter:grayscale(1) sepia(1) saturate(2.5) hue-rotate(115deg) brightness(1.14) drop-shadow(0 0 5px #56e9c9)}#ae-dialogue-window .ae-mask-circle{position:absolute;box-sizing:border-box;border:1px dashed #91eee0;border-radius:50%;transform:translate(-50%,-50%);pointer-events:none;box-shadow:0 0 5px #5be9c855}#ae-dialogue-window .ae-mask-circle[hidden]{display:none}#ae-dialogue-window .ae-mask-radius{position:absolute;right:-8px;top:50%;width:16px;height:16px;transform:translateY(-50%);border-radius:50%;border:1px solid #e1fff7;background:#45bfae;pointer-events:auto;cursor:ew-resize}#ae-dialogue-window .ae-mask-controls{display:flex;gap:10px;justify-content:center;flex:none}#ae-dialogue-window .ae-mask-controls label{display:flex;align-items:center;gap:5px;flex:1;min-width:0}#ae-dialogue-window .ae-mask-controls input{min-width:0;flex:1;touch-action:pan-x;accent-color:#70d9c9}#ae-dialogue-window .ae-mask-controls output{min-width:3em}';
function poseCarousel(row,char,onChoose,inherit=false,inheritLabel='Как в блоке «Варианты»',layoutControl=null,maskEditor=null){
 const outer=document.createElement('div'),strip=document.createElement('div'),select=document.createElement('select');
 outer.className='ae-pose-carousel';strip.className='ae-pose-strip';strip.setAttribute('aria-label','Карусель поз');select.setAttribute('aria-label','Название позы');
 const manager=window.algarCharacterManager,artwork=window.algarAlternateAssets;
 const effective=inherit&&!row.pose?'':row.speaker==='irel'?(manager?.effectiveIrelPose(row.pose,char?.poses)??row.pose):row.speaker==='alan'?(manager?.effectiveAlanPose(row.pose,char?.poses)??row.pose):row.speaker==='katrin'?(manager?.effectiveKatrinPose(row.pose)??row.pose):row.pose;
 const sources=[...new Set(['',...(char?.poses||[]),...(effective?[effective]:[])])],buttons=[];
 const callRow=()=>maskEditor?.getRow?.()||row;
 function paintMasks(){if(row.rowType!=='call'||!window.algarCallMask)return;for(const b of buttons){const im=b.querySelector('img');if(!im||!im.naturalWidth)continue;const mask=window.algarCallMask.gradient(callRow(),im);im.style.maskImage=mask;im.style.webkitMaskImage=mask;}}
 let index=Math.max(0,sources.indexOf(effective||'')),committed=index,timer=0,ready=false;
 const label=src=>src?(manager?.label(row.speaker,src)||artwork?.poseLabel(src)||'Поза'):(inherit?inheritLabel:row.speaker==='remi'?'Авто · по реплике':'Без позы');
 function paint(i){index=i;select.selectedIndex=i;buttons.forEach((b,j)=>{b.classList.toggle('ae-current-pose',j===i);b.setAttribute('aria-pressed',String(j===i));});}
 function commit(i){paint(i);if(i!==committed){committed=i;onChoose(sources[i]);}}
 function center(i){const b=buttons[i];if(b)strip.scrollLeft=b.offsetLeft+b.offsetWidth/2-strip.clientWidth/2;}
 function nearest(){const mid=strip.scrollLeft+strip.clientWidth/2;let n=0,d=Infinity;buttons.forEach((b,j)=>{const a=Math.abs(b.offsetLeft+b.offsetWidth/2-mid);if(a<d){n=j;d=a;}});return n;}
 sources.forEach((src,i)=>{const b=document.createElement('button');b.type='button';b.title=label(src);b.setAttribute('aria-label',label(src));if(src){const img=document.createElement('img');img.loading='lazy';img.decoding='async';img.alt=label(src);img.draggable=false;const preview=window.algarMagic.portrait(src)||manager?.source(src)||artwork?.preview(src)||(!manager?.isCustom(src)?src:'');if(preview){img.src=preview;if(!manager?.isCustom(src))img.onerror=()=>{if(img.getAttribute('src')!==src)img.src=src;};}if(row.rowType==='call')img.addEventListener('load',()=>requestAnimationFrame(paintMasks));b.append(img);}else b.textContent=inherit?(inheritLabel==='Как в блоке «Варианты»'?'Общая поза':inheritLabel):'Без позы';b.onclick=()=>{clearTimeout(timer);commit(i);center(i);if(src){const url=manager?.source(src)||artwork?.preview(src)||(!manager?.isCustom(src)?src:'');if(row.rowType==='call'&&maskEditor)openCallMaskDetail(src,label(src),url,callRow(),value=>{maskEditor.save(value);paintMasks();});else openPoseDetail(src,label(src),url);}};buttons.push(b);strip.append(b);select.add(new Option(label(src),src));});
 const poseControls=document.createElement('div');poseControls.className='ae-pose-controls';poseControls.append(select);if(layoutControl)poseControls.append(layoutControl);outer.append(strip,poseControls);outer.classList.toggle('ae-call-pose',row.rowType==='call');paint(index);
 select.onchange=()=>{clearTimeout(timer);commit(select.selectedIndex);center(index);};
 strip.addEventListener('scroll',()=>{if(!ready||!strip.isConnected||!strip.clientWidth)return;const next=nearest();if(next!==index)paint(next);clearTimeout(timer);const settle=()=>{if(!strip.isConnected||!strip.clientWidth)return;if(strip.hasAttribute('data-ae-panning')){timer=setTimeout(settle,100);return;}commit(nearest());};timer=setTimeout(settle,140);},{passive:true});
 // Vertical wheel and trackpad gestures must scroll the dialogue body, not change poses.
 requestAnimationFrame(()=>{if(!strip.isConnected)return;center(index);ready=true;paintMasks();});
 return outer;
}
// iPad: permit vertical panning through the horizontal timeline and pose strips.
style.textContent+="\n/* BETA 3.61 — compact, independently scrollable dialogue cards. */\n#ae-dialogue-window{touch-action:pan-x pan-y}\n#ae-dialogue-window .ae-dialogue-body.ae-edit-lines{flex:1;min-height:0;gap:5px;touch-action:pan-x pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior-y:contain}\n#ae-dialogue-window .ae-dialog-timeline{gap:7px;padding:4px 3px 9px;align-items:flex-start;touch-action:pan-x pan-y;overscroll-behavior-x:contain;overscroll-behavior-y:auto;scrollbar-width:thin;-webkit-overflow-scrolling:touch}\n#ae-dialogue-window .ae-dialog-timeline>.ae-dialog-card{flex:0 0 min(218px,82%);padding:4px;border-width:1px;font-size:11px}\n#ae-dialogue-window .ae-dialog-card-head{display:flex;align-items:center;gap:4px;border-radius:4px;padding:2px;min-height:27px;color:#fff;text-shadow:0 1px 3px #000}\n#ae-dialogue-window .ae-dialog-card-head .ae-dialog-handle{flex:none;padding:2px 6px;font-size:17px;line-height:1;touch-action:none}\n#ae-dialogue-window .ae-dialog-card-name{display:flex;align-items:center;justify-content:space-between;gap:4px;flex:1;min-width:0;font-weight:600;cursor:pointer}\n#ae-dialogue-window .ae-dialog-card-name input[type=color]{flex:none;width:24px;height:24px;padding:0;border:0;background:transparent;cursor:pointer}\n#ae-dialogue-window .ae-dialog-card label{margin:2px 0}\n#ae-dialogue-window .ae-dialog-card select{min-height:26px;margin:2px 0;font-size:12px}\n#ae-dialogue-window .ae-dialog-card textarea{min-height:48px;resize:vertical;font-size:12px;touch-action:auto}\n#ae-dialogue-window .ae-dialog-card .ae-pose-carousel{margin:3px 0}\n#ae-dialogue-window .ae-pose-strip{touch-action:pan-x pan-y;scroll-snap-type:x proximity;padding:2px 0}\n#ae-dialogue-window .ae-pose-strip button{height:82px}\n#ae-dialogue-window .ae-pose-controls{display:flex;align-items:center;gap:4px;min-width:0}\n#ae-dialogue-window .ae-pose-controls select{flex:1;min-width:0;width:0;margin:0}\n#ae-dialogue-window .ae-pose-layout{flex:0 0 30px;height:30px;display:grid;place-items:center;padding:3px}\n#ae-dialogue-window .ae-pose-layout svg{width:21px;height:21px}\n#ae-dialogue-window .ae-dialog-card-actions{display:flex;gap:4px;margin-top:3px}\n#ae-dialogue-window .ae-dialog-card-actions button{flex:1;padding:3px}\n#ae-dialogue-window .ae-call-pose img{filter:grayscale(1) sepia(1) saturate(2.5) hue-rotate(115deg) brightness(1.14) drop-shadow(0 0 3px #56e9c9);opacity:.70}\n";
// Each gesture keeps the owner selected at its start, even at scroll boundaries.
style.textContent+='#ae-dialogue-window .ae-dialog-timeline{touch-action:none}#ae-dialogue-window .ae-dialog-timeline :is(.ae-pose-carousel,.ae-pose-strip,textarea){touch-action:none}#ae-dialogue-window .ae-dialog-timeline textarea{overscroll-behavior:contain;overflow-y:auto}#ae-dialogue-window .ae-pose-strip[data-ae-panning]{scroll-snap-type:none}';
function dialogueScrollAxis(dx,dy){return Math.abs(dx)>Math.abs(dy)?'x':'y';}
function dialogueTextOverflows(input){return !!input&&input.scrollHeight>input.clientHeight+1;}
function dialogueGestureOwner(zone,axis,overflow){
 if(zone==='pose')return axis==='x'?'pose':'none';
 if(axis==='x')return 'timeline';
 return zone==='text'&&overflow?'text':'body';
}
// Frame-rate independent kinetic scrolling. Keep the same owner until the gesture ends.
const dialogueScrollPhysics={decay:325,maxSpeed:3.2,minSpeed:.035,releaseAge:95,window:105};
function dialogueScrollLimit(el,axis){return Math.max(0,axis==='x'?el.scrollWidth-el.clientWidth:el.scrollHeight-el.clientHeight);}
function dialogueScrollRead(el,axis){return axis==='x'?el.scrollLeft:el.scrollTop;}
function dialogueScrollWrite(el,axis,value){if(axis==='x')el.scrollLeft=value;else el.scrollTop=value;}
function dialogueScrollClamp(value,max){return Math.max(0,Math.min(max,value));}
function dialogueReleaseSpeed(samples,now){
 if(samples.length<2||now-samples.at(-1).t>dialogueScrollPhysics.releaseAge)return 0;
 const last=samples.at(-1),first=samples.find(s=>last.t-s.t<=dialogueScrollPhysics.window)||samples[0],dt=last.t-first.t;
 if(dt<8)return 0;
 return Math.max(-dialogueScrollPhysics.maxSpeed,Math.min(dialogueScrollPhysics.maxSpeed,(last.p-first.p)/dt));
}
function dialogueInertiaStep(pos,speed,dt,max){
 const decay=Math.exp(-dt/dialogueScrollPhysics.decay),raw=pos+speed*dialogueScrollPhysics.decay*(1-decay),next=dialogueScrollClamp(raw,max);
 return {pos:next,speed:raw!==next?0:speed*decay};
}
function installDialogueScrolling(body,timeline){
 let gesture=null,coast=null,frame=0,suppressUntil=0;
 const now=()=>performance.now();
 function zoneFor(target){
  const carousel=target.closest('.ae-pose-carousel');
  if(carousel)return {zone:'pose',strip:carousel.querySelector('.ae-pose-strip')};
  const input=target.closest('textarea');
  if(input)return {zone:'text',input};
  return {zone:'card'};
 }
 function targetFor(owner,g){
  return owner==='pose'?g.strip:owner==='timeline'?timeline:owner==='text'?g.input:owner==='body'?body:null;
 }
 function releaseStrip(g){g?.strip?.removeAttribute('data-ae-panning');}
 function stop(){
  if(frame)cancelAnimationFrame(frame);frame=0;
  if(gesture?.target)dialogueScrollWrite(gesture.target,gesture.axis,gesture.pos);
  releaseStrip(gesture);releaseStrip(coast);gesture=null;coast=null;
 }
 function draw(t){
  frame=0;
  if(!timeline.isConnected||!body.isConnected){stop();return;}
  if(gesture?.target){dialogueScrollWrite(gesture.target,gesture.axis,gesture.pos);return;}
  if(!coast)return;
  const c=coast,dt=Math.min(48,Math.max(0,t-c.t));c.t=t;
  const next=dialogueInertiaStep(c.pos,c.speed,dt,dialogueScrollLimit(c.target,c.axis));c.pos=next.pos;c.speed=next.speed;
  dialogueScrollWrite(c.target,c.axis,c.pos);
  if(Math.abs(c.speed)<dialogueScrollPhysics.minSpeed){releaseStrip(c);coast=null;return;}
  frame=requestAnimationFrame(draw);
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(draw);}
 function finish(ev,allowInertia){
  if(!gesture)return;
  const g=gesture;gesture=null;
  if(frame)cancelAnimationFrame(frame);frame=0;
  if(!g.axis){releaseStrip(g);return;}
  suppressUntil=now()+300;
  if(g.target)dialogueScrollWrite(g.target,g.axis,g.pos);
  const speed=allowInertia?dialogueReleaseSpeed(g.samples,now()):0;
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if(!g.target||reduced||Math.abs(speed)<dialogueScrollPhysics.minSpeed){releaseStrip(g);return;}
  coast={target:g.target,axis:g.axis,pos:g.pos,speed,t:now(),strip:g.strip};schedule();
 }
 // Touching anywhere in the editor immediately stops the previous glide.
 body.addEventListener('touchstart',()=>{stop();suppressUntil=0;},{capture:true,passive:true});
 body.addEventListener('pointerdown',ev=>{if(ev.pointerType!=='touch'){stop();suppressUntil=0;}},{capture:true,passive:true});
 timeline.addEventListener('touchstart',ev=>{
  if(ev.touches.length!==1||ev.target.closest('input,select,.ae-dialog-handle,.ae-pose-controls'))return;
  const t=ev.touches[0],g=zoneFor(ev.target);
  gesture={...g,id:t.identifier,x:t.clientX,y:t.clientY,axis:null,owner:null,overflow:dialogueTextOverflows(g.input),samples:[],start:now()};
 },{passive:true});
 timeline.addEventListener('touchmove',ev=>{
  if(!gesture||timeline.hasAttribute('data-dragging'))return;
  if(ev.touches.length!==1){finish(ev,false);return;}
  const t=ev.touches[0],g=gesture;if(t.identifier!==g.id)return;
  let dx=t.clientX-g.x,dy=t.clientY-g.y;const time=now();
  if(!g.axis){
   const distance=Math.hypot(dx,dy);if(distance<5)return;
   g.axis=dialogueScrollAxis(dx,dy);g.owner=dialogueGestureOwner(g.zone,g.axis,g.overflow);g.target=targetFor(g.owner,g);
   if(g.target){g.pos=dialogueScrollRead(g.target,g.axis);g.samples.push({t:g.start,p:g.pos});}
   if(g.owner==='pose')g.strip?.setAttribute('data-ae-panning','');
   // Consume only the dead zone, without a sudden jump on axis lock.
   const fraction=Math.max(0,1-5/distance);dx*=fraction;dy*=fraction;
  }
  if(ev.cancelable)ev.preventDefault();
  if(g.target){
   g.pos=dialogueScrollClamp(g.pos-(g.axis==='x'?dx:dy),dialogueScrollLimit(g.target,g.axis));
   g.samples.push({t:time,p:g.pos});
   while(g.samples.length>2&&time-g.samples[0].t>dialogueScrollPhysics.window)g.samples.shift();
   schedule();
  }
  g.x=t.clientX;g.y=t.clientY;
 },{passive:false});
 timeline.addEventListener('touchend',ev=>finish(ev,true),{passive:true});
 timeline.addEventListener('touchcancel',ev=>finish(ev,false),{passive:true});
 timeline.addEventListener('click',ev=>{if(now()<suppressUntil){ev.preventDefault();ev.stopImmediatePropagation();}},{capture:true});
 // Native wheel/trackpad already provide momentum; don't add a second coast.
 timeline.addEventListener('wheel',ev=>{
  if(ev.ctrlKey||ev.target.closest('input,select'))return;stop();
  const g=zoneFor(ev.target),factor=ev.deltaMode===1?16:ev.deltaMode===2?body.clientHeight:1;
  let dx=ev.deltaX*factor,dy=ev.deltaY*factor;
  if(ev.shiftKey&&!dx){dx=dy;dy=0;}
  const axis=dialogueScrollAxis(dx,dy);ev.preventDefault();
  if(g.zone==='pose'){if(g.strip)g.strip.scrollLeft+=axis==='x'?dx:dy;return;}
  const owner=dialogueGestureOwner(g.zone,axis,dialogueTextOverflows(g.input)),target=targetFor(owner,g);
  if(target)dialogueScrollWrite(target,axis,dialogueScrollRead(target,axis)+(axis==='x'?dx:dy));
 },{passive:false});
}
function dialogueDrag(timeline,box,handle,i,onMove){
 handle.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||timeline.hasAttribute('data-dragging'))return;
  e.preventDefault();timeline.setAttribute('data-dragging','');
  const list=Array.from(timeline.children),step=list.length>1?list[1].offsetLeft-list[0].offsetLeft:box.offsetWidth+12;
  const centers=list.map(el=>el.offsetLeft+el.offsetWidth/2),startX=e.clientX,startY=e.clientY,startScroll=timeline.scrollLeft,id=e.pointerId;
  let x=startX,y=startY,target=i,moving=false,frame=0;
  function layout(){
   if(!timeline.isConnected){finish(null,false);return;}
   const tr=timeline.getBoundingClientRect(),dx=x-startX+timeline.scrollLeft-startScroll,dy=y-startY,mid=centers[i]+dx;
   target=i;
   if(mid>centers[i]){while(target+1<list.length&&mid>(centers[target]+centers[target+1])/2)target++;}
   else{while(target>0&&mid<(centers[target]+centers[target-1])/2)target--;}
   list.forEach((el,j)=>{if(j===i){el.style.transform='translate('+dx+'px,'+dy+'px)';return;}const shift=target>i&&j>i&&j<=target?-step:target<i&&j>=target&&j<i?step:0;el.style.transform=shift?'translateX('+shift+'px)':'';});
   const edge=Math.min(48,tr.width/5),v=x<tr.left+edge?-Math.min(14,(tr.left+edge-x)/3):x>tr.right-edge?Math.min(14,(x-tr.right+edge)/3):0;
   if(v)timeline.scrollLeft+=v;
   frame=requestAnimationFrame(layout);
  }
  function move(ev){if(ev.pointerId!==id)return;x=ev.clientX;y=ev.clientY;if(!moving&&Math.hypot(x-startX,y-startY)>6){moving=true;box.classList.add('ae-dragging');layout();}if(moving)ev.preventDefault();}
  function finish(ev,save){if(ev&&ev.pointerId!==id)return;cancelAnimationFrame(frame);timeline.removeEventListener('pointermove',move);timeline.removeEventListener('pointerup',up);timeline.removeEventListener('pointercancel',cancel);timeline.removeEventListener('lostpointercapture',cancel);timeline.removeAttribute('data-dragging');box.classList.remove('ae-dragging');list.forEach(el=>el.style.transform='');if(timeline.hasPointerCapture(id))timeline.releasePointerCapture(id);if(save&&moving&&target!==i)onMove(target);}
  const up=ev=>finish(ev,true),cancel=ev=>finish(ev,false);
  timeline.addEventListener('pointermove',move);timeline.addEventListener('pointerup',up);timeline.addEventListener('pointercancel',cancel);timeline.addEventListener('lostpointercapture',cancel);timeline.setPointerCapture(id);
 };
}
style.textContent+='#ae-dialogue-window .ae-dialogue-toolbar{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch;gap:4px;min-width:0}#ae-dialogue-window .ae-dialogue-toolbar button{min-width:0;margin:0;padding:5px 3px;white-space:normal;overflow-wrap:normal;font-size:clamp(10px,1.1cqw,12px);line-height:1.15;min-height:30px}';
// Resolve adjacency before dropping empty cards from playback.
function playableDialogueLines(rows){
 return rows.flatMap((row,i)=>{
  if(!dialogueRowPlayable(row))return [];
  if(row.magicOnly&&row.magicAnchor&&!dialogueRowPlayable(rows[i-1]))return [];
  if(row.rowType==='call'&&row.callAnchor&&!dialogueRowPlayable(rows[i-1]))return [{...row,callAnchor:''}];
  return [row];
 });
}
function previousCallPose(lines,i){
 const host=window.algarMagic.linked(lines,i-1)||lines[i-1];
 return host?.speaker&&host.speaker!==lines[i].speaker&&host.rowType!=='call'&&host.rowType!=='choices'?host:null;
}
function callPoseControls(box,p,i,edit,layout){
 const row=p.lines[i];
 if(row.rowType!=='call')return;
 const host=previousCallPose(p.lines,i),stage=p.lines[i-1]?.magicOnly&&!p.lines[i-1].magicAnchor;
 const label=document.createElement('label'),check=document.createElement('input');
 check.type='checkbox';
 check.checked=!!row.callAnchor;
 check.disabled=!host&&!stage&&!check.checked;
 check.onchange=()=>{
  if(!check.checked){edit('callAnchor','');return;}
  if(!dialogueRowPlayable(p.lines[i-1])){check.checked=false;say('Заполните текст предыдущей реплики');return;}
  layout.pinPrevious=true;
  layout.click();
 };
 label.append(check,p.lines[i-1]?.magicOnly?' Прикрепить к предыдущему эффекту':' Привязать к позе предыдущей реплики');
 box.append(label);
 const lightLabel=document.createElement('label'),light=document.createElement('input');
 const placed=Number.isFinite(row.callGlowX)&&Number.isFinite(row.callGlowY);
 light.type='checkbox';light.checked=row.callGlowEnabled??placed;
 light.onchange=()=>{
  if(light.checked&&!placed){
   // First placement is a draft. Cancelling leaves the card unchanged.
   layout.enableGlow=true;layout.click();return;
  }
  edit('callGlowEnabled',light.checked);
 };
 lightLabel.append(light,' Добавить мерцание кристалла');box.append(lightLabel);
 if(light.checked){
  const locate=document.createElement('button');locate.type='button';
  locate.textContent='Расположить мерцание';locate.onclick=()=>layout.click();box.append(locate);
 }
 if(!host&&!stage){
  const hint=document.createElement('small');
  hint.textContent='Перед Зовом нужна реплика другого персонажа.';
  box.append(hint);
 }
}
let dialogueBookmark;
function rememberDialogue(id,timeline,body){
 dialogueBookmark={id,x:timeline.scrollLeft,y:body.scrollTop,
  expanded:[...timeline.querySelectorAll('details[open]')].map(d=>d.closest('article')?.dataset.index)};
}
function revealNewLine(index){
 const strip=dialogueWindow.querySelector('.ae-dialog-timeline'),target=strip?.children[index];
 if(!target)return;
 target.classList.add('ae-fresh-line');
 document.addEventListener('pointerdown',()=>target.classList.remove('ae-fresh-line'),{capture:true,once:true});
 requestAnimationFrame(()=>{
  if(!target.isConnected)return;
  strip.scrollLeft=target.offsetLeft-(strip.clientWidth-target.offsetWidth)/2;
  const body=strip.parentElement,top=target.getBoundingClientRect().top-body.getBoundingClientRect().top;
  if(top<0||top>body.clientHeight-85)body.scrollTop+=top-12;
 });
}
style.textContent+='#ae-dialogue-window .ae-dialog-timeline>.ae-dialog-card.ae-fresh-line{background:#234735;border-color:#85edb5!important;box-shadow:inset 0 0 0 2px #85edb5,0 0 9px #55d89488}';
function drawDialogue(editKey=selected){const p=dialogueRecord(editKey);if(!p){openSceneDialogues();return;}const magic=window.algarMagic;p.lines=magic.split(p.lines||[]);if(p.lines?.some(r=>r.rowType!=='choices'&&r.choices?.length)){p.lines=separateChoiceRows(p.lines);dirty=true;persist();}const chars=(bridge()?.characters?.()||[]).filter(c=>c.poses?.length),lines=p.lines||[];const oldTimeline=dialogueWindow.querySelector('.ae-dialog-timeline'),oldBody=oldTimeline?.parentElement,keepScroll=oldTimeline?.dataset.dialogueKey===editKey,scrollX=keepScroll?oldTimeline.scrollLeft:0,scrollY=keepScroll?oldBody.scrollTop:0;dialogueWindow.replaceChildren();const head=document.createElement('header');head.textContent=thoughtsOnly?'Редактор мыслей':'Редактор диалогов';const close=document.createElement('button');close.textContent='Закрыть';close.onclick=()=>{dialogueWindow.hidden=true;renderFields();};const back=document.createElement('button');back.textContent='Все диалоги';back.onclick=()=>{const n=nativeEditParts(editKey);if(n&&inspectionIds.includes(n[0])&&!groupedInspection(n[0]))openInspectionGroup(n[0]);else openSceneDialogues();};head.append(back,dialogueDeleteButton(p.dialogueName||'Диалог / мысли',()=>removeDialogueBlock(editKey,p.dialogueName||'Диалог / мысли')),close);dialogueWindow.append(head);const body=document.createElement('div');body.className='ae-dialogue-body';dialogueWindow.append(body);if(editableDialogue(editKey)||thoughtsOnly){renderDialogueName(body,p,name=>{p.dialogueName=name;dirty=true;persist();});}renderChainChoice(body,editKey,p);const native=nativeEditParts(editKey);if(native){const hint=document.createElement('p');hint.textContent='Исходное сюжетное событие сохраняется; добавленные реплики проигрываются до перехода к следующему шагу сценария.';body.append(hint);}const guardPhase=guardStoryPhase(editKey);if(guardPhase){renderGuardSource(body,guardPhase[1],guardPhase[2],editKey);const hint=document.createElement('p');hint.textContent=guardPhase[1]==='first'?'Запуск: первый разговор с охраной. После окончания сохраняется отказ в допуске.':'Запуск: повторное обращение после отказа. После окончания возврат в коридор.';body.append(hint);}const isThought=thoughtsOnly;renderPresentationChoice(body,p,()=>{dirty=true;persist();});renderMoodSettings(body,chars,editKey);const floor=document.createElement('button');floor.type='button';floor.title='Общий масштаб и положение';floor.textContent='Общий масштаб · '+(p.dialogueScale??100)+'%';floor.disabled=!lines.some(r=>!r.magicOnly);floor.onclick=()=>{const origin=dialogueOrigin(editKey),all=p.lines.filter(r=>!r.magicOnly).map(r=>({...r,thought:isThought||r.thought}));rememberDialogue(editKey,timeline,body);dialogueWindow.hidden=true;mode(false);dialoguePreview(editKey,all,isThought?origin:null,{common:true,onSave:value=>{p.dialogueScale=value.scale;p.dialogueX=value.x;p.dialogueY=value.y;if(value.alignFloor)for(const r of p.lines){r.actorY=null;r.actorFloor=null;r.actorOffsetY=0;}dirty=true;persist();},onClose:()=>{mode(true);selected=origin?key(origin):'';thoughtsOnly=isThought;openDialogue(editKey);}}, {scale:p.dialogueScale??100,x:p.dialogueX??0,y:p.dialogueY??0});};const toolbar=document.createElement('div');toolbar.className='ae-dialogue-toolbar';toolbar.append(floor);body.append(toolbar);body.classList.add('ae-edit-lines');const timeline=document.createElement('div');timeline.className='ae-dialog-timeline';timeline.dataset.dialogueKey=editKey;body.append(timeline);const update=(rows,rebuild=true)=>{p.lines=rows;dirty=true;persist();if(rebuild)drawDialogue(editKey);else test.disabled=!rows.some(dialogueRowPlayable);};lines.forEach((row,i)=>{const box=document.createElement('article');box.className='ae-dialog-card';box.dataset.index=i;box.style.borderColor=charColor(row.speaker);const edit=(k,v,rebuild=true)=>{const rows=(p.lines||[]).map(x=>({...x}));rows[i][k]=v;if(k==='pose')rows[i].magicOff=true;if(k==='speaker'&&rows[i].rowType==='choices')rows[i].choices=(rows[i].choices||[]).map(o=>(o.speaker||'irel')===v?{...o,speaker:v}:{...o,speaker:v,pose:'',poseOverride:false});if(k==='side')rows[i].actorX=null;if(k==='speaker'){rows[i].pose='';const prev=rows[i-1];if(prev)rows[i].side=prev.speaker===v?prev.side:prev.side==='left'?'right':'left';else if(rows[i+1])rows[i].side=rows[i+1].speaker===v?rows[i+1].side:rows[i+1].side==='left'?'right':'left';}update(rows,rebuild);};const cardHead=document.createElement('div');cardHead.className='ae-dialog-card-head';cardHead.style.background=charColor(row.speaker);const handle=document.createElement('span');handle.className='ae-dialog-handle';handle.textContent='⠿';handle.title='Перетащить реплику';handle.setAttribute('aria-label',handle.title);const heading=document.createElement('label');heading.className='ae-dialog-card-name';heading.textContent=(i+1)+' · '+(row.rowType==='choices'?'Варианты · ':row.rowType==='call'?'Зов · ':row.rowType==='magic'?'Эффект · ':'')+(chars.find(c=>c.id===row.speaker)?.name||row.speaker);const color=document.createElement('input');color.type='color';color.value=charColor(row.speaker);color.title='Цвет персонажа';color.setAttribute('aria-label',color.title);color.oninput=()=>{cardHead.style.background=color.value;box.style.borderColor=color.value;};color.onchange=()=>{characterColors[row.speaker]=color.value;try{localStorage.setItem(colorKey,JSON.stringify(characterColors));}catch{}drawDialogue(editKey);};if(row.magicOnly){heading.textContent=(i+1)+' · Эффект';cardHead.style.background='#327568';}else heading.append(color);cardHead.append(handle,heading);box.append(cardHead);dialogueDrag(timeline,box,handle,i,target=>{const rows=(p.lines||[]).slice();const [m]=rows.splice(i,1);rows.splice(target,0,m);update(rows);});if(!row.magicOnly)selectControl(box,'Персонаж',row.speaker,chars.map(c=>[c.id,c.name]),v=>edit('speaker',v));selectControl(box,'Тип',row.rowType==='choices'?'choices':row.rowType==='call'?'call':row.rowType==='magic'?'magic':row.thought?'thought':'speech',[['speech','Речь'],['thought','Мысль'],['call','Зов'],['magic','Эффект'],['choices','Варианты']],v=>{const rows=p.lines.map(r=>({...r}));let r=rows[i];
 if(v==='magic'){
  const keep=!!r.text?.trim()||!!r.choices?.length;
  const at=i+Number(keep);
  rows.splice(at,keep?0:1,magic.card({...r,effects:[]},keep?r.rowType!=='choices':!!magic.host(rows,i)));
  update(rows);if(keep)revealNewLine(at);return;
 }
 if(r.magicOnly){
  const prev=magic.host(rows,i);
  r=rows[i]={speaker:prev?.speaker||chars[0]?.id||'irel',side:prev?.side||'right',text:'',pose:'',nativeSlot:r.nativeSlot};
 }
 if(v==='choices'){r.rowType='choices';r.thought=false;r.choices=r.choices||[];r.hideAfter=false;}else{r.magicOff=true;if(v==='call')r.rowType='call';else delete r.rowType;r.thought=v==='thought';delete r.choices;}update(rows);});if(row.rowType==='choices'&&i>0){const l=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=!!row.noPrevious;check.onchange=()=>edit('noPrevious',check.checked,false);l.append(check,document.createTextNode(' Не обращаться к предыдущей реплике'));box.append(l);}if(row.magicOnly){
 const pin=document.createElement('label'),check=document.createElement('input');
 check.type='checkbox';check.checked=!!row.magicAnchor;check.disabled=!magic.host(lines,i)&&!check.checked;
 check.onchange=()=>edit('magicAnchor',check.checked?'previous':'');
 pin.append(check,' Прикрепить к предыдущей реплике');box.append(pin);
 magic.picker(box,row,edit,{click(j){
  const current=p.lines[i],owner=magic.linked(p.lines,i),origin=dialogueOrigin(editKey);
  if(current.magicAnchor&&(!owner||!dialogueRowPlayable(owner))){say('Перед эффектом нужна реплика');return;}
  const effects=magic.items(current),fx=magic.bind(effects[j],owner),preview=owner?{...owner,magicFx:fx}:{speaker:'',text:'',stageEffect:true,magicFx:fx};
  rememberDialogue(editKey,timeline,body);dialogueWindow.hidden=true;mode(false);
  dialoguePreview(editKey,[preview],null,{magic:true,onSave:patched=>{
   effects[j]=magic.settings(patched.magicFx);p.lines[i]=magic.card({...current,effects},!!current.magicAnchor);dirty=true;persist();
  },onClose:()=>{mode(true);selected=origin?key(origin):'';thoughtsOnly=isThought;openDialogue(editKey);}},
  {scale:p.dialogueScale??100,x:p.dialogueX??0,y:p.dialogueY??0,rosterRows:p.lines.filter(r=>!r.magicOnly)});
 }},dialogueWindow,p,i,chars);
 }else{
 const char=chars.find(c=>c.id===row.speaker),poseSlot=document.createElement('div');poseSlot.className='ae-pose-slot';box.append(poseSlot);const hideLabel=document.createElement('label'),hidePose=document.createElement('input');hidePose.type='checkbox';hidePose.checked=!!row.hideAfter;hidePose.onchange=()=>edit('hideAfter',hidePose.checked,false);hideLabel.append(hidePose,document.createTextNode(row.rowType==='call'?' Завершить зов после реплики':' Убрать позу после реплики'));box.append(hideLabel);selectControl(box,'Сторона персонажа',row.side,[['left','Слева'],['right','Справа']],v=>edit('side',v));const layout=document.createElement('button');layout.type='button';layout.className='ae-pose-layout';layout.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/></svg>';layout.title='Расположение на сцене';layout.setAttribute('aria-label',layout.title);callPoseControls(box,p,i,edit,layout);
layout.onclick=()=>{
 const current=p.lines[i],origin=dialogueOrigin(editKey),previous=previousSpeakerLine(p.lines,i);
 const host=current.rowType==='call'&&dialogueRowPlayable(p.lines[i-1])&&(layout.pinPrevious||current.callAnchor)?previousCallPose(p.lines,i):null;
 const draft={...current};
 if(layout.enableGlow)draft.callGlowEnabled=true;
 const chain=current.rowType==='call'&&(layout.pinPrevious||current.callAnchor)&&p.lines[i-1]?.magicOnly&&(host||!p.lines[i-1].magicAnchor)?magic.items(p.lines[i-1]).map(item=>magic.bind(item,host)):null;
 const callPrevious=host|| (!chain&&current.rowType==='call'&&dialogueRowPlayable(p.lines[i-1])?{...p.lines[i-1]}:null);
 if(host||chain)draft.callAnchor='previous';
 if(chain&&!host)delete draft.callOffset;
rememberDialogue(editKey,timeline,body);dialogueWindow.hidden=true;mode(false);dialoguePreview(editKey,[{...draft,thought:thoughtsOnly||draft.thought}],thoughtsOnly?origin:null,{host,chain,callPrevious,previous:draft.rowType!=='call'&&draft.rowType!=='magic'&&previous?{...previous,thought:isThought||previous.thought}:null,onSave:patch=>{
 Object.assign(p.lines[i],patch);dirty=true;persist();},onClose:()=>{mode(true);selected=origin?key(origin):'';thoughtsOnly=isThought;if(editableDialogue(editKey)||selected)openDialogue(editKey);}}, {scale:p.dialogueScale??100,x:p.dialogueX??0,y:p.dialogueY??0,rosterRows:p.lines.filter(r=>!r.magicOnly)});};poseSlot.append(poseCarousel(row,char,src=>edit('pose',src,false),false,undefined,layout,{getRow:()=>p.lines[i],save:mask=>{const rows=p.lines.map((r,j)=>j===i?{...r,...mask}:r);update(rows,false);}}));if(row.rowType!=='choices'){const input=document.createElement('textarea');input.rows=2;input.value=row.text;input.placeholder='Текст';input.oninput=()=>edit('text',input.value,false);box.append(input);}renderReplyChoices(box,row,chars,editKey,edit);}const del=document.createElement('button');del.textContent='Удалить';del.onclick=()=>{if(confirm('Точно убрать реплику?'))update((p.lines||[]).filter((_,j)=>j!==i));};const dup=document.createElement('button');dup.textContent='Дублировать';dup.onclick=()=>{const rows=(p.lines||[]).slice();const copy=structuredClone(rows[i]);delete copy.effectKey;rows.splice(i+1,0,copy);update(rows);revealNewLine(i+1);};const actions=document.createElement('div');actions.className='ae-dialog-card-actions';actions.append(dup,del);box.append(actions);timeline.append(box);});timeline.scrollLeft=scrollX;body.scrollTop=scrollY;installDialogueScrolling(body,timeline);const appendLine=thought=>{const rows=p.lines||[],prev=rows.findLast(r=>!r.magicOnly),speaker=prev?.speaker||chars[0]?.id||'irel';update([...rows,{speaker,magicOff:true,text:'',pose:'',side:prev?.side||'right',thought,hideAfter:false,...(prev?.nativeSlot!=null?{nativeSlot:prev.nativeSlot}:{})}]);revealNewLine(rows.length);};const add=document.createElement('button');add.type='button';add.textContent='+ Добавить реплику';add.onclick=()=>appendLine(isThought);toolbar.append(add);const test=document.createElement('button');test.type='button';test.textContent='Посмотреть на сцене';test.disabled=!lines.some(x=>dialogueRowPlayable(x));test.onclick=()=>{const origin=dialogueOrigin(editKey);rememberDialogue(editKey,timeline,body);dialogueWindow.hidden=true;mode(false);dialoguePreview(editKey,playableDialogueLines(p.lines).map(x=>thoughtsOnly?{...x,thought:true}:x),thoughtsOnly?origin:null,null,{scale:p.dialogueScale??100,x:p.dialogueX??0,y:p.dialogueY??0});};toolbar.append(test);
 const mark=dialogueBookmark;dialogueBookmark=null;
 if(mark?.id===editKey){
  for(const index of mark.expanded){const details=timeline.children[index]?.querySelector('details');if(details)details.open=true;}
  const restore=()=>{if(timeline.isConnected){timeline.scrollLeft=mark.x;body.scrollTop=mark.y;}};
  restore();requestAnimationFrame(restore);
 }
}
function renderFields(){
 fields.replaceChildren();const e=find(selected),p=item(selected)||{},r=rec();
 panel.classList.toggle('has-element',!!e);inspector.hidden=!e;
 if(inspector.dataset.selection!==selected){inspector.scrollTop=0;inspector.dataset.selection=selected;}
 renderSceneTransition(e,p);
 if(active&&panel.style.left)requestAnimationFrame(()=>{if(active)positionPanel(parseFloat(panel.style.left),parseFloat(panel.style.top));});
 if(e){
  if(e instanceof HTMLButtonElement){
   const kind=p.kind==='original'||!p.kind?nativeKind(e):p.kind;
   const typeTitle=document.createElement('strong');typeTitle.textContent=types.find(([id])=>id===(p.kind&&p.kind!=='original'?p.kind:nativeKind(e)))?.[1]||'Взаимодействие';fields.append(typeTitle);renderAppearance(fields,e,p);
   const l=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=p.caption??!!(labelOf(e)&&!labelOf(e).hidden);check.style.width='auto';l.append(check,document.createTextNode(' Добавить подпись под кнопкой'));check.onchange=()=>{snapshot();change('caption',check.checked);persist();renderFields();};fields.append(l);
   if(check.checked&&kind!=='arrow'){const l=document.createElement('label'),i=document.createElement('input');i.type='text';i.maxLength=100;i.value=p.label??labelOf(e)?.textContent??title(e);l.append(document.createTextNode('Подпись'),i);i.onchange=()=>{snapshot();change('label',i.value);persist();};fields.append(l);}

   if(kind==='power'){selectControl(fields,'Звук кнопки',p.sound||'relay',[['relay','Щелчок реле'],['soft','Мягкий щелчок'],['mechanical','Механический щелчок'],['pulse','Энергетический импульс'],['chime','Кристаллический сигнал'],['none','Без звука']],v=>{change('sound',v);bridge()?.sliderSound?.(v);});selectControl(fields,'Начальное состояние',p.powerOn?'on':'off',[['off','Выключено'],['on','Включено']],v=>change('powerOn',v==='on'));}if(guardStoryNative(e)){const b=document.createElement('button');b.textContent='Сюжетные диалоги охраны';b.onclick=openSceneDialogues;fields.append(b);}else if(nativeConversationControl(e)||kind==='chat'||kind==='eye'||kind==='hand')renderDialogue(fields,p,kind==='eye');if(kind==='switch'){selectControl(fields,'Звук слайдера',p.sound||'light',[['light','Переключатель света'],['cut','Разрез'],['metal','Металлическое скольжение'],['crystal','Кристаллический импульс'],['none','Без звука']],v=>{change('sound',v);bridge()?.sliderSound?.(v);});selectControl(fields,'Режим слайдера',p.swipeMode||'invert',[['once','Одно направление'],['invert','Инвертировать после срабатывания']],v=>change('swipeMode',v));selectControl(fields,'Начальное направление',p.swipeDirection||'up',[['up','Вверх'],['down','Вниз']],v=>change('swipeDirection',v));}
   if(kind==='hidden'){const info=document.createElement('p');info.textContent='Невидимая область до обнаружения. После нажатия — оригинальное обнаружение предмета, если привязано игровое действие.';fields.append(info);}
   if(kind==='arrow'){renderPassage(fields,e,p);selectControl(fields,'Форма стрелки',normalizeArrowShape(p.arrowShape)||'straight',[['straight','Классическая'],['depth','Прямо в глубину'],['depth-right','Вправо в глубину'],['depth-left','Влево в глубину'],['portal','Портал']],v=>{change('arrowShape',v);persist();renderFields();});}
   if(kind!=='arrow'){const actions=elements().filter(x=>x instanceof HTMLButtonElement&&x!==e&&!x.dataset.aeExtra&&!item(key(x))?.deleted&&nativeKind(x)===kind);selectControl(fields,'Игровое действие',p.action||'',[['',e.dataset.aeExtra?'Без события':'Исходное действие'],...actions.map(x=>[key(x),title(x)])],v=>{change('action',v);if(v)change('route','');});}
  }
  for(const [k,label,min,max,def,step] of specs)if(!['mirror','x','y'].includes(k)&&(!(e instanceof HTMLButtonElement)||!['width','height','brightness'].includes(k))){control(fields,label,p[k]??def,min,max,step,v=>change(k,v),['rotation','scale','opacity','brightness'].includes(k)?def:null);if(k==='glow'){const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=!!p.glowInvert;i.style.width='auto';l.append(i,document.createTextNode(' Инвертировать'));i.onchange=()=>{snapshot();change('glowInvert',i.checked);persist();};fields.append(l);}}
  const mirror=document.createElement('button');mirror.type='button';mirror.textContent=p.mirror?'Отразить: вкл.':'Отразить: выкл.';mirror.setAttribute('aria-pressed',String(!!p.mirror));mirror.onclick=()=>{snapshot();change('mirror',p.mirror?0:1);persist();renderFields();};fields.append(mirror);

 }
 q('[data-act=duplicate]').disabled=!(e instanceof HTMLButtonElement);
 q('[data-act=remove]').disabled=!e;q('[data-act=reset]').disabled=!e;
 q('[data-act=add]').disabled=false;q('[data-act=delete]').disabled=!e;renderTrash();
 buttons();
}
function select(k){selected=k;refresh(false);renderFields();}
function mode(on){
 if(!on){dialogueWindow.hidden=true;newButtonKey='';}active=on;root.classList.toggle('algar-editor-active',on);panel.hidden=!on;syncGrid();toggle.textContent='⚙ Редактор';toggle.style.visibility=on?'hidden':'';
 if(on){lastSignature='';refresh();if(!panel.style.left){try{const p=JSON.parse(localStorage.getItem('algar.editor.position'));if(Number.isFinite(p?.x)&&Number.isFinite(p?.y))positionPanel(p.x,p.y);}catch{}}if(panel.style.left)positionPanel(parseFloat(panel.style.left),parseFloat(panel.style.top));}else{selected='';drag=pinch=null;touches.clear();refresh(false);if(dirty)persist();schedule();}
}
const artLayer=document.createElement('div');artLayer.id='ae-art-layers';artLayer.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:2;overflow:hidden';document.getElementById('p-world').append(artLayer);let artSignature='';
function renderArtLayers(k,r){const layers=layersFor(r);const sig=JSON.stringify([k,activeGraphicsPack(),layers]);if(sig===artSignature)return;artSignature=sig;artLayer.replaceChildren();for(const l of layers){const im=document.createElement('img');im.src=l.src;im.style.cssText='position:absolute;object-fit:contain;transform:translate(-50%,-50%);left:'+l.x+'%;top:'+l.y+'%;width:'+l.size+'%;opacity:'+l.opacity/100;artLayer.append(im);}}
function imagePick(callback){const i=document.createElement('input');i.type='file';i.accept='image/png,image/jpeg,image/webp';i.onchange=()=>{const f=i.files[0];if(!f||!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>25000000){say('Выберите PNG, JPEG или WebP до 25 МБ');return;}const url=URL.createObjectURL(f),im=new Image();im.onload=()=>{const c=document.createElement('canvas');try{const scale=1;c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));c.getContext('2d').drawImage(im,0,0,c.width,c.height);const src=c.toDataURL('image/webp',.95);if(!validImage(src))throw Error('size');if(new Blob([JSON.stringify(data),src]).size>3500000){say('Недостаточно места в локальном хранилище. Экспортируйте проект и освободите место.');return;}callback(src,f.name);}catch{say('Не удалось сохранить изображение');}finally{c.width=0;c.height=0;im.onload=null;im.onerror=null;im.removeAttribute('src');URL.revokeObjectURL(url);}};im.onerror=()=>{URL.revokeObjectURL(url);say('Не удалось открыть изображение');};im.src=url;};i.click();}
function openArt(){const k=checkpointKey()||sceneKey(),pack=activeGraphicsPack();if(!k)return;const r=rec(true);dialogueWindow.hidden=false;dialogueWindow.replaceChildren();const head=document.createElement('header');head.textContent='Графика и слои · '+(window.algarBetaBackgrounds?.packName()||'');const close=document.createElement('button');close.textContent='Закрыть';close.onclick=()=>dialogueWindow.hidden=true;head.append(close);dialogueWindow.append(head);const body=document.createElement('div');body.className='ae-dialogue-body';dialogueWindow.append(body);const btn=(t,fn)=>{const b=document.createElement('button');b.textContent=t;b.onclick=fn;body.append(b);return b;};const commit=()=>{persist();if(k.startsWith('custom:')&&pack==='original')bridge()?.customScene?.(k,r);artSignature='';refresh();openArt();};btn('Загрузить / заменить фон',openBackground);if(pack==='original'&&k.startsWith('custom:'))btn('Выбрать фон игры',()=>{const assets=[...new Set([...(window.algarNavigatorStory||[]).map(x=>x.bg).filter(validImage),'assets/alternate/locations/rem201-grand-hall.webp','assets/alternate/locations/rem201-office.webp','assets/alternate/locations/rem201-guard-close-ru.webp'])];const sel=document.createElement('select');for(const src of assets)sel.add(new Option(src.split('/').pop(),src));sel.onchange=()=>{snapshot();r.background=sel.value;commit();};body.append(sel);});btn('+ Графический слой',()=>imagePick((src,name)=>{if((checkpointKey()||sceneKey())!==k||activeGraphicsPack()!==pack)return;if(layersFor(r,pack).length>=30)return;snapshot();layersFor(r,pack,true).push({src,name,x:50,y:50,size:30,opacity:100});commit();}));for(const [i,l] of layersFor(r,pack).entries()){const box=document.createElement('article');box.className='ae-dialog-card';const name=document.createElement('strong');name.textContent=l.name;box.append(name);const im=document.createElement('img');im.src=l.src;im.style.cssText='width:100%;height:65px;object-fit:contain';box.append(im);for(const [key,label,min,max] of [['x','X',0,100],['y','Y',0,100],['size','Размер',1,100],['opacity','Прозрачность',0,100]])control(box,label,l[key],min,max,1,v=>{if(activeGraphicsPack()!==pack)return;layersFor(r,pack,true)[i][key]=v;renderArtLayers(k,r);});for(const [label,delta] of [['Ниже',-1],['Выше',1]]){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{const j=i+delta;if(activeGraphicsPack()!==pack||j<0||j>=layersFor(r,pack).length)return;snapshot();const ls=layersFor(r,pack,true);[ls[i],ls[j]]=[ls[j],ls[i]];commit();};box.append(b);}const del=document.createElement('button');del.textContent='Убрать';del.onclick=()=>{if(confirm('Убрать слой?')){if(activeGraphicsPack()!==pack)return;snapshot();layersFor(r,pack,true).splice(i,1);commit();}};box.append(del);body.append(box);}}
function openBackground(){const store=window.algarBetaBackgrounds,key=store?.editKey();if(!key){say('Откройте игровую сцену');return;}dialogueWindow.hidden=false;dialogueWindow.replaceChildren();const head=document.createElement('header');head.textContent='Фон сцены · '+store.packName();const close=document.createElement('button');close.textContent='Закрыть';close.onclick=()=>dialogueWindow.hidden=true;head.append(close);dialogueWindow.append(head);const body=document.createElement('div');body.className='ae-dialogue-body';dialogueWindow.append(body);const info=document.createElement('p');info.textContent='PNG, JPEG, WebP · до 25 МБ · исходное разрешение. Для фона лучше 1920×1080 или 3840×2160.';body.append(info);const preview=document.createElement('img');preview.style.cssText='display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#151515';body.append(preview);const status=document.createElement('p');status.setAttribute('role','status');body.append(status);const update=()=>{const r=store.record(key);const url=store.editPreview(key,bg.getAttribute('src'));if(url)preview.src=url;else preview.removeAttribute('src');status.textContent=r?'Свой фон: '+r.name+' · '+r.width+' × '+r.height:(key.startsWith('native:alt:')?'Отдельная иллюстрация или обычный фон, если замены ещё нет':'Оригинальный фон игры');};update();store.ready.then(update);const btn=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;body.append(b);return b;};const error=e=>{status.textContent='Ошибка: '+(e?.message||'не удалось сохранить');};btn('Загрузить / заменить фон',()=>store.pick(async file=>{if(store.editKey()!==key){status.textContent='Сцена или режим графики изменились. Откройте редактор снова.';return;}try{status.textContent='Сохранение изображения…';const r=await store.set(key,file);update();if(r.width<1920||r.height<1080)status.textContent+=' · ниже Full HD';if(Math.abs(r.width/r.height-16/9)>.015)status.textContent+=' · края могут обрезаться до 16:9';}catch(e){error(e);}}));btn(key.startsWith('native:alt:')?'Убрать альтернативный фон':'Вернуть оригинальный фон',async()=>{if(store.editKey()!==key)return;if(!confirm('Сбросить фон только для выбранного режима?'))return;try{await store.reset(key);update();}catch(e){error(e);}});btn('Экспорт всех фонов',()=>store.backup().catch(error));btn('Импорт фонов',()=>store.importBackup(e=>{if(e)error(e);else update();}));}
const syncButton=document.createElement('button');syncButton.id='ae-sync-status';syncButton.type='button';syncButton.disabled=true;syncButton.textContent='Проверка синхронизации…';syncButton.style.cssText='position:absolute;top:1.2%;right:1.2%;z-index:19000;font:600 clamp(10px,1.1cqw,16px) system-ui;padding:6px 10px;border:1px solid transparent;border-radius:6px;color:white;background:transparent;opacity:.45;pointer-events:none';const stage=document.getElementById('stage');stage.append(syncButton);const cornerStyle=document.createElement('style');cornerStyle.textContent=`#stage>#ae-sync-status{position:absolute!important;top:1.2%!important;left:1.2%!important;right:auto!important;height:4.5%!important;max-width:45%;white-space:nowrap;z-index:30000!important;visibility:visible!important;font:600 clamp(10px,1.08cqw,14px) system-ui!important;padding:0 .65cqw!important}#stage #prologue :is(#algar-editor-toggle,#algar-inventory-button,#committee-map-button,#p-journal-button,#p-back){position:absolute!important;right:1.2%!important;left:auto!important;bottom:auto!important;transform:none!important;box-sizing:border-box!important;width:12cqw!important;min-width:0!important;height:4.5cqh!important;height:2.53125cqw!important;min-height:0!important;max-height:none!important;padding:0!important;margin:0!important;font:600 clamp(10px,1.08cqw,14px) system-ui!important;color:#f4d8a4!important;background:#211b16e8!important;border:1px solid #ad8c57!important;border-radius:6px!important;opacity:1!important;letter-spacing:normal!important;display:grid;place-items:center;transition:none!important;animation:none!important}#stage #prologue #algar-editor-toggle{top:6.5%!important;left:1.2%!important;right:auto!important}#stage #prologue #algar-inventory-button{top:17.1%!important}#stage #prologue #committee-map-button{top:6.5%!important}#stage #prologue #p-journal-button{top:11.8%!important}#stage #prologue #p-back{top:1.2%!important}#stage #prologue :is(#algar-editor-toggle,#algar-inventory-button,#committee-map-button,#p-journal-button,#p-back)[hidden]{display:none!important}#stage:has(>#prologue:not([hidden]):is([data-algar-opening-pending],[data-ae-entry-pending],.ae-dialogue-running))>#ae-sync-status,#stage:has(>#prologue:not([hidden]) #p-dialogue:not([hidden]))>#ae-sync-status,#stage #prologue:is([data-algar-opening-pending],[data-ae-entry-pending],.ae-dialogue-running) :is(#p-back,#committee-map-button,#p-journal-button,#algar-inventory-button,#algar-editor-toggle,#committee-location),#stage #prologue:has(#p-dialogue:not([hidden])) :is(#p-back,#committee-map-button,#p-journal-button,#algar-inventory-button,#algar-editor-toggle,#committee-location){visibility:hidden!important;pointer-events:none!important}`;document.head.append(cornerStyle);syncButton.onclick=()=>{window.algarBetaPublication?.open(stage);const box=stage.querySelector(':scope > #ae-publication');if(box){box.style.zIndex='31000';box.style.inset='7% 15% 5%';}};window.algarBetaBackgrounds?.syncGraphicsUI();window.addEventListener('algar:graphics-mode-change',()=>{if(dirty)persist();dialogueWindow.hidden=true;undo=[];redo=[];histories.clear();drag=pinch=null;touches.clear();artSignature='';lastSignature='';refresh();if(active)renderFields();window.algarSceneNavigator?.redraw();});q('#ae-background').onclick=openBackground;q('#ae-art').onclick=openArt;q('#ae-create-scene').onclick=()=>window.algarSceneCatalog.create(id=>{refresh();say('Создана '+(data[id].shortName||data[id].name));});q('#ae-scene-dialogues').onclick=()=>openSceneDialogues();const eventButton=document.createElement('button');eventButton.textContent='События сцены';q('#ae-scene-dialogues').after(eventButton);eventButton.onclick=()=>{const r=rec(true);const box=document.createElement('section');box.style.cssText='position:absolute;inset:12% 18%;z-index:21000;background:#211b16;color:#f4d8a4;border:1px solid #ad8c57;padding:16px;box-shadow:0 0 0 100vmax #0009;overflow:auto';root.append(box);const title=document.createElement('h2');title.textContent='События сцены';box.append(title);const close=document.createElement('button');close.textContent='×';close.onclick=()=>box.remove();box.append(close);const list=document.createElement('div');box.append(list);function drawEvents(){list.replaceChildren();for(const ev of r.sceneEvents||[]){const row=document.createElement('div');const label=document.createElement('span');label.textContent='Получение рабочего линкора · после диалога ';const input=document.createElement('input');input.value=ev.trigger;input.onchange=()=>{ev.trigger=input.value.trim();persist();};const enabled=document.createElement('input');enabled.type='checkbox';enabled.checked=ev.enabled;enabled.onchange=()=>{ev.enabled=enabled.checked;persist();};row.append(label,input,enabled);list.append(row);}}const add=document.createElement('button');add.textContent='+ Получение предмета';add.onclick=()=>{(r.sceneEvents??=[]).push({trigger:'native:katrin',action:'linkor',enabled:true});persist();drawEvents();};box.append(add);drawEvents();};q('#ae-all-scenes').onclick=()=>window.algarSceneCatalog?.open();const moveScene=document.createElement('button');moveScene.type='button';moveScene.textContent='Переместить сцену в группу';q('#ae-all-scenes').after(moveScene);moveScene.onclick=()=>window.algarSceneCatalog?.moveCurrent?.();q('#ae-delete-scene').onclick=()=>{const catalog=window.algarSceneCatalog;catalog?.capture();const id=catalog?.current();if(id&&catalog.archive(id)){mode(false);bridge()?.leaveScene?.();catalog.open(true);}};q('#ae-navigator').onclick=()=>window.algarSceneNavigator?.open();q('#ae-characters').onclick=()=>window.algarCharacterManager?.open(dialogueWindow,()=>bridge()?.characters?.()||[]);toggle.onclick=()=>mode(true);q('#ae-close').onclick=()=>mode(false);
function canEdit(ev){return active&&!(panel.contains(ev.target)||dialogueWindow.contains(ev.target)||ev.target.closest?.('#algar-scene-navigator'))&&!toggle.contains(ev.target);}
root.addEventListener('pointerdown',ev=>{
 if(!canEdit(ev))return;const e=ev.target.closest(selector);
 if(!e&&!drag&&!pinch){select('');return;}ev.preventDefault();ev.stopImmediatePropagation();
 if(touches.size>=2)return;
 touches.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});try{root.setPointerCapture(ev.pointerId);}catch{}
 if(touches.size===2&&selected){const [a,b]=Array.from(touches.values());pinch={distance:Math.hypot(b.x-a.x,b.y-a.y)||1,angle:Math.atan2(b.y-a.y,b.x-a.x),scale:item(selected)?.scale??100,rotation:item(selected)?.rotation??0,center:fixedButtonCenter(find(selected))};drag=null;return;}
 if(!e)return;select(key(e));snapshot();drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,bx:item(selected)?.x||0,by:item(selected)?.y||0,center:e instanceof HTMLButtonElement?buttonCenter(e):null};
},true);
root.addEventListener('pointermove',ev=>{
 if(!active||!touches.has(ev.pointerId))return;ev.preventDefault();ev.stopImmediatePropagation();touches.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
 if(pinch&&touches.size===2){const [a,b]=Array.from(touches.values()),p=item(selected,true);
  p.scale=clamp(Math.round(pinch.scale*Math.hypot(b.x-a.x,b.y-a.y)/pinch.distance),10,300);
  p.rotation=((Math.round(pinch.rotation+(Math.atan2(b.y-a.y,b.x-a.x)-pinch.angle)*180/Math.PI)+540)%360)-180;dirty=true;refresh(false);if(pinch.center)snapCurrentButton(pinch.center,true);
 }else if(drag?.id===ev.pointerId){const r=root.getBoundingClientRect(),p=item(selected,true);if(r.width&&r.height){let dx=ev.clientX-drag.x,dy=ev.clientY-drag.y;if(gridEnabled&&drag.center){const g=snapCenter(drag.center.x+dx,drag.center.y+dy,r);drag.target=g;dx=g.x-drag.center.x;dy=g.y-drag.center.y;}p.x=clamp(drag.bx+dx*100/r.width,-100,100);p.y=clamp(drag.by+dy*100/r.height,-100,100);dirty=true;refresh(false);if(drag.target)snapCurrentButton(drag.target);}}
},true);
for(const type of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(type,ev=>{if(!touches.has(ev.pointerId))return;const wasPinch=!!pinch,target=pinch?.center||drag?.target;touches.delete(ev.pointerId);drag=pinch=null;if(type==='pointerup'&&(wasPinch||target))snapCurrentButton(target,wasPinch&&!!target);if(dirty)persist();if(active)renderFields();},true);
const activeTransitionKey=()=>inTestScene()?'@transition:interaction-test':defaultTransitionKey;
function globalEffect(){return data[activeTransitionKey()]?.transition?.effect||{type:'auto'};}
function pinnedEffect(p){return cleanEffect(p?.transitionEffect);}
function effectFor(p){return pinnedEffect(p)||globalEffect();}
function isTransitionArrow(e,p){
 return e instanceof HTMLButtonElement&&(p?.kind==='arrow'||(!p?.kind||p.kind==='original')&&nativeKind(e)==='arrow');
}
// Convert a 2.17 scene-level pin into independent pins, without changing
// other scenes or the global default. Wait for the actual navigation controls.
function migrateSceneEffect(r,list){
 const legacy=cleanEffect(r?.transition?.effect);
 if(!legacy||root.hidden||state().busy)return;
 const arrows=list.filter(e=>isTransitionArrow(e,item(key(e)))&&!item(key(e))?.deleted);
 if(!arrows.length)return;
 for(const [k,p] of Object.entries(r.elements||{}))if(p.kind==='arrow'||p.transitionType||p.route||r.extra[k]?.route){if(!pinnedEffect(p))p.transitionEffect={...legacy};}
 for(const e of arrows){const p=item(key(e),true);if(!pinnedEffect(p))p.transitionEffect={...legacy};}
 delete r.transition.effect;persist();
}
function transitionSettings(e,p,route){
 const effect=effectFor(p),type=effect.type||'auto',portal=normalizeArrowShape(p?.arrowShape)==='portal';
 const resolved=type==='auto'?(portal?'ripple':route?'cinema':'original'):type;
 return {type:resolved,duration:effect.duration??(resolved==='ripple'?800:resolved==='mist'?850:['walk','zoom-in-dissolve','zoom-out-dissolve'].includes(resolved)?900:500),intensity:effect.intensity??65};
}
function setEffect(p,patch,arrowKey=''){
 if(arrowKey&&pinnedEffect(p)){
  item(arrowKey,true).transitionEffect=cleanEffect({...pinnedEffect(p),...patch});
 }else{
  const k=activeTransitionKey(),r=data[k]||(data[k]={elements:dictionary(),extra:dictionary(),light:{},transition:{}});
  r.transition.effect=cleanEffect({...globalEffect(),...patch});
 }
 dirty=true;persist();
}
let routeGroupSelection=null,routeGroupKey='';
function renderSceneTransition(e,p){
 const section=q('#ae-transition');section.replaceChildren();
 const arrow=isTransitionArrow(e,p),arrowKey=arrow?key(e):'';
 if(arrow)inspector.insertBefore(section,fields);else q('#ae-scenes-column').append(section);
 const heading=document.createElement('strong');heading.textContent=arrow?'Вид перехода':'Общий вид перехода';section.append(heading);
 let route='';
 if(arrow){
  const path=document.createElement('fieldset');path.className='ae-route-path';
  const legend=document.createElement('legend');legend.textContent='Путь перехода';path.append(legend);
  section.append(path);
  const rawRoutes=namedRoutes().filter(x=>!inTestScene()||isTestScene(x.id)),routes=[...new Map(rawRoutes.map(x=>{const id=window.algarSceneCatalog?.canonical(x.id)||x.id;return [id,{...x,id}]})).values()],groups=[...new Set(routes.map(x=>x.group||'Другие сцены'))];
  route=p.route||rec()?.extra[arrowKey]?.route||'';route=window.algarSceneCatalog?.canonical(route)||route;
  const groupOf=x=>x.group||'Другие сцены',groupIdentity=(checkpointKey()||sceneKey())+'|'+arrowKey;
  if(routeGroupKey!==groupIdentity){routeGroupKey=groupIdentity;routeGroupSelection=routes.find(x=>x.id===route)?groupOf(routes.find(x=>x.id===route)):groups[0];}
  const group=document.createElement('select');group.setAttribute('aria-label','Группа сцен');for(const v of groups)group.add(new Option(v,v));group.value=routeGroupSelection||groups[0]||'';
  const groupLabel=document.createElement('label');groupLabel.textContent='Группа сцен';groupLabel.htmlFor='ae-route-group';group.id='ae-route-group';path.append(groupLabel,group);
  group.onchange=()=>{routeGroupSelection=group.value;renderSceneTransition(e,item(arrowKey)||{});};
  const label=document.createElement('label');label.textContent='Переход в сцену';label.htmlFor='ae-route-target';path.append(label);
  const row=document.createElement('div');row.className='ae-route-row';
  const target=document.createElement('select');target.id='ae-route-target';target.setAttribute('aria-label','Переход в сцену');target.add(new Option(e.dataset.aeExtra?'Без нового перехода':'Исходный: '+title(e),''));for(const x of routes.filter(x=>groupOf(x)===group.value))target.add(new Option(x.label+(x.state==='planned'?' (не готова)':x.state==='locked'?' (закрыта сюжетом)':''),x.id));target.value=route;target.onchange=()=>{snapshot();change('route',target.value);if(target.value)change('action','');const extra=rec()?.extra?.[arrowKey];if(extra){if(target.value)extra.route=target.value;else delete extra.route;}persist();renderFields();};
  const clip=document.createElement('button');clip.type='button';clip.className='ae-clip';clip.title='Закрепить анимацию за этой кнопкой перехода';clip.setAttribute('aria-label',clip.title);clip.setAttribute('aria-pressed',String(!!pinnedEffect(p)));clip.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3h8v3l-1.6 1.6v4.1l3.6 3.5V17H6v-1.8l3.6-3.5V7.6L8 6V3Z" fill="currentColor" fill-opacity=".2"/><path d="M12 17v5"/></svg>';
  clip.onclick=()=>{snapshot();const record=item(arrowKey,true);record.transitionEffect=pinnedEffect(record)?null:cleanEffect(globalEffect());persist();renderFields();};
  row.append(target,clip);path.append(row);const test=document.createElement('button');test.type='button';test.textContent='Проверить переход';test.disabled=!route;test.onclick=()=>{if(!routeTravel(route))say('Сцена назначения недоступна');else {lastSignature='';refresh();renderFields();}};path.append(test);
  const hint=document.createElement('p');hint.className='ae-transition-note';hint.setAttribute('role','status');hint.textContent=pinnedEffect(p)?'Эта анимация перехода закреплена только за этой кнопкой перехода':'Используется общий эффект. Булавка закрепляет анимацию за выбранной кнопкой.';section.append(hint);
 }else{routeGroupKey='';routeGroupSelection=null;}
 const current=effectFor(arrow?p:null),settings=()=>transitionSettings(arrow?e:null,arrow?(item(arrowKey)||{}):null,route||null);
 selectControl(section,'Анимация',current.type,transitionTypes,v=>{setEffect(arrow?(item(arrowKey)||{}):null,{type:v},arrowKey);renderFields();});
 const t=settings();
 if(!['original','instant'].includes(t.type)||current.type==='auto'){
  control(section,'Длительность, мс',t.duration,200,1800,50,v=>setEffect(arrow?(item(arrowKey)||{}):null,{duration:v},arrowKey));
  control(section,'Интенсивность, %',t.intensity,0,100,1,v=>setEffect(arrow?(item(arrowKey)||{}):null,{intensity:v},arrowKey));
 }
 const test=document.createElement('button');test.type='button';test.textContent='Предпросмотр эффекта';test.disabled=['original','instant'].includes(t.type);test.onclick=()=>runTransition(settings(),()=>true,true);section.append(test);
}
let transitionRunning=false;
const transitionStage=document.getElementById('stage');
const sleepFrame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
const reduced=()=>transitionStage.classList.contains('still')||matchMedia('(prefers-reduced-motion: reduce)').matches;
// Capture only the scenery, excluding interaction buttons and editor UI.
// Preserve the current camera, including a settled initial guard approach.
function captureTransitionView(){
 const frame=transitionStage.getBoundingClientRect(),world=document.getElementById('p-world');
 if(!frame.width||!frame.height||!world)return null;
 const ratio=Math.min(window.devicePixelRatio||1,1920/frame.width);
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(frame.width*ratio));canvas.height=Math.max(1,Math.round(frame.height*ratio));
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 ctx.scale(canvas.width/frame.width,canvas.height/frame.height);
 function visible(el){for(let p=el;p&&p!==root.parentElement;p=p.parentElement){const s=getComputedStyle(p);if(p.hidden||s.display==='none'||s.visibility==='hidden'||Number(s.opacity)===0)return false;}return true;}
 function draw(el){
  if(!el||!visible(el))return false;
  const iw=el instanceof HTMLCanvasElement?el.width:el.naturalWidth,ih=el instanceof HTMLCanvasElement?el.height:el.naturalHeight;
  if(!iw||!ih)return false;
  const r=el.getBoundingClientRect();if(!r.width||!r.height)return false;
  const s=getComputedStyle(el);let w=r.width,h=r.height,x=r.left-frame.left,y=r.top-frame.top;
  if(s.objectFit==='contain'||s.objectFit==='cover'){const k=s.objectFit==='cover'?Math.max(w/iw,h/ih):Math.min(w/iw,h/ih),nw=iw*k,nh=ih*k;x+=(w-nw)/2;y+=(h-nh)/2;w=nw;h=nh;}
  ctx.save();ctx.globalAlpha=Number(s.opacity);ctx.drawImage(el,x,y,w,h);ctx.restore();return true;
 }
 const base=root.hasAttribute('data-ae-background-cover')?document.getElementById('ae-replacement-background'):bg;
 if(!draw(base))return null;
 for(const el of world.querySelectorAll('#algar-guard-scene-art canvas,#algar-guard-scene-art img,#ae-art-layers img'))draw(el);
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;transform-origin:center center';
 return canvas;
}
async function runTransition(t,action,preview=false){
 if(transitionRunning)return false;
 if(!preview&&(['original','instant'].includes(t.type)||reduced()))return action();
 if(['original','instant'].includes(t.type))return false;
 transitionRunning=true;
 const layer=document.createElement('div'),fx=document.createElement('div'),shade=document.createElement('div');
 layer.setAttribute('aria-hidden','true');layer.style.cssText='position:absolute;inset:0;overflow:hidden;z-index:19000;visibility:visible!important;pointer-events:auto!important;touch-action:none';
 const fill='position:absolute;inset:0;pointer-events:none;';
 shade.style.cssText=fill+'background:#090c12;opacity:0;';
 fx.style.cssText=fill+'opacity:0;';
 const intensity=Math.max(0,Math.min(1,t.intensity/100)),ms=Math.max(200,Math.min(1800,t.duration));
 const strength=intensity;
 let image=null,animations=[];
 const dissolve=['zoom-in-dissolve','zoom-out-dissolve'].includes(t.type);
 // Keep the live, settled guard view under the fade. A fresh copy of the
 // source would jump back to the wide opening shot before fading out.
 const fromGuard=state().mode==='guard'&&state().id.split(':')[0]==='2';
 if(t.type==='walk'&&!fromGuard){
  const src=window.algarBetaBackgrounds?.visibleSource()||bg.getAttribute('src');
  if(src){image=document.createElement('img');image.alt='';image.src=src;image.style.cssText=fill+'width:100%;height:100%;object-fit:cover;transform-origin:50% 50%;';layer.append(image);}
 }
 if(t.type==='ripple')fx.style.background='radial-gradient(ellipse at 50% 50%,transparent 0 23%,#50d9c733 32%,#8df6e8aa 39%,#d1fff5aa 41%,#3db5c877 44%,transparent 55%)';
 if(t.type==='mist')fx.style.background='radial-gradient(ellipse at 20% 60%,#a8c0c4aa,transparent 65%),radial-gradient(ellipse at 80% 35%,#7d92ac99,transparent 70%),linear-gradient(110deg,transparent,#9db7c077,transparent)';
 if(t.type==='cinema')shade.style.background='linear-gradient(145deg,#090c12,#19171a)';
 layer.append(shade,fx);transitionStage.append(layer);
 const keyGuard=ev=>{if(['Enter',' ','ArrowRight','ArrowLeft'].includes(ev.key)){ev.preventDefault();ev.stopImmediatePropagation();}};
 document.addEventListener('keydown',keyGuard,true);
 function animatePart(el,frames,duration){const a=el.animate(frames,{duration,easing:'ease-in-out',fill:'forwards'});animations.push(a);return a.finished.catch(()=>{});}
 let ok=false;
 try{
  if(dissolve){
   const outgoing=captureTransitionView();
   if(outgoing){
    layer.append(outgoing);await sleepFrame();
    if(root.hidden&&!preview)return false;
    ok=await action();
    if(!preview&&ok!==false){await sleepFrame();await window.algarBetaBackgrounds?.waitForScene?.();if(!root.hasAttribute('data-ae-background-cover')){try{await Promise.race([bg.decode(),new Promise(r=>setTimeout(r,800))]);}catch{}}}
    if(ok===false)return false;
    const incoming=captureTransitionView();
    if(!incoming){await animatePart(outgoing,[{opacity:1},{opacity:0}],ms);return ok;}
    layer.insertBefore(incoming,outgoing);
    const approach=t.type==='zoom-in-dissolve',z=.22*intensity;
    // Both frames occupy the viewport. Outward motion comes from the
    // incoming view settling from a close crop; no black margins appear.
    await Promise.all([animatePart(outgoing,[{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale('+(approach?1+z:1)+')'}],ms),animatePart(incoming,[{transform:'scale('+(approach?1:1+z)+')'},{transform:'scale(1)'}],ms)]);
    return ok;
   }
  }
  if(image){try{await Promise.race([image.decode(),new Promise(r=>setTimeout(r,350))]);}catch{}if(!image.naturalWidth){image.remove();image=null;}}
  const enter=ms*.48,exit=ms*.52;
  const enterFx=t.type==='ripple'?[{opacity:0,transform:'scale(.25)'},{opacity:strength,transform:'scale(1.05)'}]:t.type==='mist'?[{opacity:0,transform:'translateX(-12%) scale(1.18)'},{opacity:strength,transform:'translateX(0) scale(1.18)'}]:[{opacity:0},{opacity:0}];
  await Promise.all([animatePart(shade,(t.type==='cinema'?[{opacity:0},{opacity:.2+.6*intensity,offset:.55},{opacity:1}]:[{opacity:0},{opacity:1}]),enter),animatePart(fx,enterFx,enter),...(image?[animatePart(image,[{transform:'scale(1)'},{transform:'scale('+(1+.09*intensity)+')'}],enter)]:[])]);
  if(root.hidden&&!preview)return false;
  shade.style.opacity='1';
  animations[0].cancel();
  ok=await action();
  if(!preview&&ok!==false){await sleepFrame();await window.algarBetaBackgrounds?.waitForScene?.();if(!root.hasAttribute('data-ae-background-cover')){try{await Promise.race([bg.decode(),new Promise(r=>setTimeout(r,800))]);}catch{}}}
  if(image){image.remove();image=null;}
  const outFx=t.type==='ripple'?[{opacity:strength,transform:'scale(1.05)'},{opacity:0,transform:'scale(2.2)'}]:t.type==='mist'?[{opacity:strength,transform:'translateX(0) scale(1.18)'},{opacity:0,transform:'translateX(12%) scale(1.18)'}]:[{opacity:0},{opacity:0}];
  await Promise.all([animatePart(shade,[{opacity:1},{opacity:0}],exit),animatePart(fx,outFx,exit)]);
  return ok;
 }catch(err){console.warn('Scene transition',err);return false;}
 finally{for(const a of animations)a.cancel();layer.remove();document.removeEventListener('keydown',keyGuard,true);transitionRunning=false;schedule();}
}
// Determine availability before creating a transition overlay or capturing a frame.
function arrowAvailability(route,source){
 if(state().busy)return 'same';
 if(!route)return source?.isConnected?(bridge()?.nativeTransitionStatus?.(source)||'ready'):'missing';
 if(inTestScene()&&!isTestScene(route)||window.algarSceneCatalog?.archived(route))return 'missing';
 if(route.startsWith('custom:'))return !own(data,route)?'missing':checkpointKey()===route?'same':'ready';
 if(route.startsWith('runtime:'))return window.algarSceneCatalog?.current()===route?'same':'missing';
 if(route.startsWith('story:')){
  const entry=namedRoutes().find(x=>x.id===route);
  if(!entry||entry.state==='planned'||entry.state==='placeholder')return 'missing';
  if(checkpointKey()===route)return 'same';
  if(/^story:(hall-common|hall-exit|hall-admin-blocked|admin-deputy)$/.test(route))return 'refusal';
  return 'ready';
 }
 return bridge()?.transitionStatus?.(route)||'missing';
}
function playArrow(e,p,c,route){
 const source=c?.source?find(c.source):e;
 const availability=arrowAvailability(route,source);
 if(availability==='same')return false;
 if(availability==='missing'){unconfigured('Сцена пока недоступна');return false;}
 const action=()=>{if(route){if(!routeTravel(route)){unconfigured('Сцена пока недоступна');return false;}return true;}if(!source?.isConnected){unconfigured();return false;}replaySource=source;try{source.click();return true;}finally{replaySource=null;}};
 // A locked door, a placeholder, or a thought is an interaction, not a scene change.
 if(availability==='refusal')return action();
 return runTransition(transitionSettings(e,p,route),action);
}
let unconfiguredTimer;const unconfiguredToast=document.createElement('div');unconfiguredToast.setAttribute('role','status');unconfiguredToast.hidden=true;unconfiguredToast.textContent='Кнопка ещё не настроена';unconfiguredToast.style.cssText='position:absolute;left:50%;bottom:12%;transform:translateX(-50%);z-index:10004;background:#211b16ed;color:#f4d8a4;border:1px solid #ad8c57;border-radius:6px;padding:10px 16px;font:14px system-ui;pointer-events:none;white-space:nowrap';root.append(unconfiguredToast);function unconfigured(message='Кнопка ещё не настроена'){clearTimeout(unconfiguredTimer);unconfiguredToast.textContent=message;unconfiguredToast.hidden=false;unconfiguredTimer=setTimeout(()=>{unconfiguredToast.hidden=true;},2000);}
root.addEventListener('click',ev=>{
 if((panel.contains(ev.target)||dialogueWindow.contains(ev.target)||ev.target.closest?.('#algar-scene-navigator'))||toggle.contains(ev.target))return;
 if(active){ev.preventDefault();ev.stopImmediatePropagation();return;}
 if(bridge()?.dialoguePreviewActive?.()){if(!ev.target.closest('#p-dialogue,[data-ae-layout]')){ev.preventDefault();ev.stopImmediatePropagation();}return;}const e=ev.target.closest(selector);if(!e)return;const k=key(e),p=item(k),c=rec()?.extra[k];if(transitionRunning&&replaySource!==e){ev.preventDefault();ev.stopImmediatePropagation();return;}
 if((p?.removed||p?.deleted||e.hasAttribute('data-ae-deleted')||e.hasAttribute('data-ae-scene-blocked')||e.hasAttribute('data-ae-story-hidden')||!eventSatisfied(p?.appearAfter))&&replaySource!==e){ev.preventDefault();ev.stopImmediatePropagation();return;}
 const kind=p?.kind||nativeKind(e);const linked=linkedDialogue(p),dialogueLines=linked?linked.lines:p?.lines;const activationScope=eventScope();
 if(replaySource!==e&&p?.passage&&isTransitionArrow(e,p)&&blockPassage(p.passage)){
  ev.preventDefault();ev.stopImmediatePropagation();return;
 }
 if(inTestScene()&&c&&replaySource!==e){
  if(kind==='arrow'&&!p?.passage&&!p?.route&&!c.route&&linked?.lines?.some(x=>dialogueRowPlayable(x))){ev.preventDefault();ev.stopImmediatePropagation();launchChainEntry({id:p.dialogueRef,record:linked,thought:true},rec(),chainScope());return;}
  if((kind==='hand'||kind==='switch'&&e.dataset.aeSwipeActivated)&&!p?.action&&!c.source){ev.preventDefault();ev.stopImmediatePropagation();unconfigured(kind==='hand'?'Действие выполнено':'Слайдер сработал');if(kind==='hand')bridge()?.sliderSound?.('chime');markInteractionEvent('action',activationScope,k);e.dispatchEvent(new CustomEvent('algar:test-interaction',{bubbles:true,detail:{kind,key:k}}));return;}
 }if(!guardStoryNative(e)&&['chat','eye','hand'].includes(kind)&&(linked||p)?.dialogueAfter&&replaySource!==e){ev.preventDefault();ev.stopImmediatePropagation();return;}const source=c?.source?find(c.source):null;const configuredAction=p?.action?find(p.action):null;if(replaySource!==e&&c&&kind!=='power'&&kind!=='hidden'&&!(['chat','eye','hand'].includes(kind)&&dialogueLines?.some(x=>dialogueRowPlayable(x)))&&!(kind==='arrow'&&(p?.route||c.route))&&!configuredAction&&!source){ev.preventDefault();ev.stopImmediatePropagation();unconfigured();return;}if(kind==='power'&&replaySource!==e){ev.preventDefault();ev.stopImmediatePropagation();p.powerOn=!p.powerOn;markInteractionEvent('action',activationScope,k);e.setAttribute('aria-pressed',String(p.powerOn));bridge()?.sliderSound?.(p.sound||'relay');e.dispatchEvent(new CustomEvent('algar:power',{bubbles:true,detail:{key:k,on:p.powerOn}}));persist();return;}if(!guardStoryNative(e)&&['chat','eye','hand'].includes(kind)&&dialogueLines?.some(x=>dialogueRowPlayable(x))&&replaySource!==e){ev.preventDefault();ev.stopImmediatePropagation();const id=linked?p.dialogueRef:k,scope=chainScope();launchChainEntry({id,record:linked||p,thought:kind==='eye'},rec(),scope);return;}if(!active&&kind==='switch'&&e.id!=='p-switch'&&replaySource!==e&&!e.dataset.aeSwipeActivated){ev.preventDefault();ev.stopImmediatePropagation();return;}if(kind==='hidden'&&(c||nativeKind(e)!=='hidden')&&!p.action){ev.preventDefault();ev.stopImmediatePropagation();if(!e.classList.contains('ae-discovered')){e.classList.add('ae-discovered','p-look','look-discovered');e.dataset.aeStableKey=k;e.dataset.look='note';e.classList.remove('p-hidden-detail');e.innerHTML='<span class="note-outer-ring" aria-hidden="true"></span>';bridge()?.discovery?.();markInteractionEvent('action',activationScope,k);}return;}if(replaySource!==e&&kind&&kind!=='original'&&kind!==nativeKind(e)&&!(kind==='arrow'?(p.route||c?.route):p.action)){ev.preventDefault();ev.stopImmediatePropagation();unconfigured();return;}const route=(!kind||kind==='original'?nativeKind(e)==='arrow':kind==='arrow')?(p?.route||c?.route):null;if(!route&&p?.action&&replaySource!==e&&kind!=='arrow'){const source=find(p.action);ev.preventDefault();ev.stopImmediatePropagation();if(source&&source!==e&&nativeKind(source)===kind){replaySource=source;try{if(source.id==='p-switch')window.algarBetaNativeSliderActivate?.();else source.click();markInteractionEvent('action',activationScope,k);}finally{replaySource=null;}}else unconfigured();return;}
 if(replaySource!==e&&(kind==='arrow'||kind==='original'&&nativeKind(e)==='arrow')&&(route||c||!['original','instant'].includes(transitionSettings(e,p,route).type))){ev.preventDefault();ev.stopImmediatePropagation();void playArrow(e,p,c,route);return;}
 if(route||c){ev.preventDefault();ev.stopImmediatePropagation();if(route){if(!routeTravel(route))unconfigured();}else{const source=find(c.source);if(source&&source!==e){replaySource=source;try{source.click();}finally{replaySource=null;}}}return;}
 
},true);
root.addEventListener('click',ev=>{
 if(active||root.hidden||bridge()?.dialoguePreviewActive?.())return;
 const e=ev.target.closest?.(selector);if(!(e instanceof HTMLButtonElement)||e.dataset.aeExtra||e.hasAttribute('data-ae-story-hidden')||e.hasAttribute('data-ae-event-hidden')||e.hasAttribute('data-ae-deleted'))return;
 const kind=nativeKind(e);if(['hand','hidden'].includes(kind))markInteractionEvent('action',eventScope(),key(e));
});
root.addEventListener('keydown',ev=>{if(active&&!(panel.contains(ev.target)||dialogueWindow.contains(ev.target)||ev.target.closest?.('#algar-scene-navigator'))&&!toggle.contains(ev.target)&&['Enter',' ','ArrowLeft','ArrowRight','Escape'].includes(ev.key)){ev.preventDefault();ev.stopImmediatePropagation();if(ev.key==='Escape')mode(false);}},true);
// The indicator is transient UI state, never a saved scene property.
const newButtonStyle=document.createElement('style');
newButtonStyle.textContent='#prologue.algar-editor-active button[data-ae-new-button]{outline:2px solid #9dffb9!important;outline-offset:3px!important;box-shadow:0 0 9px 3px #63e99baf,0 0 18px 5px #35cb7b66!important;border-radius:12px!important}';
document.head.append(newButtonStyle);
function clearNewButton(){
 if(!newButtonKey)return;
 newButtonKey='';for(const el of root.querySelectorAll('[data-ae-new-button]'))el.removeAttribute('data-ae-new-button');
}
document.addEventListener('pointerdown',clearNewButton,true);
// Find the nearest available translated rectangle. Candidate positions are
// the preferred position and the edges of obstacles, so narrow gaps are not missed.
function freeButtonOffset(e){
 const bounds=root.getBoundingClientRect(),box=e.getBoundingClientRect(),gap=8;
 if(!bounds.width||!bounds.height||!box.width||!box.height)return null;
 const rects=[];
 const push=el=>{if(!el||el===e||!visible(el))return;const b=el.getBoundingClientRect();if(b.width&&b.height)rects.push(b);};
 for(const other of elements()){
  if(other===e||!(other instanceof HTMLButtonElement)||item(key(other))?.deleted)continue;
  push(other);push(detached.get(other)?.node);
 }
 push(panel);
 for(const id of ['p-back','p-journal-button','committee-map-button','version-stack','ae-sync-status','algar-editor-toggle','algar-inventory-button'])push(document.getElementById(id));
 const ownLabel=detached.get(e)?.node,lr=ownLabel&&!ownLabel.hidden?ownLabel.getBoundingClientRect():null;
 const b={left:Math.min(box.left,lr?.left??box.left),top:Math.min(box.top,lr?.top??box.top),right:Math.max(box.right,lr?.right??box.right),bottom:Math.max(box.bottom,lr?.bottom??box.bottom)};
 const minX=bounds.left+gap-b.left,maxX=bounds.right-gap-b.right,minY=bounds.top+gap-b.top,maxY=bounds.bottom-gap-b.bottom;
 if(minX>maxX||minY>maxY)return null;
 const xs=new Set(),ys=new Set();
 if(gridEnabled){
  const c=buttonCenter(e);
  for(const u of centeredGridPositions(3840,gridStep.x)){const x=bounds.left+u*bounds.width/3840-c.x;if(x>=minX&&x<=maxX)xs.add(x);}
  for(const v of centeredGridPositions(2160,gridStep.y)){const y=bounds.top+v*bounds.height/2160-c.y;if(y>=minY&&y<=maxY)ys.add(y);}
 }else{
  xs.add(clamp(0,minX,maxX));xs.add(minX);xs.add(maxX);ys.add(clamp(0,minY,maxY));ys.add(minY);ys.add(maxY);
  for(const r of rects){xs.add(clamp(r.left-gap-b.right,minX,maxX));xs.add(clamp(r.right+gap-b.left,minX,maxX));ys.add(clamp(r.top-gap-b.bottom,minY,maxY));ys.add(clamp(r.bottom+gap-b.top,minY,maxY));}
 }
 let best=null,score=Infinity;
 for(const x of xs)for(const y of ys){
  const d=x*x+y*y;if(d>=score)continue;
  if(rects.some(r=>b.left+x<r.right+gap-0.01&&b.right+x>r.left-gap+0.01&&b.top+y<r.bottom+gap-0.01&&b.bottom+y>r.top-gap+0.01))continue;
  best={x:x*100/bounds.width,y:y*100/bounds.height};score=d;
 }
 return best;
}
function add(duplicate,kind='arrow',dialogueRef=''){
 const e=find(selected),r=rec(true),routes=bridge()?.routes()||[];
 if(duplicate&&!(e instanceof HTMLButtonElement))return;
 
 const before=JSON.stringify(rec()||null),priorSelected=selected;let k;do{k='extra-'+Date.now().toString(36)+'-'+(++seq).toString(36);}while(own(r.extra,k));
 const source=duplicate?(r.extra[selected]?.source||selected):'';
 r.extra[k]={source};if(duplicate&&r.extra[selected]?.route)r.extra[k].route=r.extra[selected].route;
 r.elements[k]=duplicate?{kind:nativeKind(e),...item(selected),removed:false,deleted:false,x:(item(selected)?.x||0)+4,y:(item(selected)?.y||0)+4}:{x:0,y:0,kind,caption:false,...(kind==='chat'&&namedDialogue(dialogueRef,r)?{dialogueRef}:{})};
 // Measure the actual rendered button before committing it to the scene.
 selected=k;lastSignature='';refresh(false);
 renderFields();const bounds=root.getBoundingClientRect();positionPanel(panel.getBoundingClientRect().left-bounds.left,panel.getBoundingClientRect().top-bounds.top);
 const created=find(k);const previousCollapse=collapseSections.map(s=>s.classList.contains('ae-collapsed'));let offset=created&&freeButtonOffset(created);
 if(!offset){for(const section of collapseSections){collapseBlock(section,true);positionPanel(panel.getBoundingClientRect().left-bounds.left,panel.getBoundingClientRect().top-bounds.top);offset=created&&freeButtonOffset(created);if(offset)break;}}
 if(!offset){
  collapseSections.forEach((s,i)=>collapseBlock(s,previousCollapse[i]));
  delete r.extra[k];delete r.elements[k];extras.get(k)?.remove();extras.delete(k);
  selected=priorSelected;lastSignature='';refresh();renderFields();
  say(gridEnabled?'Нет свободного перекрестия сетки. Уменьшите шаг, переместите окно или выключите сетку.':'Нет свободного места для новой кнопки. Освободите участок сцены или переместите окно редактора.');return;
 }
 undo.push(before);trimHistory(undo);redo=[];
 r.elements[k].x=(r.elements[k].x||0)+offset.x;
 r.elements[k].y=(r.elements[k].y||0)+offset.y;
 newButtonKey=k;lastSignature='';refresh();select(k);if(gridEnabled)snapCurrentButton();persist();return k;
}
panel.onclick=ev=>{
 const a=ev.target.closest('button')?.dataset.act;if(!a)return;
 if(a==='undo'&&undo.length){redo.push(JSON.stringify(rec()||null));trimHistory(redo);restoreScene(undo.pop());lastSignature='';refresh();persist();renderFields();}
 if(a==='redo'&&redo.length){undo.push(JSON.stringify(rec()||null));trimHistory(undo);restoreScene(redo.pop());lastSignature='';refresh();persist();renderFields();}
 if(a==='remove'&&selected){snapshot();const p=item(selected,true);p.removed=!p.removed;lastSignature='';refresh();persist();}
 if(a==='delete'&&selected){snapshot();const e=find(selected),p=item(selected,true);p.trashName=e?title(e):selected;p.deleted=true;selected='';lastSignature='';refresh();persist();renderFields();}
 if(a==='reset'&&selected){snapshot();const r=rec(true),k=selected,id=activeGraphicsPack();if(id!=='original'){const p=packScene(r,id);if(p)delete p.elements[k];}else{if(r.extra[k]){delete r.extra[k];selected='';}delete r.elements[k];}lastSignature='';refresh();persist();renderFields();}
 if(a==='add'){const box=q('#ae-add-types');box.hidden=!box.hidden;box.replaceChildren();for(const [kind,label] of types){const b=document.createElement('button');const preview=document.createElement('span');preview.className='ae-thumbnail';preview.dataset.remasterKind=kind;const template=bridge()?.visual(kind);const paths={arrow:'M12 2 21 12 16 10 16 20 12 23 8 20 8 10 3 12Z',hidden:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18',switch:'M5 10l7-7 7 7M5 16l7-7 7 7M5 22l7-7 7 7',power:'M12 2v10M6.3 5.5a9 9 0 1 0 11.4 0'};const glyph=paths[kind];if(glyph){preview.innerHTML='<svg viewBox="0 0 24 24" fill="'+(kind==='arrow'?'#edcf92':'none')+'" stroke="#edcf92" stroke-width="1.5"><path d="'+glyph+'"/></svg>';}else if(template){preview.innerHTML=template.html;const svg=preview.querySelector('svg');if(svg){preview.replaceChildren(svg);svg.setAttribute('stroke','#edcf92');svg.setAttribute('fill','none');}}preview.dataset.swipeDirection='up';const name=document.createElement('span');name.textContent=label;b.className='ae-type-tile';b.append(preview,name);b.onclick=()=>{box.hidden=true;add(false,kind);};box.append(b);}}if(a==='duplicate')add(true);if(a==='preview')mode(false);
 if(a==='import'){const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=async()=>{try{const f=i.files[0];if(!f||f.size>15000000)throw Error('size');const v=JSON.parse(await f.text());if(v.format!==FORMAT||!v.changes||typeof v.changes!=='object'||Array.isArray(v.changes))throw Error('format');snapshot();data=sanitize(v.changes);lastSignature='';refresh();persist();renderFields();}catch{say('Не удалось прочитать файл редактора');}};i.click();}
 if(a==='export'){const blob=new Blob([JSON.stringify({format:FORMAT,version:'1.33',changes:data},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='algar-beta-scene-edits.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);}
};
const sliderDirections=new Map();
window.algarBetaSliderDirection=e=>{const p=item(key(e));if(!p?.swipeMode&&!p?.swipeDirection)return null;return sliderDirections.get(key(e))||p.swipeDirection||'up';};
window.algarBetaSliderSoundChoice=e=>item(key(e))?.sound||'light';
window.algarBetaSliderActivated=e=>{if(active||e.hasAttribute('data-ae-event-hidden')||e.hasAttribute('data-ae-story-hidden')||!eventSatisfied(item(key(e))?.appearAfter))return;markInteractionEvent('action',eventScope(),key(e));const p=item(key(e));if(e.id!=='p-switch')bridge()?.sliderSound?.(p?.sound||'light');if(p?.swipeMode==='invert'){const dir=window.algarBetaSliderDirection(e);sliderDirections.set(key(e),dir==='up'?'down':'up');}};
let customSwipe=null;
root.addEventListener('pointerdown',ev=>{if(active)return;const e=ev.target.closest('button');if(!e||e.id==='p-switch'||item(key(e))?.kind!=='switch')return;customSwipe={e,id:ev.pointerId,x:ev.clientX,y:ev.clientY};try{e.setPointerCapture(ev.pointerId);}catch{}ev.preventDefault();},true);
root.addEventListener('pointerup',ev=>{const p=customSwipe;if(!p||p.id!==ev.pointerId)return;customSwipe=null;const dx=ev.clientX-p.x,dy=ev.clientY-p.y,dir=window.algarBetaSliderDirection(p.e)||'up';if(Math.abs(dy)>=Math.min(34,Math.max(14,p.e.getBoundingClientRect().height*.3))&&Math.abs(dy)>=Math.abs(dx)*1.18&&(dir==='up'?dy<0:dy>0)){p.e.dataset.aeSwipeActivated='1';try{p.e.click();window.algarBetaSliderActivated(p.e);p.e.dataset.swipeDirection=window.algarBetaSliderDirection(p.e)||'up';}finally{delete p.e.dataset.aeSwipeActivated;}}ev.preventDefault();},true);
root.addEventListener('pointercancel',()=>{customSwipe=null;},true);
window.addEventListener('algar:dialogue-end',()=>{lastSignature='';refresh();schedule();});
window.addEventListener('algar:scene-catalog-change',()=>{nameScene=null;routeGroupKey='';bridge()?.refreshName?.();for(const el of root.querySelectorAll('[data-ae-scene-blocked]'))el.removeAttribute('data-ae-scene-blocked');lastSignature='';refresh();});
function schedule(){if(frame||document.hidden)return;frame=requestAnimationFrame(()=>{frame=0;const s=state();const hide=!!s.busy||root.hidden||!document.getElementById('committee-map')?.hidden&&!!document.getElementById('committee-map');if(toggle.hidden!==hide)toggle.hidden=hide;if(root.hidden||s.busy){if(active)mode(false);}refresh();tickEntryDialogues();});}
new MutationObserver(records=>{syncEntryGate();if(records.some(r=>!(r.type==='childList'&&[...r.addedNodes,...r.removedNodes].length>0&&[...r.addedNodes,...r.removedNodes].every(n=>n instanceof Element&&n.hasAttribute('data-ae-anchor-probe')))&&!(r.type==='attributes'&&r.oldValue===r.target.getAttribute(r.attributeName))&&!panel.contains(r.target)&&!dialogueWindow.contains(r.target)&&r.target!==toggle&&r.target!==light&&!(r.target instanceof Element&&r.target.closest('.ae-icon-override'))))schedule();}).observe(root,{childList:true,subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['src','hidden','data-side','data-area']});
window.algarBetaEditorWalkSpeed=()=>1;
// Apply saved transforms before the first painted frame of the initial guard scene.
window.algarBetaPrepareSceneControls=()=>{if(frame){cancelAnimationFrame(frame);frame=0;}refresh();schedule();};
document.addEventListener('algar-story-ready',schedule);window.addEventListener('resize',schedule);document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
schedule();
})();