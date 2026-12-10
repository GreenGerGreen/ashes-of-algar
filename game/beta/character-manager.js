/* Shared character library: stable pose IDs, local image storage, and common height reference. */
(()=>{
'use strict';
const KEY='algar.beta.characterLibrary.v1',PREFIX='custom:character:';
const IREL_STANDARD=PREFIX+'irel-standard-v1',IREL_TALK=PREFIX+'irel-talk-1-v1',IREL_TALK_2=PREFIX+'irel-talk-2-v1',IREL_TALK_3=PREFIX+'irel-talk-3-v1';
const irelBuiltins=Object.freeze({[IREL_STANDARD]:{src:'assets/characters/irel/standard-v1.webp',label:'Стандартная'},[IREL_TALK]:{src:'assets/characters/irel/talk-1-v1.webp',label:'говорит №1'},[IREL_TALK_2]:{src:'assets/characters/irel/talk-2-v1.webp',label:'говорит №2'},[IREL_TALK_3]:{src:'assets/characters/irel/talk-3-v1.webp',label:'говорит №3'}});
const isCustom=src=>typeof src==='string'&&/^custom:character:[a-z0-9-]{1,80}$/.test(src);
const validPose=src=>isCustom(src)||(typeof src==='string'&&/^assets\/characters\/[a-z0-9-]+\/[a-z0-9-]+\.(?:png|webp|jpg)$/i.test(src));
const validID=id=>typeof id==='string'&&/^[a-z0-9-]{1,80}$/.test(id);
const clamp=(v,min,max,def)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):def;
const pack=()=>window.algarBetaBackgrounds?.activePack?.()||'original';
const store=()=>window.algarBetaBackgrounds;
const defaults={scale:100,x:0,y:0};
// One physical frame for calibration, comparisons and dialogue playback.
const heightGrid=Object.freeze({aspect:10/9,referenceMax:220,sceneSize:80,sceneFloor:100});
// All poses use the same fixed crop: the bottom edge of the shared canvas.
function cutMask(){return 'inset(0)';}
function snapFloor(v){v=clamp(v,0,100,100);return v>=98?100:v<=2?0:v;}
function dialogueFrame(row,width,height,target=null){const g=heightGrid,ratio=width>0&&height>0?g.aspect*height/width:.625;let size=clamp(row.actorSize,10,100,g.sceneSize),w=size*ratio,flip=row.side==='right',x=row.actorX??(flip?75:25);if(target){const leftSpace=Math.max(0,target.left-3),rightSpace=Math.max(0,100-target.right-3),onLeft=leftSpace>=rightSpace;if(row.actorX==null){flip=!onLeft;if(row.actorSize==null){size=Math.max(0,Math.min(size,(onLeft?leftSpace:rightSpace)/ratio));w=size*ratio;}x=onLeft?leftSpace-w/2:100-rightSpace+w/2;}}const floor=clamp(row.actorFloor,0,100,Number.isFinite(row.actorY)?clamp(row.actorY+size/2,0,100,100):g.sceneFloor);return {size,w,flip,floor,left:Math.max(0,Math.min(100-w,x-w/2)),top:floor-size};}
const cleanCalibration=v=>({scale:clamp(v?.scale,25,200,100),x:clamp(v?.x,-50,50,0),y:clamp(v?.y,-50,50,0)});
const empty=()=>({format:'algar-character-library-v1',characters:Object.create(null)});
function clean(raw){
 const out=empty();
 if(raw?.format!==out.format||!raw.characters||typeof raw.characters!=='object')return out;
 for(const [id,c] of Object.entries(raw.characters).slice(0,500)){
  if(!validID(id)||!c||typeof c!=='object')continue;
  const r={name:typeof c.name==='string'?c.name.trim().slice(0,100):'',poses:[],labels:Object.create(null),calibration:Object.create(null),reference:Object.create(null),irelReset:c.irelReset===true};
  for(const [p,src] of Object.entries(c.reference||{}))if(validID(p)&&validPose(src))r.reference[p]=src;
  if(Array.isArray(c.poses))r.poses=[...new Set(c.poses.filter(isCustom))].slice(0,1000);
  for(const [src,v] of Object.entries(c.labels||{}))if(validPose(src)&&typeof v==='string')r.labels[src]=v.trim().slice(0,100);
  for(const [k,v] of Object.entries(c.calibration||{})){const pos=k.indexOf('|'),p=k.slice(0,pos),src=k.slice(pos+1);if(pos>0&&validID(p)&&validPose(src))r.calibration[k]=cleanCalibration(v);}
  out.characters[id]=r;
 }
 return out;
}
let data=empty();try{data=clean(JSON.parse(localStorage.getItem(KEY)||'null'));}catch{}
// Retire the entire old Irel library once. Preserve the newly imported standard and its calibration, then allow future poses normally.
function resetIrelLibrary(){const r=data.characters.irel;if(!r||r.irelReset)return false;const named=r.poses.find(src=>/^стандартная$/iu.test((r.labels[src]||'').trim()));const ref=r.reference?.original||Object.values(r.reference||{}).find(src=>r.poses.includes(src)),keep=named||(isCustom(ref)&&r.poses.includes(ref)?ref:'');const talk=r.poses.find(src=>/^говорит\s*№\s*1$/iu.test((r.labels[src]||'').trim()));const talk2=r.poses.find(src=>/^говорит\s*№\s*2$/iu.test((r.labels[src]||'').trim()));const retained=[...new Set([keep,talk,talk2].filter(Boolean))];r.poses=retained;r.labels=Object.assign(Object.create(null),keep?{[keep]:'Стандартная'}:{},talk?{[talk]:'говорит №1'}:{},talk2?{[talk2]:'говорит №2'}:{});r.calibration=Object.assign(Object.create(null),Object.fromEntries(Object.entries(r.calibration).filter(([k])=>retained.includes(k.split('|')[1]))));r.reference=Object.assign(Object.create(null),keep?{original:keep}:{});r.irelReset=true;return true;}
const record=id=>data.characters[id]||(data.characters[id]={name:'',poses:[],labels:Object.create(null),calibration:Object.create(null),reference:Object.create(null)});
function save(){try{localStorage.setItem(KEY,JSON.stringify(data));return true;}catch(e){alert('Не удалось сохранить карточку персонажа: '+e.message);return false;}}
if(resetIrelLibrary()){try{localStorage.setItem(KEY,JSON.stringify(data));}catch(e){console.warn('Irel library migration:',e);}}
function exportData(){return JSON.parse(JSON.stringify(data));}
function importData(raw){const old=data;data=clean(raw);resetIrelLibrary();if(!save()){data=old;throw Error('Не удалось сохранить библиотеку персонажей');}recoverIrel().catch(e=>console.warn('Irel recovery:',e));}
function merge(base){const map=new Map(base.map(c=>[c.id,{...c,poses:c.id==='irel'?irelPoses():[...new Set(c.poses||[])]}]));for(const [id,r] of Object.entries(data.characters)){const c=map.get(id)||{id,name:r.name||(id==='irel'?'Ирэль Каор':id),poses:[]};if(r.name)c.name=r.name;if(id==='irel'){c.poses=irelPoses();}else{c.poses=[...new Set([...c.poses,...r.poses])];const ref=r.reference?.[pack()];if(ref&&c.poses.includes(ref))c.poses=[ref,...c.poses.filter(src=>src!==ref)];}map.set(id,c);}return [...map.values()];}
const names={'beta-standing':'Стоит','neutral-full':'Нейтральная, в полный рост','skeptic':'Скепсис','glasses':'Поправляет очки','smirk':'Ухмылка','annoyed':'Раздражение','tired':'Усталость','pleased':'Довольна','plea':'Просьба','welcome':'Приветствие','serious':'Серьёзность','thoughtful':'Задумчивость','welcome-full':'Приветствие, в полный рост'};
function label(id,src){const value=data.characters[id]?.labels[src];if(value)return value;if(id==='irel'&&irelBuiltins[src])return irelBuiltins[src].label;if(!src)return 'Без позы';const stem=src.split('/').pop().replace(/\.[^.]+$/,'');return window.algarAlternateAssets?.poseLabel(src)||names[stem]||(isCustom(src)?'Новая поза':stem);}
function calibration(id,src){const character=data.characters[id],r=character?.calibration;const direct=r?.[pack()+'|'+src]||(isCustom(src)?r?.['original|'+src]:null);if(direct)return direct;if(id==='irel'&&irelBuiltins[src]){const alias=character?.poses.find(p=>p!==src&&irelKind(p,character)===src);if(alias)return r?.[pack()+'|'+alias]||r?.['original|'+alias]||defaults;}return defaults;}
function transform(id,src){const c=calibration(id,src);return 'translate('+c.x+'%,'+c.y+'%) scale('+(c.scale/100)+')';}
function irelKind(src,r=data.characters.irel){if(src===IREL_STANDARD)return IREL_STANDARD;if(src===IREL_TALK)return IREL_TALK;if(src===IREL_TALK_2)return IREL_TALK_2;if(src===IREL_TALK_3)return IREL_TALK_3;const name=(r?.labels[src]||'').trim();if(/^стандартная$/iu.test(name))return IREL_STANDARD;if(/^говорит\s*№\s*1$/iu.test(name))return IREL_TALK;if(/^говорит\s*№\s*2$/iu.test(name))return IREL_TALK_2;if(/^говорит\s*№\s*3$/iu.test(name))return IREL_TALK_3;return '';}
function standardIrelId(){const r=data.characters.irel;if(!r)return IREL_STANDARD;return [r.reference?.[pack()],r.reference?.original,...Object.values(r.reference||{}),...r.poses.filter(src=>irelKind(src,r)===IREL_STANDARD)].find(src=>isCustom(src)&&r.poses.includes(src)&&!!source(src))||IREL_STANDARD;}
function talkIrelId(){const r=data.characters.irel;return r?.poses.find(src=>irelKind(src,r)===IREL_TALK&&!!source(src))||IREL_TALK;}
function talk2IrelId(){const r=data.characters.irel;return r?.poses.find(src=>irelKind(src,r)===IREL_TALK_2&&!!source(src))||IREL_TALK_2;}
function talk3IrelId(){const r=data.characters.irel;return r?.poses.find(src=>irelKind(src,r)===IREL_TALK_3&&!!source(src))||IREL_TALK_3;}
function irelPoses(){const r=data.characters.irel,standard=standardIrelId(),talk=talkIrelId(),talk2=talk2IrelId(),talk3=talk3IrelId();return [...new Set([standard,talk,talk2,talk3,...(r?.poses||[]).filter(src=>!irelKind(src,r)&&!!source(src))])];}
function standardIrelSource(){return source(standardIrelId())||'';}
function showStandardIrel(img){if(!img)return;const url=standardIrelSource();if(url){if(img.getAttribute('src')!==url)img.setAttribute('src',url);}else if(img.hasAttribute('src'))img.removeAttribute('src');}
function source(src){if(!src)return '';if(isCustom(src))return store()?.assetUrl?.(src)||irelBuiltins[src]?.src||'';return window.algarAlternateAssets?.preview(src)||src;}
function preview(img,src){const url=source(src);if(url){img.src=url;if(!isCustom(src)&&url!==src)img.onerror=()=>{img.onerror=null;img.src=src;};}else img.removeAttribute('src');}
// Restore only the two approved filenames, never arbitrary old artwork.
const irelSpecs=[
 {key:PREFIX+'irel-standard-v1',label:'Стандартная',filename:'irel-standard.webp',match:/^(?:irel[-_ ]standard(?: \(\d+\))?\.webp|ученая_в_бордовом_плаще_и_очках\.png)$/iu},
 {key:PREFIX+'irel-talk-1-v1',label:'говорит №1',filename:'irel-talk-1.webp',match:/^(?:irel[-_ ]talk[-_ ]1(?: \(\d+\))?\.webp|a_high_detail_digital_illustration_on_a_transparen\.png)$/iu}
];
function registerIrelPose(spec,src){const r=record('irel');r.irelReset=true;if(!r.poses.includes(src))r.poses.push(src);r.labels[src]=spec.label;if(spec===irelSpecs[0]){r.reference.original=src;r.poses=[src,...r.poses.filter(x=>x!==src)];}return r;}
function notifyLibrary(){window.dispatchEvent(new Event('algar:character-library-change'));if(host&&!host.hidden&&host.querySelector('#algar-character-manager'))draw();}
async function recoverIrel(){const st=store();if(!st)return false;await st.ready;const records=await st.listRecords();let changed=false;for(const spec of irelSpecs){const r=data.characters.irel;const existing=spec===irelSpecs[0]?standardIrelId():talkIrelId();if(r?.poses.includes(existing)&&store()?.assetUrl?.(existing)){if(spec===irelSpecs[0]&&r.reference.original!==existing){registerIrelPose(spec,existing);changed=true;}continue;}const found=records.find(x=>isCustom(x.key)&&x.key===spec.key)||records.find(x=>isCustom(x.key)&&spec.match.test(x.name||''));if(found){registerIrelPose(spec,found.key);changed=true;}}if(changed&&save())notifyLibrary();return changed;}
async function installIrelPair(file){if(!file||file.size>4000000)throw Error('Выберите файл irel-poses.json');const p=JSON.parse(await file.text());if(p?.format!=='algar-irel-poses-v1'||!Array.isArray(p.poses)||p.poses.length!==2)throw Error('Неверный комплект поз');const st=store();if(!st)throw Error('Хранилище недоступно');await st.ready;const prepared=[];for(const spec of irelSpecs){const item=p.poses.find(v=>v.filename===spec.filename&&v.label===spec.label&&v.mime==='image/webp');if(!item||typeof item.base64!=='string'||item.base64.length>1800000)throw Error('В комплекте нет '+spec.label);const bytes=Uint8Array.from(atob(item.base64),c=>c.charCodeAt(0));const image=new File([bytes],spec.filename,{type:'image/webp'});const size=await st.inspect(image);if(size.width!==1024||size.height!==1920)throw Error('Неверное разрешение '+spec.label);prepared.push({spec,image});}for(const {spec,image} of prepared){const r=data.characters.irel;const src=(spec===irelSpecs[0]?standardIrelId():r?.poses.find(s=>r.labels[s]?.toLowerCase()===spec.label.toLowerCase()&&!!source(s)))||spec.key;await st.set(src,image);registerIrelPose(spec,src);}if(!save())throw Error('Не удалось сохранить список поз');selected='irel';selectedPose=standardIrelId();notifyLibrary();}
function pickIrelPair(){const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.style.cssText='position:fixed;left:-10000px;top:0';document.body.append(input);input.onchange=async()=>{const file=input.files[0];input.remove();if(file)try{await installIrelPair(file);}catch(e){alert(e.message||'Не удалось восстановить позы');}};input.oncancel=()=>input.remove();input.click();}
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
#algar-character-manager .acm-control{display:grid;grid-template-columns:78px minmax(0,1fr) 44px;align-items:center;gap:5px}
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
function open(container,characters){host=container;provider=characters;host.hidden=false;draw();recoverIrel().then(()=>{if(host===container&&!host.hidden&&host.querySelector('#algar-character-manager'))draw();}).catch(e=>console.warn('Irel recovery:',e));}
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
 const title=el('div','acm-title');title.append(el('strong','',current.name),button('+ Добавить позу / эмоцию',()=>addPose(prompt('Подпись позы / эмоции'))),button('Загрузить стандартную',()=>addPose('Стандартная',true)));card.append(title);
 const poses=el('div','acm-poses');for(const src of current.poses){const b=button(label(current.id,src),()=>{selectedPose=src;draw();});if(src===current.poses[0]){b.title='Первая поза — эталон для сравнения';b.textContent='☆ '+b.textContent;}b.setAttribute('aria-pressed',String(src===selectedPose));poses.append(b);}card.append(poses);
 if(!selectedPose){card.append(el('p','acm-empty','Загрузите изображение персонажа с прозрачным фоном.'));return;}
 const id=current.id,src=selectedPose,settings=cleanCalibration(calibration(id,src));
 const stage=el('div','acm-preview'),img=el('img'),mask=el('div','acm-active-pose');const comparisons=comparisonControls(stage,chars,id);img.alt='';img.decoding='async';preview(img,src);mask.append(img);stage.append(mask);
 // The first listed pose is a read-only visual reference in this graphics pack.
 const referenceSrc=current.poses[0];if(referenceSrc&&referenceSrc!==src){const ghost=el('div','acm-reference-pose'),referenceImage=el('img');ghost.setAttribute('aria-hidden','true');ghost.style.clipPath=cutMask();referenceImage.alt='';referenceImage.decoding='async';preview(referenceImage,referenceSrc);referenceImage.style.transform=transform(id,referenceSrc);ghost.append(referenceImage);stage.append(ghost);}
 const grid=el('div','acm-grid');for(const h of [0,20,40,60,80,100,120,140,160,170,180,190,200,210,220]){const line=el('div','acm-line');line.style.top=((1-h/heightGrid.referenceMax)*100)+'%';if(h===0)line.style.top='calc(100% - 1px)';if(h>=160&&h<=200){line.append(el('span','',h+' см'));line.style.borderColor='#c9e6ef99';}grid.append(line);}grid.append(el('div','acm-axis'));stage.append(grid);const cutLine=el('div','acm-cut');cutLine.append(el('span','','Общая нижняя граница'));stage.append(cutLine);
 const caption=el('div','acm-caption',label(id,src));card.append(comparisons,stage,caption);if(referenceSrc&&referenceSrc!==src){const hint=el('small','','Эталон: '+label(id,referenceSrc)+' · 10%');hint.style.textAlign='center';card.append(hint);}
 const labelRow=el('div','acm-label'),labelInput=el('input');labelInput.type='text';labelInput.maxLength=100;labelInput.value=label(id,src);labelInput.setAttribute('aria-label','Подпись позы / эмоции');const saveLabel=()=>{const v=labelInput.value.trim();if(!v)return;record(id).labels[src]=v;if(save())draw();};labelRow.append(labelInput,button('✓',saveLabel));labelInput.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();saveLabel();}};card.append(labelRow);
 const paint=()=>{img.style.transform='translate('+settings.x+'%,'+settings.y+'%) scale('+(settings.scale/100)+')';mask.style.clipPath=cutMask();};
 const commit=()=>{record(id).calibration[pack()+'|'+src]={...settings};save();};
 const controls={};for(const [key,name,min,max] of [['scale','Размер',25,200],['x','Влево / вправо',-50,50],['y','Вверх / вниз',-50,50]]){const row=el('div','acm-control'),input=el('input'),out=el('output');input.type='range';input.min=min;input.max=max;input.step=1;input.value=settings[key];input.setAttribute('aria-label',name);out.textContent=settings[key]+'%';controls[key]=[input,out];input.oninput=()=>{settings[key]=Number(input.value);out.textContent=settings[key]+'%';paint();};input.onchange=commit;row.append(el('span','',name),input,out);card.append(row);}
 const sync=()=>{for(const k of Object.keys(controls)){controls[k][0].value=settings[k];controls[k][1].textContent=settings[k]+'%';}paint();};

 let drag=null;stage.onpointerdown=e=>{e.preventDefault();stage.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,bx:settings.x,by:settings.y};};stage.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const r=stage.getBoundingClientRect();settings.x=clamp(Math.round(drag.bx+(e.clientX-drag.x)*100/r.width),-50,50,0);settings.y=clamp(Math.round(drag.by+(e.clientY-drag.y)*100/r.height),-50,50,0);sync();};stage.onpointerup=stage.onpointercancel=e=>{if(drag?.id===e.pointerId){drag=null;commit();}};
 card.append(button('Сбросить положение и размер',()=>{Object.assign(settings,defaults);sync();commit();}));card.append(el('small','','Размер и положение сохраняются отдельно для каждой позы. Первая поза накладывается поверх остальных с непрозрачностью 10% и не изменяется при редактировании. Общая сетка и нижняя граница остаются одинаковыми.'));paint();
}
window.algarCharacterManager={open,merge,label,calibration,transform,source,isCustom,validPose,exportData,importData,heightGrid,dialogueFrame,cutMask,snapFloor,standardIrelSource,showStandardIrel};
store()?.ready.then(()=>recoverIrel()).catch(e=>console.warn('Irel recovery:',e));
})();