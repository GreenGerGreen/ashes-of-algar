/* BETA-04: local visual editor. No writes to game saves or repository. */
(()=>{
'use strict';
const root=document.getElementById('prologue'),nav=document.getElementById('p-nav'),bg=document.getElementById('p-bg');
if(!root||!nav||!bg)return;
const STORAGE='algar.beta.sceneEditor.v2',FORMAT='algar-beta-scene-editor-v2';
const bridge=()=>window.algarBetaEditorBridge;
const state=()=>bridge()?.scene()||{id:bg.getAttribute('src')||'unknown',mode:'unknown',busy:false,dialogue:''};
const sceneKey=()=>{const s=state();return s.id+'|'+s.mode;};
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k), clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const dictionary=()=>Object.create(null);
const types=[["arrow","Переход сцен"],["hidden","Обнаружение скрытого"],["switch","Слайдер"],["chat","Диалог"],["hand","Действие"],["power","Кнопка"],["eye","Осмотр"]];
const specs=[['x','Смещение X, %',-100,100,0,.1],['y','Смещение Y, %',-100,100,0,.1],['scale','Размер, %',10,300,100,1],['rotation','Поворот, °',-180,180,0,1],['opacity','Прозрачность, %',0,100,100,1],['brightness','Яркость, %',0,200,100,1],['mirror','Отражение',0,1,0,1],['width','Ширина, % (0 — исходная)',0,100,0,.5],['height','Высота, % (0 — исходная)',0,100,0,.5],['glow','Свечение, %',0,100,0,1]];
function sanitize(raw){
 const out=dictionary();if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;
 for(const [scene,v] of Object.entries(raw).slice(0,1000)){
  if(!v||typeof v!=='object'||Array.isArray(v))continue;
  const rec={elements:dictionary(),extra:dictionary(),light:{},transition:{}};if(typeof v.name==='string')rec.name=v.name.slice(0,100);
  for(const [k,p] of Object.entries(v.elements||{}).slice(0,200)){
   if(!p||typeof p!=='object')continue;const q={};
   for(const [n,,min,max] of specs)if(typeof p[n]==='number'&&Number.isFinite(p[n]))q[n]=clamp(p[n],min,max);
   if(p.glowInvert===true)q.glowInvert=true;if(p.removed===true)q.removed=true;if(p.deleted===true)q.deleted=true;if(typeof p.trashName==='string')q.trashName=p.trashName.slice(0,200);
   if(['straight','twist-right','twist-left','portal'].includes(p.arrowShape))q.arrowShape=p.arrowShape;if(typeof p.route==='string'&&p.route.length<100)q.route=p.route;
   if(['original','arrow','eye','hand','chat','diamond'].includes(p.icon))q.icon=p.icon;
   if(types.some(([k])=>k===p.kind))q.kind=p.kind;if(['once','invert'].includes(p.swipeMode))q.swipeMode=p.swipeMode;if(['up','down'].includes(p.swipeDirection))q.swipeDirection=p.swipeDirection;if(['light','cut','metal','crystal','none','relay','soft','mechanical','pulse','chime'].includes(p.sound))q.sound=p.sound;if(Array.isArray(p.lines))q.lines=p.lines.slice(0,200).filter(x=>x&&typeof x.text==='string').map(x=>({speaker:String(x.speaker||'irel').slice(0,80),text:x.text.slice(0,4000),pose:String(x.pose||'').slice(0,200),side:x.side==='left'?'left':'right',thought:!!x.thought,actorX:Number.isFinite(x.actorX)?clamp(x.actorX,0,100):null,actorY:Number.isFinite(x.actorY)?clamp(x.actorY,0,100):null,actorSize:Number.isFinite(x.actorSize)?clamp(x.actorSize,10,100):80,windowX:Number.isFinite(x.windowX)?clamp(x.windowX,-50,50):0,windowY:Number.isFinite(x.windowY)?clamp(x.windowY,-50,50):0}));if(p.permanent===true){q.permanent=true;q.deleted=true;}if(typeof p.powerOn==='boolean')q.powerOn=p.powerOn;if(typeof p.caption==='boolean')q.caption=p.caption;if(typeof p.action==='string')q.action=p.action.slice(0,200);
   if(typeof p.label==='string')q.label=p.label.slice(0,100);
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
  }
  out[scene]=rec;
 }
 return out;
}
let data=dictionary();try{data=sanitize(JSON.parse(localStorage.getItem(STORAGE)||'{}'));}catch{}
let replaySource=null;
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
style.textContent+='.ae-power[aria-pressed=true] .look-diamond{background:#75613a!important;box-shadow:0 0 12px #f4d8a4!important}.ae-power[aria-pressed=false] .look-diamond svg{opacity:.65}';
style.textContent+='#ae-dialogue-window{position:absolute;inset:5% 8%;z-index:10005;background:#211b16fa;color:#f4d8a4;border:1px solid #ad8c57;border-radius:8px;display:flex;flex-direction:column;padding:8px;font:12px system-ui}#ae-dialogue-window[hidden]{display:none!important}#ae-dialogue-window header{display:flex;justify-content:space-between;align-items:center;font-weight:bold}#ae-dialogue-window .ae-dialogue-body{overflow:auto;min-height:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;align-content:start;touch-action:pan-y}#ae-dialogue-window .ae-dialog-card{border:2px solid;border-radius:5px;padding:5px;min-width:0}#ae-dialogue-window .ae-dialog-handle{padding:7px;color:#fff;touch-action:none;cursor:grab}#ae-dialogue-window .ae-drop{outline:2px dashed #fff}#ae-dialogue-window label{display:block}#ae-dialogue-window select,#ae-dialogue-window textarea{width:100%;box-sizing:border-box;background:#fff;color:#000}#ae-dialogue-window button{background:#473725;color:#ffe7b8;border:1px solid #9a7950;border-radius:4px;padding:4px}#ae-dialogue-window .ae-pose-grid{display:flex;flex-wrap:wrap;gap:3px}#ae-dialogue-window .ae-pose-grid button{width:42px;height:60px;font-size:9px;padding:2px}#ae-dialogue-window .ae-pose-grid img{width:100%;height:100%;object-fit:contain}#ae-dialogue-window .ae-pose-selected{outline:2px solid #ffe4a0}';
style.textContent+='#prologue.ae-dialogue-running #p-nav,#prologue.ae-dialogue-running .ae-extra,#prologue.ae-dialogue-running #p-switch,#prologue.ae-dialogue-running #p-chair,#prologue.ae-dialogue-running #p-door-next,#prologue.ae-dialogue-running #p-back,#prologue.ae-dialogue-running #committee-map-button,#prologue.ae-dialogue-running #algar-editor-toggle,#prologue.ae-dialogue-running .ae-detached-label{visibility:hidden!important;pointer-events:none!important}#prologue.ae-dialogue-running #ae-dialogue-actor:not([hidden]){display:block!important;visibility:visible!important;opacity:1!important}';
style.textContent+='#prologue.ae-dialogue-running > :not(#p-world):not(#p-dialogue):not(#ae-dialogue-actor):not(#p-blink):not([data-ae-layout]){display:none!important;visibility:hidden!important;pointer-events:none!important}';
style.textContent+='#prologue.ae-dialogue-running :is(button,input,select,textarea,.ae-detached-label):not(#p-dialogue *):not([data-ae-layout] *),#prologue.ae-dialogue-running #algar-editor-panel,#prologue.ae-dialogue-running #ae-dialogue-window{display:none!important;visibility:hidden!important;pointer-events:none!important}';
style.textContent+='#ae-scene-name-row{display:flex;gap:4px;align-items:center;margin-bottom:6px}#ae-scene-name{flex:1;min-width:0;width:100%;padding:5px}#ae-scene-name::placeholder{color:#888}#ae-scene-name:focus::placeholder{color:transparent}#ae-scene-confirm{flex:none;min-width:28px}#ae-add-types .ae-thumbnail{display:grid!important;visibility:visible!important;opacity:1!important;place-items:center;overflow:visible!important}#ae-add-types .ae-thumbnail svg{display:block!important;width:26px!important;height:26px!important;visibility:visible!important;opacity:1!important}#ae-add-types .ae-thumbnail .way-mark,#ae-add-types .ae-thumbnail .look-mark,#ae-add-types .ae-thumbnail .switch-swipe-shell{display:grid!important;position:relative!important;inset:auto!important;transform:none!important;visibility:visible!important;opacity:1!important}';
style.textContent+='.way-mark.ae-portal-active>svg:not(.ae-portal){display:none!important}.way-mark .ae-portal{display:block!important;width:100%;height:100%}.ae-portal-arrow{animation:ae-portal-enter 2s ease-in-out infinite alternate}@keyframes ae-portal-enter{0%,15%{transform:translateY(-5px)}85%,100%{transform:translateY(65px)}}';
style.textContent+='#ae-handle{position:relative;padding-right:30px}#ae-close{position:absolute;right:3px;top:0;font-size:20px;line-height:1}';
style.textContent+='#prologue .p-way .way-mark,#prologue #p-door-next .way-mark{width:6.51cqw!important;height:7.161cqw!important}';
style.textContent+='#algar-editor-panel .ae-section{display:flex;flex-direction:column;gap:4px;border:1px solid #806342;border-radius:5px;padding:6px;margin:5px 0;background:#2d241b}#algar-editor-panel .ae-section>strong{color:#f4d8a4;border-bottom:1px solid #806342;padding-bottom:4px}';
document.head.append(style);
const toggle=document.createElement('button');toggle.type='button';toggle.id='algar-editor-toggle';toggle.textContent='⚙ Редактор';root.append(toggle);
const panel=document.createElement('section');panel.id='algar-editor-panel';panel.hidden=true;panel.innerHTML='<strong id="ae-handle">⠿ Редактор сцены<button id="ae-close" type="button" aria-label="Закрыть редактор">×</button></strong><div id="ae-scroll"><section class="ae-section"><strong>Сцены</strong><label for="ae-scene-name">Название сцены</label><div id="ae-scene-name-row"><input id="ae-scene-name" type="text" maxlength="100" placeholder="Введите название сцены"><button id="ae-scene-confirm" type="button" aria-label="Подтвердить название сцены">✓</button></div><button id="ae-navigator">Навигатор сцен</button></section><section class="ae-section"><strong>Кнопки</strong><button data-act="add">Добавить тип взаимодействия</button><div id="ae-add-types" hidden></div><div id="ae-fields"></div><div id="ae-actions"><button data-act="duplicate">Дублировать</button><button data-act="remove">Скрыть / вернуть</button><button data-act="delete">В корзину</button><button data-act="reset">Сброс элемента</button></div><details id="ae-trash"><summary>Корзина удалённых элементов</summary><div id="ae-trash-list"></div></details></section><p id="ae-status" role="status"></p></div>';
root.append(panel);
const handle=panel.querySelector('#ae-handle');let panelDrag=null;
function positionPanel(x,y){const r=root.getBoundingClientRect(),p=panel.getBoundingClientRect();panel.style.right='auto';panel.style.left=clamp(x,0,Math.max(0,r.width-p.width))+'px';panel.style.top=clamp(y,0,Math.max(0,r.height-p.height))+'px';}
handle.addEventListener('pointerdown',e=>{if(e.button>0)return;const p=panel.getBoundingClientRect(),r=root.getBoundingClientRect();panelDrag={id:e.pointerId,x:e.clientX,y:e.clientY,left:p.left-r.left,top:p.top-r.top};handle.setPointerCapture(e.pointerId);e.preventDefault();});
handle.addEventListener('pointermove',e=>{if(panelDrag?.id===e.pointerId)positionPanel(panelDrag.left+e.clientX-panelDrag.x,panelDrag.top+e.clientY-panelDrag.y);});
for(const event of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(event,()=>{panelDrag=null;});
window.addEventListener('resize',()=>{if(!panel.hidden&&panel.style.left)positionPanel(parseFloat(panel.style.left),parseFloat(panel.style.top));});
const light=document.createElement('div');light.id='algar-editor-light';light.setAttribute('aria-hidden','true');document.getElementById('p-world').append(light);
const q=s=>panel.querySelector(s),fields=q('#ae-fields'),status=q('#ae-status');
const say=s=>status.textContent=s;
function rec(create=false){const k=sceneKey();if(!own(data,k)&&create)data[k]={elements:dictionary(),extra:dictionary(),light:{},transition:{}};return data[k];}
function item(k,create=false){const r=rec(create);if(!r)return undefined;if(!own(r.elements,k)&&create)r.elements[k]={};return r.elements[k];}
const sceneInput=q('#ae-scene-name'),sceneConfirm=q('#ae-scene-confirm');let nameScene=null;
const nameIdentity=()=>{const s=state();return s.room?'room:'+s.room:'scene:'+s.id;};
window.algarBetaSceneAlias=id=>aliasFor(id);
function aliasFor(id){return data['@name:room:'+id]?.name||Object.entries(data).find(([k,v])=>k.split('|')[0].endsWith(':'+id)&&v.name)?.[1]?.name;}
window.algarSceneNavigatorAPI={routes:()=>namedRoutes(),current:()=>state(),background:()=>bg.getAttribute('src'),connect:(source,target)=>{const k=source;const r=data[k]||(data[k]={elements:dictionary(),extra:dictionary(),light:{},transition:{}});const id='extra-link-'+Date.now().toString(36)+'-'+(++seq);r.extra[id]={source:'',route:target};r.elements[id]={kind:'arrow',route:target,caption:true,x:0,y:0};persist();refresh();},visit:id=>{mode(false);if(id.startsWith('story:'))return window.algarStoryJump(id.slice(6));return bridge()?.travel(id);}};
function namedRoutes(){return (bridge()?.routes()||[]).map(x=>({...x,label:aliasFor(x.id)||x.label}));}
function syncSceneName(){const k=nameIdentity();if(k!==nameScene){nameScene=k;sceneInput.value=data['@name:'+k]?.name||(state().room?aliasFor(state().room):rec()?.name)||'';sceneConfirm.style.color='';}}
function saveSceneName(){const k=nameIdentity(),v=sceneInput.value.trim();nameScene=k;const record=rec(true);if(v){record.name=v;data['@name:'+k]={name:v,elements:dictionary(),extra:dictionary(),light:{},transition:{}};}else{delete data['@name:'+k];for(const [id,r] of Object.entries(data))if(id===sceneKey()||(state().room&&id.split('|')[0].endsWith(':'+state().room)))delete r.name;}sceneInput.value=v;persist();sceneConfirm.style.color='#a9e3a1';sceneInput.blur();bridge()?.refreshName?.();refresh(false);renderFields();}
sceneConfirm.onclick=saveSceneName;sceneInput.oninput=()=>{sceneConfirm.style.color='';};sceneInput.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();saveSceneName();}};
function persist(){try{localStorage.setItem(STORAGE,JSON.stringify(data));}catch{say('Хранилище недоступно');}dirty=false;}
function restoreScene(raw){const k=sceneKey(),v=JSON.parse(raw);if(v)data[k]=sanitize({[k]:v})[k];else delete data[k];}
function snapshot(){undo.push(JSON.stringify(rec()||null));if(undo.length>80)undo.shift();redo=[];buttons();}
function buttons(){}
function change(k,v){if(!selected)return;item(selected,true)[k]=v;if(k==='swipeMode'||k==='swipeDirection'){sliderDirections.delete(selected);window.algarBetaNativeSliderSync?.();}dirty=true;refresh(false);}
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
const selector='#ae-dialogue-actor,button.ae-extra,#p-nav button,#p-door-next,#p-switch,#p-chair,#p-alan,#p-katrin-pose,#beta-office-actors img,#committee-katrin-actors img,#p-dialogue';
const visible=e=>e.isConnected&&!e.closest('[hidden]')&&getComputedStyle(e).display!=='none';
const elements=()=>Array.from(root.querySelectorAll(selector)).filter(visible);
const find=k=>elements().find(e=>key(e)===k&&!item(k)?.deleted);
const title=e=>e.getAttribute('aria-label')||({'ae-dialogue-actor':'Персонаж диалога','p-alan':'А́лан','p-dialogue':'Окно диалога','p-katrin-pose':'Катрин'}[e.id])||(e.parentElement.id==='beta-office-actors'?'Персонаж кабинета '+(Array.from(e.parentElement.children).indexOf(e)+1):e.parentElement.id==='committee-katrin-actors'?'Персонаж приёмной '+(Array.from(e.parentElement.children).indexOf(e)+1):key(e));
const props=['transform','transformOrigin','translate','rotate','scale','opacity','filter','width','height'];const labels=new WeakMap();const detached=new Map();const labelOf=e=>e.querySelector('.way-label,.chair-tag,.look-label');
function removeLabel(e){const d=detached.get(e);if(d){d.node.remove();if(d.original)d.original.style.visibility=d.visibility;detached.delete(e);}}
function placeLabel(e,p){if(!(e instanceof HTMLButtonElement)){return;}const original=labelOf(e);const show=p?.caption??!!(original&&!original.hidden);if(!show||p?.deleted||p?.removed&&!active){removeLabel(e);if(original)original.style.visibility=p?.caption===false?'hidden':'';return;}let d=detached.get(e);if(!d){const node=document.createElement('span');node.className='ae-detached-label';node.setAttribute('aria-hidden','true');root.append(node);d={node,original,visibility:original?.style.visibility||''};detached.set(e,d);if(original)original.style.visibility='hidden';}const destination=p?.route||rec()?.extra[key(e)]?.route||e.dataset.floorTarget||e.dataset.way;const value=(p?.kind||nativeKind(e))==='arrow'?(namedRoutes().find(x=>x.id===destination)?.label||original?.textContent||title(e)):(p?.label??original?.textContent??title(e));if(d.node.textContent!==value)d.node.textContent=value;d.node.hidden=!value;const mark=e.querySelector('.way-mark,.look-mark,.note-outer-ring,.switch-ring')||e;const b=mark.getBoundingClientRect(),r=root.getBoundingClientRect();d.node.style.left=(b.left+b.width/2-r.left)+'px';d.node.style.top=(b.bottom-r.top+4)+'px';d.node.style.opacity=String((p?.opacity??100)/100);}
const originalVisual=new WeakMap();
function nativeKind(e){if(originalVisual.has(e))return originalVisual.get(e).kind;if(e.id==='p-switch')return 'switch';if(e.matches('.p-hidden-detail,[data-look=note]'))return 'hidden';if(e.matches('.p-way,#p-door-next'))return 'arrow';if(e.matches('[data-look=talk],[data-look=reception]'))return 'chat';if(e.matches('[data-look=beta-action],#p-chair'))return 'hand';return 'eye';}
function restoreVisual(e){const v=originalVisual.get(e);if(!v)return;removeLabel(e);e.className=v.className;delete e.dataset.aeVisual;e.replaceChildren(...v.children);originalVisual.delete(e);}
function visual(e,kind){if(!kind||kind==='original'||kind===nativeKind(e)&&!originalVisual.has(e)&&!e.dataset.aeExtra){restoreVisual(e);return;}if(e.dataset.aeVisual===kind&&originalVisual.has(e))return;restoreVisual(e);originalVisual.set(e,{kind:nativeKind(e),className:e.className,children:Array.from(e.childNodes)});const template=bridge()?.visual(kind);if(!template){originalVisual.delete(e);return;}removeLabel(e);e.classList.remove('p-way','p-look','p-hidden-detail','ae-native-switch','ae-discovered','look-discovered');e.classList.add(...template.className.split(' ').filter(Boolean));e.innerHTML=template.html;e.dataset.aeVisual=kind;for(const n of e.querySelectorAll('[id]')){const old=n.id;n.id='ae-'+(++seq)+'-'+old;for(const x of e.querySelectorAll('[fill],[stroke]'))for(const a of ['fill','stroke'])if(x.getAttribute(a)?.includes('#'+old))x.setAttribute(a,x.getAttribute(a).replace('#'+old,'#'+n.id));}}
function clear(e){arrowShape(e);
 removeLabel(e);restoreVisual(e);delete e.dataset.aeVisual;
 const b=base.get(e);if(b){for(const p of props)e.style[p]=b[p];base.delete(e);}
 const label=labelOf(e);if(label&&labels.has(e)){if(label.textContent!==labels.get(e))label.textContent=labels.get(e);labels.delete(e);}e.removeAttribute('data-ae-deleted');e.removeAttribute('data-ae-removed');e.classList.remove('ae-custom-icon');
 e.querySelector(':scope > .ae-icon-override')?.remove();
}
function arrowShape(e,shape='straight'){
 const mark=e.querySelector('.way-mark');if(!mark)return;let portal=mark.querySelector('.ae-portal');if(shape==='portal'){if(!portal){portal=document.createElementNS('http://www.w3.org/2000/svg','svg');portal.setAttribute('viewBox','-8 -22 116 132');portal.setAttribute('class','ae-portal');const id='portal-'+(++seq);portal.innerHTML='<defs><linearGradient id="'+id+'" x1="0" y1="0" x2=".85" y2="1"><stop stop-color="#fff1c5"/><stop offset=".48" stop-color="#edcf92"/><stop offset="1" stop-color="#986b3c"/></linearGradient><clipPath id="'+id+'-clip"><path d="M-12 -40H112V55Q50 79 -12 55Z"/></clipPath><filter id="'+id+'-glow" x="-60%" y="-150%" width="220%" height="400%"><feGaussianBlur stdDeviation="3"/></filter></defs><ellipse cx="50" cy="58" rx="35" ry="12" fill="none" stroke="#f9d69f" stroke-width="4" opacity=".65" filter="url(#'+id+'-glow)"/><ellipse cx="50" cy="58" rx="35" ry="12" fill="none" stroke="#f3cf93" stroke-width="1.8"/><g clip-path="url(#'+id+'-clip)"><g class="ae-portal-arrow"><g transform="translate(50 34) rotate(180) scale(.9) translate(-50 -49)"><path d="M50 10 77 44 61 38 61 76 50 88 39 76 39 38 23 44Z" fill="#372719" stroke="#36271a" stroke-width="3.5"/><path d="M50 10 77 44 61 38 61 76 50 88 39 76 39 38 23 44Z" fill="url(#'+id+')" stroke="#edc98d" stroke-width="1.15"/><path d="M50 17 70 40 56.8 34 56.8 73 50 81 43.2 73 43.2 34 30 40Z" fill="none" stroke="#956b41" stroke-width=".8"/><path d="M50 29V75m-5-6 5 6 5-6" fill="none" stroke="#ad814f" stroke-width="1.1"/></g></g></g><path d="M-5 58l4-4 4 4-4 4zM97 58l4-4 4 4-4 4z" fill="#e9c78b" stroke="#9b7044" stroke-width=".6"/>';mark.append(portal);}mark.classList.add('ae-portal-active');return;}mark.classList.remove('ae-portal-active');portal?.remove();const svg=mark.querySelector('svg'),g=svg?.querySelector('.way-shaft>g');if(!g)return;
 if(shape==='straight'){if(g.dataset.aeShape){g.innerHTML=g._aeOriginal;delete g.dataset.aeShape;}return;}
 if(g.dataset.aeShape===shape)return;if(!g.dataset.aeShape)g._aeOriginal=g.innerHTML;
 const fill=g.querySelector('path[fill^="url"]')?.getAttribute('fill')||'#edcf92';
 const d='M18 88 C12 65 25 49 52 49 L52 38 L36 44 L63 10 L90 44 L74 38 L74 56 C74 66 40 59 40 76 L50 88 L34 94 Z';
 const flip=shape==='twist-left'?'translate(100 0) scale(-1 1)':'';
 g.innerHTML='<g transform="'+flip+'"><path class="way-echo" d="'+d+'"/><path d="'+d+'" fill="#372719" stroke="#36271a" stroke-width="3.5"/><path d="'+d+'" fill="'+fill+'" stroke="#edc98d" stroke-width="1.15"/><path d="M18 88 C12 65 25 49 52 49 L52 56 C30 59 26 73 34 94Z" fill="#986b3c" stroke="#e9c78b" stroke-width=".8"/><path d="M27 85 C20 65 39 55 63 55 L63 29 M58 34 L63 29 L68 34" fill="none" stroke="#956b41" stroke-width="1.1"/><path d="M8 53l4 4-4 4-4-4zM55 65l4 4-4 4-4-4z" fill="#e9c78b" stroke="#9b7044" stroke-width=".6"/></g>';g.dataset.aeShape=shape;
}
function apply(e,p){
 if(!p){arrowShape(e);if(base.has(e))clear(e);return;}if(e instanceof HTMLButtonElement)visual(e,p.kind||({arrow:'arrow',eye:'eye',hand:'hand',chat:'chat'}[p.icon]));
 arrowShape(e,p.arrowShape||'straight');if(!base.has(e))base.set(e,Object.fromEntries(props.map(k=>[k,e.style[k]])));
 const b=base.get(e),r=root.getBoundingClientRect(),f=(p.scale??100)/100;
 e.style.translate='none';e.style.rotate='none';e.style.scale='none';
 e.style.transformOrigin='50% 50%';const native=b.transform|| (e instanceof HTMLButtonElement?'translate(-50%,-50%)':'');e.style.transform='translate('+((p.x||0)*r.width/100)+'px,'+((p.y||0)*r.height/100)+'px) '+(native==='none'?'':native)+' rotate('+(p.rotation||0)+'deg) scale('+(p.mirror?-f:f)+','+f+')';
 e.style.opacity=p.opacity===undefined?b.opacity:String(p.opacity/100);
 e.style.filter=(p.brightness!==undefined?'brightness('+p.brightness+'%) ':'')+(p.glow?'drop-shadow(0 0 '+(p.glow/8)+'px '+(p.glowInvert?'#080604':'#ffd88c')+')':'')||b.filter;
 e.style.width=p.width?p.width+'%':b.width;e.style.height=p.height?p.height+'%':b.height;
 if(p.kind==='power')e.setAttribute('aria-pressed',String(!!p.powerOn));e.toggleAttribute('data-ae-deleted',!!p.deleted);e.toggleAttribute('data-ae-removed',!!p.removed);if(p.kind==='switch'&&e.id!=='p-switch')e.dataset.swipeDirection=window.algarBetaSliderDirection?.(e)||'up';
 const label=labelOf(e);if(label){if(!labels.has(e))labels.set(e,label.textContent);const target=namedRoutes().find(x=>x.id===(p.route||e.dataset.floorTarget||e.dataset.way));const value=(p.kind||nativeKind(e))==='arrow'?(target?.label||labels.get(e)):(p.label??labels.get(e));if(label.textContent!==value)label.textContent=value;}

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
 e.classList.add('ae-extra');e.dataset.aeExtra=k;const label=source?title(source):(bridge()?.routes().find(x=>x.id===config.route)?.label||types.find(([id])=>id===item(k)?.kind)?.[1]||'Взаимодействие');e.setAttribute('aria-label',label);if(!source&&e.querySelector('.way-label'))e.querySelector('.way-label').textContent=label;
 (nav.hidden?root:nav).append(e);extras.set(k,e);return e;
}
function applyLight(r){
 const p={},a=(p.intensity||0)/100;
 light.style.backgroundColor=p.color||'#ffc67a';light.style.opacity=String(a);
 light.style.setProperty('--ae-low',String(a*(1-(p.pulse||0)/100)));light.style.setProperty('--ae-high',String(a));
 light.classList.toggle('ae-pulse',a>0&&p.pulse>0);
}
function refresh(rebuild=true){
 if(bridge()?.dialoguePreviewActive?.())return;
 const k=sceneKey(),r=rec();syncSceneName();
 if(k!==lastScene){if(lastScene)histories.set(lastScene,{undo,redo});const h=histories.get(k);undo=h?.undo||[];redo=h?.redo||[];sliderDirections.clear();for(const e of root.querySelectorAll(selector))clear(e);for(const e of extras.values())e.remove();extras.clear();selected='';drag=pinch=null;touches.clear();lastScene=k;lastSignature='';}
 for(const [id,e] of extras)if(!r?.extra[id]){e.remove();extras.delete(id);}
 for(const [id,c] of Object.entries(r?.extra||{}))makeExtra(id,c);
 const list=elements();for(const e of detached.keys())if(!list.includes(e))removeLabel(e);
 for(const e of list){const p=item(key(e));apply(e,p);placeLabel(e,p);e.classList.toggle('algar-editor-selected',active&&key(e)===selected);}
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
const dialogueWindow=document.createElement('section');dialogueWindow.id='ae-dialogue-window';dialogueWindow.hidden=true;root.append(dialogueWindow);
const colorKey='algar.beta.dialogueColors';let characterColors={};try{characterColors=JSON.parse(localStorage.getItem(colorKey)||'{}')||{};}catch{}
const charColor=id=>/^#[0-9a-f]{6}$/i.test(characterColors[id]||'')?characterColors[id]:['#b98b52','#668eae','#9a759e','#719a85','#ba7777'][Array.from(id||'').reduce((n,c)=>n+c.charCodeAt(0),0)%5];
let thoughtsOnly=false;
function renderDialogue(parent,p,thoughts=false){const open=document.createElement('button');open.textContent=(thoughts?'Редактор мыслей (':'Редактор диалогов (')+(p.lines?.length||0)+')';open.onclick=()=>{thoughtsOnly=thoughts;openDialogue();};parent.append(open);}
function openDialogue(){dialogueWindow.hidden=false;drawDialogue();}
function drawDialogue(){const p=item(selected,true),chars=bridge()?.characters?.()||[],lines=p.lines||[];dialogueWindow.replaceChildren();const head=document.createElement('header');head.textContent=thoughtsOnly?'Редактор мыслей':'Редактор диалогов';const close=document.createElement('button');close.textContent='Закрыть';close.onclick=()=>{dialogueWindow.hidden=true;renderFields();};head.append(close);dialogueWindow.append(head);const body=document.createElement('div');body.className='ae-dialogue-body';dialogueWindow.append(body);const update=(rows,rebuild=true)=>{p.lines=thoughtsOnly?rows.map(x=>({...x,thought:true})):rows;dirty=true;persist();if(rebuild)drawDialogue();};lines.forEach((row,i)=>{const box=document.createElement('article');box.className='ae-dialog-card';box.dataset.index=i;box.style.borderColor=charColor(row.speaker);const edit=(k,v,rebuild=true)=>{const rows=(p.lines||[]).map(x=>({...x}));rows[i][k]=v;if(k==='side')rows[i].actorX=null;if(k==='speaker'){rows[i].pose='';const prev=rows[i-1];if(prev)rows[i].side=prev.speaker===v?prev.side:prev.side==='left'?'right':'left';else if(rows[i+1])rows[i].side=rows[i+1].speaker===v?rows[i+1].side:rows[i+1].side==='left'?'right':'left';}update(rows,rebuild);};const handle=document.createElement('div');handle.className='ae-dialog-handle';handle.textContent='⠿ '+(i+1)+' · '+(chars.find(c=>c.id===row.speaker)?.name||row.speaker);handle.style.background=charColor(row.speaker);box.append(handle);let dragId=null,startY=0,target=i;handle.onpointerdown=e=>{dragId=e.pointerId;startY=e.clientY;target=i;handle.setPointerCapture(e.pointerId);};handle.onpointermove=e=>{if(e.pointerId!==dragId||Math.abs(e.clientY-startY)<6)return;box.style.opacity='.55';const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('.ae-dialog-card');if(hit)target=Number(hit.dataset.index);for(const el of body.querySelectorAll('.ae-dialog-card'))el.classList.toggle('ae-drop',Number(el.dataset.index)===target);};handle.onpointerup=e=>{if(e.pointerId!==dragId)return;dragId=null;const rows=(p.lines||[]).slice();if(target!==i){const [m]=rows.splice(i,1);rows.splice(target,0,m);update(rows);}else drawDialogue();};handle.onpointercancel=()=>{dragId=null;drawDialogue();};selectControl(box,'Персонаж',row.speaker,chars.map(c=>[c.id,c.name]),v=>edit('speaker',v));const color=document.createElement('input');color.type='color';color.value=charColor(row.speaker);color.title='Цвет персонажа';color.onchange=()=>{characterColors[row.speaker]=color.value;try{localStorage.setItem(colorKey,JSON.stringify(characterColors));}catch{}drawDialogue();};box.append(color);if(!thoughtsOnly)selectControl(box,'Тип',row.thought?'thought':'speech',[['speech','Реплика'],['thought','Мысль']],v=>edit('thought',v==='thought'));const char=chars.find(c=>c.id===row.speaker),posesBox=document.createElement('div');posesBox.className='ae-pose-grid';for(const src of ['',...(char?.poses||[])]){const btn=document.createElement('button');btn.type='button';btn.classList.toggle('ae-pose-selected',src===row.pose);if(src){const img=document.createElement('img');img.src=src;img.alt='Поза';btn.append(img);}else btn.textContent='Без позы';btn.onclick=()=>edit('pose',src);posesBox.append(btn);}box.append(posesBox);selectControl(box,'Окно',row.side,[['left','Слева'],['right','Справа']],v=>edit('side',v));const layout=document.createElement('button');layout.textContent='Расположение на сцене';layout.onclick=()=>{const origin=find(selected);dialogueWindow.hidden=true;mode(false);bridge()?.customDialogue?.([{...row,thought:thoughtsOnly||row.thought}],thoughtsOnly?origin:null,{onSave:patch=>{Object.assign(p.lines[i],patch);persist();},onClose:()=>{mode(true);selected=origin?key(origin):'';if(selected)openDialogue();}});};box.append(layout);const input=document.createElement('textarea');input.rows=3;input.value=row.text;input.placeholder='Текст';input.oninput=()=>edit('text',input.value,false);box.append(input);const del=document.createElement('button');del.textContent='Удалить';del.onclick=()=>update((p.lines||[]).filter((_,j)=>j!==i));box.append(del);body.append(box);});const add=document.createElement('button');add.textContent=thoughtsOnly?'+ Добавить мысль':'+ Добавить реплику';add.onclick=()=>{const rows=p.lines||[],prev=rows[rows.length-1],speaker=prev?.speaker||chars[0]?.id||'irel';update([...rows,{speaker,text:'',pose:'',side:prev?.side||'right',thought:thoughtsOnly}]);};body.append(add);const test=document.createElement('button');test.textContent='Показать на сцене';test.disabled=!lines.some(x=>x.text.trim());test.onclick=()=>{const origin=find(selected);dialogueWindow.hidden=true;mode(false);bridge()?.customDialogue?.(p.lines.filter(x=>x.text.trim()).map(x=>thoughtsOnly?{...x,thought:true}:x),thoughtsOnly?origin:null);};body.append(test);}
function renderFields(){
 fields.replaceChildren();const e=find(selected),p=item(selected)||{},r=rec();
 if(e){
  if(e instanceof HTMLButtonElement){
   const kind=p.kind==='original'||!p.kind?nativeKind(e):p.kind;
   const typeTitle=document.createElement('strong');typeTitle.textContent=types.find(([id])=>id===(p.kind&&p.kind!=='original'?p.kind:nativeKind(e)))?.[1]||'Взаимодействие';fields.append(typeTitle);
   const l=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=p.caption??!!(labelOf(e)&&!labelOf(e).hidden);check.style.width='auto';l.append(check,document.createTextNode(' Добавить подпись'));check.onchange=()=>{snapshot();change('caption',check.checked);persist();renderFields();};fields.append(l);
   if(check.checked&&kind!=='arrow'){const l=document.createElement('label'),i=document.createElement('input');i.type='text';i.maxLength=100;i.value=p.label??labelOf(e)?.textContent??title(e);l.append(document.createTextNode('Подпись'),i);i.onchange=()=>{snapshot();change('label',i.value);persist();};fields.append(l);}

   if(kind==='power'){selectControl(fields,'Звук кнопки',p.sound||'relay',[['relay','Щелчок реле'],['soft','Мягкий щелчок'],['mechanical','Механический щелчок'],['pulse','Энергетический импульс'],['chime','Кристаллический сигнал'],['none','Без звука']],v=>{change('sound',v);bridge()?.sliderSound?.(v);});selectControl(fields,'Начальное состояние',p.powerOn?'on':'off',[['off','Выключено'],['on','Включено']],v=>change('powerOn',v==='on'));}if(kind==='chat'||kind==='eye')renderDialogue(fields,p,kind==='eye');if(kind==='switch'){selectControl(fields,'Звук слайдера',p.sound||'light',[['light','Переключатель света'],['cut','Разрез'],['metal','Металлическое скольжение'],['crystal','Кристаллический импульс'],['none','Без звука']],v=>{change('sound',v);bridge()?.sliderSound?.(v);});selectControl(fields,'Режим слайдера',p.swipeMode||'invert',[['once','Одно направление'],['invert','Инвертировать после срабатывания']],v=>change('swipeMode',v));selectControl(fields,'Начальное направление',p.swipeDirection||'up',[['up','Вверх'],['down','Вниз']],v=>change('swipeDirection',v));}
   if(kind==='hidden'){const info=document.createElement('p');info.textContent='Невидимая область до обнаружения. После нажатия — оригинальное обнаружение предмета, если привязано игровое действие.';fields.append(info);}
   if(kind==='arrow'){selectControl(fields,'Форма стрелки',p.arrowShape||'straight',[['straight','Классическая'],['twist-right','Витая вправо'],['twist-left','Витая влево'],['portal','Портал']],v=>{change('arrowShape',v);persist();});const routes=namedRoutes(),groups=[...new Set(routes.map(x=>x.group||'Другие сцены'))];let group=routes.find(x=>x.id===p.route)?.group||groups[0]||'';const targetBox=document.createElement('div');const draw=()=>{targetBox.replaceChildren();selectControl(targetBox,'Переход в сцену',p.route||'',[['','Без нового перехода'],...routes.filter(x=>(x.group||'Другие сцены')===group).map(x=>[x.id,x.label+(x.state==='planned'?' (не готова)':x.state==='locked'?' (закрыта сюжетом)':'')])],v=>{change('route',v);if(v)change('action','');});};selectControl(fields,'Группа сцен',group,groups.map(x=>[x,x]),v=>{group=v;draw();});fields.append(targetBox);draw();}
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
 if(!on)dialogueWindow.hidden=true;active=on;root.classList.toggle('algar-editor-active',on);panel.hidden=!on;toggle.textContent='⚙ Редактор';toggle.style.visibility=on?'hidden':'';
 if(on){lastSignature='';refresh();if(panel.style.left)positionPanel(parseFloat(panel.style.left),parseFloat(panel.style.top));}else{selected='';drag=pinch=null;touches.clear();refresh(false);if(dirty)persist();}
}
q('#ae-navigator').onclick=()=>window.algarSceneNavigator?.open();toggle.onclick=()=>mode(true);q('#ae-close').onclick=()=>mode(false);
function canEdit(ev){return active&&!(panel.contains(ev.target)||dialogueWindow.contains(ev.target)||ev.target.closest?.('#algar-scene-navigator'))&&!toggle.contains(ev.target);}
root.addEventListener('pointerdown',ev=>{
 if(!canEdit(ev))return;const e=ev.target.closest(selector);
 if(!e&&!drag&&!pinch){select('');return;}ev.preventDefault();ev.stopImmediatePropagation();
 if(touches.size>=2)return;
 touches.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});try{root.setPointerCapture(ev.pointerId);}catch{}
 if(touches.size===2&&selected){const [a,b]=Array.from(touches.values());pinch={distance:Math.hypot(b.x-a.x,b.y-a.y)||1,angle:Math.atan2(b.y-a.y,b.x-a.x),scale:item(selected)?.scale??100,rotation:item(selected)?.rotation??0};drag=null;return;}
 if(!e)return;select(key(e));snapshot();drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,bx:item(selected)?.x||0,by:item(selected)?.y||0};
},true);
root.addEventListener('pointermove',ev=>{
 if(!active||!touches.has(ev.pointerId))return;ev.preventDefault();ev.stopImmediatePropagation();touches.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
 if(pinch&&touches.size===2){const [a,b]=Array.from(touches.values()),p=item(selected,true);
  p.scale=clamp(Math.round(pinch.scale*Math.hypot(b.x-a.x,b.y-a.y)/pinch.distance),10,300);
  p.rotation=((Math.round(pinch.rotation+(Math.atan2(b.y-a.y,b.x-a.x)-pinch.angle)*180/Math.PI)+540)%360)-180;dirty=true;refresh(false);
 }else if(drag?.id===ev.pointerId){const r=root.getBoundingClientRect(),p=item(selected,true);if(r.width&&r.height){p.x=clamp(Math.round((drag.bx+(ev.clientX-drag.x)*100/r.width)*10)/10,-100,100);p.y=clamp(Math.round((drag.by+(ev.clientY-drag.y)*100/r.height)*10)/10,-100,100);dirty=true;refresh(false);}}
},true);
for(const type of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(type,ev=>{if(!touches.has(ev.pointerId))return;touches.delete(ev.pointerId);drag=pinch=null;if(dirty)persist();if(active)renderFields();},true);
function fade(t){if(t?.type==='fade'&&t.duration!==0&&typeof bg.animate==='function')bg.animate([{opacity:0},{opacity:1}],{duration:t.duration??300,easing:'ease-out'});}
let unconfiguredTimer;const unconfiguredToast=document.createElement('div');unconfiguredToast.setAttribute('role','status');unconfiguredToast.hidden=true;unconfiguredToast.textContent='Кнопка ещё не настроена';unconfiguredToast.style.cssText='position:absolute;left:50%;bottom:12%;transform:translateX(-50%);z-index:10004;background:#211b16ed;color:#f4d8a4;border:1px solid #ad8c57;border-radius:6px;padding:10px 16px;font:14px system-ui;pointer-events:none;white-space:nowrap';root.append(unconfiguredToast);function unconfigured(){clearTimeout(unconfiguredTimer);unconfiguredToast.hidden=false;unconfiguredTimer=setTimeout(()=>{unconfiguredToast.hidden=true;},2000);}
root.addEventListener('click',ev=>{
 if((panel.contains(ev.target)||dialogueWindow.contains(ev.target)||ev.target.closest?.('#algar-scene-navigator'))||toggle.contains(ev.target))return;
 if(active){ev.preventDefault();ev.stopImmediatePropagation();return;}
 if(bridge()?.dialoguePreviewActive?.()){if(!ev.target.closest('#p-dialogue,[data-ae-layout]')){ev.preventDefault();ev.stopImmediatePropagation();}return;}const e=ev.target.closest(selector);if(!e)return;const k=key(e),p=item(k),c=rec()?.extra[k],t=null;
 if((p?.removed||p?.deleted)&&replaySource!==e){ev.preventDefault();ev.stopImmediatePropagation();return;}
 const kind=p?.kind||nativeKind(e);const source=c?.source?find(c.source):null;const configuredAction=p?.action?find(p.action):null;if(replaySource!==e&&c&&kind!=='power'&&kind!=='hidden'&&!(['chat','eye'].includes(kind)&&p?.lines?.some(x=>x.text.trim()))&&!(kind==='arrow'&&(p?.route||c.route))&&!configuredAction&&!source){ev.preventDefault();ev.stopImmediatePropagation();unconfigured();return;}if(kind==='power'&&replaySource!==e){ev.preventDefault();ev.stopImmediatePropagation();p.powerOn=!p.powerOn;e.setAttribute('aria-pressed',String(p.powerOn));bridge()?.sliderSound?.(p.sound||'relay');e.dispatchEvent(new CustomEvent('algar:power',{bubbles:true,detail:{key:k,on:p.powerOn}}));persist();return;}if(['chat','eye'].includes(kind)&&p?.lines?.some(x=>x.text.trim())&&replaySource!==e){ev.preventDefault();ev.stopImmediatePropagation();bridge()?.customDialogue?.(p.lines.filter(x=>x.text.trim()).map(x=>kind==='eye'?{...x,thought:true}:x),kind==='eye'?e:null);return;}if(!active&&kind==='switch'&&e.id!=='p-switch'&&replaySource!==e&&!e.dataset.aeSwipeActivated){ev.preventDefault();ev.stopImmediatePropagation();return;}if(kind==='hidden'&&(c||nativeKind(e)!=='hidden')&&!p.action){ev.preventDefault();ev.stopImmediatePropagation();if(!e.classList.contains('ae-discovered')){e.classList.add('ae-discovered','p-look','look-discovered');e.dataset.aeStableKey=k;e.dataset.look='note';e.classList.remove('p-hidden-detail');e.innerHTML='<span class="note-outer-ring" aria-hidden="true"></span>';bridge()?.discovery?.();}return;}if(replaySource!==e&&kind&&kind!=='original'&&kind!==nativeKind(e)&&!(kind==='arrow'?(p.route||c?.route):p.action)){ev.preventDefault();ev.stopImmediatePropagation();unconfigured();return;}const route=(!kind||kind==='original'?nativeKind(e)==='arrow':kind==='arrow')?(p?.route||c?.route):null;if(!route&&p?.action&&replaySource!==e&&kind!=='arrow'){const source=find(p.action);ev.preventDefault();ev.stopImmediatePropagation();if(source&&source!==e&&nativeKind(source)===kind){replaySource=source;try{if(source.id==='p-switch')window.algarBetaNativeSliderActivate?.();else source.click();}finally{replaySource=null;}}else unconfigured();return;}
 if(route||c){ev.preventDefault();ev.stopImmediatePropagation();if(route){if(bridge()?.travel(route))fade(t);else unconfigured();}else{const source=find(c.source);if(source&&source!==e){replaySource=source;try{source.click();}finally{replaySource=null;}}}return;}
 if(e.classList.contains('p-way')&&t?.type==='fade')requestAnimationFrame(()=>fade(t));
},true);
root.addEventListener('keydown',ev=>{if(active&&!(panel.contains(ev.target)||dialogueWindow.contains(ev.target)||ev.target.closest?.('#algar-scene-navigator'))&&!toggle.contains(ev.target)&&['Enter',' ','ArrowLeft','ArrowRight','Escape'].includes(ev.key)){ev.preventDefault();ev.stopImmediatePropagation();if(ev.key==='Escape')mode(false);}},true);
function add(duplicate,kind='arrow'){
 const e=find(selected),r=rec(true),routes=bridge()?.routes()||[];
 if(duplicate&&!(e instanceof HTMLButtonElement))return;
 
 snapshot();let k;do{k='extra-'+Date.now().toString(36)+'-'+(++seq).toString(36);}while(own(r.extra,k));
 const source=duplicate?(r.extra[selected]?.source||selected):'';
 r.extra[k]={source};if(duplicate&&r.extra[selected]?.route)r.extra[k].route=r.extra[selected].route;
 r.elements[k]=duplicate?{kind:nativeKind(e),...item(selected),removed:false,deleted:false,x:(item(selected)?.x||0)+4,y:(item(selected)?.y||0)+4}:{x:0,y:0,kind,caption:false};
 selected=k;lastSignature='';refresh();select(k);persist();
}
panel.onclick=ev=>{
 const a=ev.target.closest('button')?.dataset.act;if(!a)return;
 if(a==='undo'&&undo.length){redo.push(JSON.stringify(rec()||null));restoreScene(undo.pop());lastSignature='';refresh();persist();renderFields();}
 if(a==='redo'&&redo.length){undo.push(JSON.stringify(data));data=sanitize(JSON.parse(redo.pop()));lastSignature='';refresh();persist();renderFields();}
 if(a==='remove'&&selected){snapshot();const p=item(selected,true);p.removed=!p.removed;lastSignature='';refresh();persist();}
 if(a==='delete'&&selected){snapshot();const e=find(selected),p=item(selected,true);p.trashName=e?title(e):selected;p.deleted=true;selected='';lastSignature='';refresh();persist();renderFields();}
 if(a==='reset'&&selected){snapshot();const r=rec(true);const k=selected;if(r.extra[k]){delete r.extra[k];selected='';}delete r.elements[k];lastSignature='';refresh();persist();}
 if(a==='add'){const box=q('#ae-add-types');box.hidden=!box.hidden;box.replaceChildren();for(const [kind,label] of types){const b=document.createElement('button');const preview=document.createElement('span');preview.className='ae-thumbnail';const template=bridge()?.visual(kind);const paths={arrow:'M12 2 21 12 16 10 16 20 12 23 8 20 8 10 3 12Z',hidden:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18',switch:'M5 10l7-7 7 7M5 16l7-7 7 7M5 22l7-7 7 7',power:'M12 2v10M6.3 5.5a9 9 0 1 0 11.4 0'};const glyph=paths[kind];if(glyph){preview.innerHTML='<svg viewBox="0 0 24 24" fill="'+(kind==='arrow'?'#edcf92':'none')+'" stroke="#edcf92" stroke-width="1.5"><path d="'+glyph+'"/></svg>';}else if(template){preview.innerHTML=template.html;const svg=preview.querySelector('svg');if(svg){preview.replaceChildren(svg);svg.setAttribute('stroke','#edcf92');svg.setAttribute('fill','none');}}preview.dataset.swipeDirection='up';const name=document.createElement('span');name.textContent=label;b.className='ae-type-tile';b.append(preview,name);b.onclick=()=>{box.hidden=true;add(false,kind);};box.append(b);}}if(a==='duplicate')add(true);if(a==='preview')mode(false);
 if(a==='import'){const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=async()=>{try{const f=i.files[0];if(!f||f.size>2000000)throw Error('size');const v=JSON.parse(await f.text());if(v.format!==FORMAT||!v.changes||typeof v.changes!=='object'||Array.isArray(v.changes))throw Error('format');snapshot();data=sanitize(v.changes);lastSignature='';refresh();persist();renderFields();}catch{say('Не удалось прочитать файл редактора');}};i.click();}
 if(a==='export'){const blob=new Blob([JSON.stringify({format:FORMAT,version:'1.33',changes:data},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='algar-beta-scene-edits.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);}
};
const sliderDirections=new Map();
window.algarBetaSliderDirection=e=>{const p=item(key(e));if(!p?.swipeMode&&!p?.swipeDirection)return null;return sliderDirections.get(key(e))||p.swipeDirection||'up';};
window.algarBetaSliderSoundChoice=e=>item(key(e))?.sound||'light';
window.algarBetaSliderActivated=e=>{const p=item(key(e));if(e.id!=='p-switch')bridge()?.sliderSound?.(p?.sound||'light');if(p?.swipeMode==='invert'){const dir=window.algarBetaSliderDirection(e);sliderDirections.set(key(e),dir==='up'?'down':'up');}};
let customSwipe=null;
root.addEventListener('pointerdown',ev=>{if(active)return;const e=ev.target.closest('button');if(!e||e.id==='p-switch'||item(key(e))?.kind!=='switch')return;customSwipe={e,id:ev.pointerId,x:ev.clientX,y:ev.clientY};try{e.setPointerCapture(ev.pointerId);}catch{}ev.preventDefault();},true);
root.addEventListener('pointerup',ev=>{const p=customSwipe;if(!p||p.id!==ev.pointerId)return;customSwipe=null;const dx=ev.clientX-p.x,dy=ev.clientY-p.y,dir=window.algarBetaSliderDirection(p.e)||'up';if(Math.abs(dy)>=Math.min(34,Math.max(14,p.e.getBoundingClientRect().height*.3))&&Math.abs(dy)>=Math.abs(dx)*1.18&&(dir==='up'?dy<0:dy>0)){p.e.dataset.aeSwipeActivated='1';try{p.e.click();window.algarBetaSliderActivated(p.e);p.e.dataset.swipeDirection=window.algarBetaSliderDirection(p.e)||'up';}finally{delete p.e.dataset.aeSwipeActivated;}}ev.preventDefault();},true);
root.addEventListener('pointercancel',()=>{customSwipe=null;},true);
window.addEventListener('algar:dialogue-end',()=>{lastSignature='';refresh();});
function schedule(){if(frame)return;frame=requestAnimationFrame(()=>{frame=0;const s=state();const mapButton=document.getElementById('committee-map-button');if(mapButton&&!mapButton.hidden){const m=mapButton.getBoundingClientRect(),r=root.getBoundingClientRect();toggle.style.top=(m.bottom-r.top+5)+'px';}else toggle.style.top='9%';toggle.hidden=!!s.busy||root.hidden||!document.getElementById('committee-map')?.hidden&&!!document.getElementById('committee-map');if(root.hidden||s.busy){if(active)mode(false);}refresh();});}
new MutationObserver(records=>{if(records.some(r=>!panel.contains(r.target)&&!dialogueWindow.contains(r.target)&&r.target!==toggle&&r.target!==light&&!(r.target instanceof Element&&r.target.closest('.ae-icon-override'))))schedule();}).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['src','hidden','data-side','data-area']});
window.algarBetaEditorWalkSpeed=()=>1;
document.addEventListener('algar-story-ready',schedule);window.addEventListener('resize',schedule);
schedule();
})();