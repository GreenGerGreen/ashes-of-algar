(()=>{'use strict';
const api=()=>window.algarSceneNavigatorAPI,root=document.getElementById('prologue');if(!root)return;
const key='algar.beta.navigator.v1';let db;try{db=JSON.parse(localStorage.getItem(key))}catch{}if(!db?.sheets?.length)db={sheets:[{name:'Лист 1',group:'',zoom:1,tiles:[]}],catalog:{},index:0};db.catalog||={};let source=null,searchText='',selectedScene='';const past=[],future=[];let restoring=false;
const project=(withCharacters=true)=>({format:'algar-beta-project-v1',navigator:JSON.parse(JSON.stringify(db)),editor:api().exportData(),colors:localStorage.getItem('algar.beta.dialogueColors'),graphicsPacks:window.algarBetaBackgrounds?.packs()||[],...(withCharacters?{characterLibrary:window.algarCharacterManager?.exportData()}: {})});
function trimHistory(list){let chars=0;for(let i=list.length-1;i>=0;i--){chars+=list[i].length;if(i<list.length-1&&(chars>4000000||list.length-i>20)){list.splice(0,i+1);break;}}}
function remember(){if(restoring)return;const raw=JSON.stringify(project(false));if(past[past.length-1]!==raw)past.push(raw);trimHistory(past);future.length=0;}
function restore(p){restoring=true;try{db=normalizeVestibule(p.navigator);api().importData(p.editor);if(p.characterLibrary!==undefined)window.algarCharacterManager?.importData(p.characterLibrary);if(Array.isArray(p.graphicsPacks))window.algarBetaBackgrounds?.restorePacks(p.graphicsPacks);if(p.colors!==null&&p.colors!==undefined)localStorage.setItem('algar.beta.dialogueColors',p.colors);source=null;save();window.dispatchEvent(new Event('algar:scene-catalog-change'));if(!panel.hidden)draw();}finally{restoring=false;}}
function history(from,to){if(!from.length)return;to.push(JSON.stringify(project(false)));trimHistory(to);restore(JSON.parse(from.pop()));}
function exportProject(){const url=URL.createObjectURL(new Blob([JSON.stringify(project(),null,2)],{type:'application/json'})),a=el('a');a.href=url;a.download='algar-beta-project.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);}
function validProject(p){return p?.format==='algar-beta-project-v1'&&p.editor&&typeof p.editor==='object'&&!Array.isArray(p.editor)&&Array.isArray(p.navigator?.sheets)&&p.navigator.sheets.length>0&&p.navigator.sheets.length<=200&&p.navigator.sheets.every(s=>typeof s.name==='string'&&Array.isArray(s.tiles)&&s.tiles.length<=2000&&s.tiles.every(t=>typeof t.id==='string'&&Number.isFinite(t.x)&&Number.isFinite(t.y))&&Number.isFinite(s.zoom)&&s.zoom>=.35&&s.zoom<=2&&(!s.links||Array.isArray(s.links)))&&p.navigator.catalog&&typeof p.navigator.catalog==='object';}
function importProject(){const i=el('input');i.type='file';i.accept='.json,application/json';i.onchange=async()=>{try{const f=i.files[0];if(!f||f.size>15000000)throw Error('file');const p=JSON.parse(await f.text());if(!validProject(p))throw Error('format');if(!confirm('Заменить текущий проект содержимым файла?'))return;remember();restore(p);}catch(err){alert('Не удалось импортировать проект');}};i.click();}
const save=()=>localStorage.setItem(key,JSON.stringify(db)),el=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
const panel=el('section');panel.hidden=true;panel.style.cssText='position:absolute;inset:3%;z-index:11000;background:#211b16;color:#f4d8a4;border:1px solid #b98b52;display:none;flex-direction:column;padding:8px;gap:6px;';root.append(panel);panel.id='algar-scene-navigator';const style=document.createElement('style');style.textContent='#algar-scene-navigator :is(button,input,select,textarea,option,optgroup){color:#111!important;background:#fff!important;-webkit-text-fill-color:#111!important}#algar-scene-navigator button *{color:#111!important;-webkit-text-fill-color:#111!important}#algar-scene-navigator input::placeholder,#algar-scene-navigator textarea::placeholder{color:#555!important;-webkit-text-fill-color:#555!important;opacity:1}#algar-scene-navigator input[type=range]{background:transparent!important}';style.textContent+='@keyframes ae-nav-gold{50%{box-shadow:0 0 15px 5px #f4c76b}}@keyframes ae-nav-purple{50%{box-shadow:0 0 16px 5px #c46aff}}.ae-nav-new{animation:ae-nav-gold 1s infinite}.ae-nav-source{animation:ae-nav-purple .8s infinite;border-color:#c46aff!important}';document.head.append(style);
for(const event of ['pointerdown','click','keydown'])panel.addEventListener(event,e=>e.stopPropagation());
const button=(t,fn)=>{const b=el('button',t);b.type='button';b.onclick=fn;return b;};
const vestibuleId='story:floor:vestibule';
const vestibuleIds=new Set(['vestibule','regCrystal','regGeneral','checkpoint',vestibuleId,'story:floor:regCrystal','story:floor:regGeneral','story:floor:checkpoint']);
const canonical=id=>vestibuleIds.has(id)?vestibuleId:id;
function isVestibuleRow(row){return row&&vestibuleIds.has(row.id);}
function normalizeVestibule(project){
 const catalog=project.catalog||{},rows=Object.values(catalog).filter(isVestibuleRow);
 const primary=catalog[vestibuleId]||rows.find(x=>x.id===vestibuleId)||rows.find(x=>x.id==='vestibule')||{};
 for(const [k,v] of Object.entries(catalog))if(isVestibuleRow(v))delete catalog[k];
 catalog[vestibuleId]={...primary,id:vestibuleId,key:vestibuleId,name:'Вестибюль',bg:primary.bg||'assets/locations/committee-vestibule.webp',backgroundKey:'native:room:vestibule:assets/locations/committee-vestibule.webp'};
 for(const sheet of project.sheets){
  let kept=false;const tiles=[];
  for(const t of sheet.tiles){
   const members=t.members||[t.id],has=members.some(id=>vestibuleIds.has(id));
   if(!has){tiles.push(t);continue;}
   const other=members.filter(id=>!vestibuleIds.has(id));
   if(!kept){tiles.push({...t,id:vestibuleId,group:'Вестибюль',members:[vestibuleId],page:0,selected:vestibuleId});kept=true;}
   if(other.length){const id=other.includes(t.id)?t.id:other[0];tiles.push({...t,id,members:other,selected:other.includes(t.selected)?t.selected:id,page:0,x:t.x+170});}
  }
  sheet.tiles=tiles;
  const seen=new Map();for(const link of sheet.links||[]){const from=canonical(link.from),to=canonical(link.to);if(from===to&&(vestibuleIds.has(link.from)||vestibuleIds.has(link.to)))continue;const k=JSON.stringify([from,to]);const updated={...link,from,to};if(!seen.has(k)||(!seen.get(k).userCreated&&link.userCreated))seen.set(k,updated);}sheet.links=[...seen.values()];
 }
 project.catalog=catalog;return project;
}
// Stable identity and reversible scene deletion, shared by navigator and publication.
const roomStory={vestibule:'story:floor:vestibule',waiting:'story:floor:waiting',common:'story:floor:common',receptionLeft:'story:floor:receptionLeft',receptionRight:'story:floor:receptionRight',department:'story:hall',guard:'story:guard',admin:'story:admin',directorate:'story:beta-corridor',keltdoor:'story:beta-kelt-door',office:'story:beta-office'};
function sceneId(id){const k=canonical(id);return Object.hasOwn(roomStory,k)?roomStory[k]:k;}
// Store membership by canonical scene ID so renaming never breaks a route.
const loose='Без группы',defaults=['ККМН-2','Сюжетные состояния','Новые сцены','Тестовые сцены'];
let filterGroup='';
function folders(){
 if(!db.folders)db.folders={names:[...defaults],members:{},titles:{},base:{}};
 return db.folders;
}
function groupFor(id){
 const f=folders(),k=sceneId(id);
 const base=k.startsWith('custom:interaction-test')?defaults[3]:k.startsWith('custom:')?defaults[2]:k.startsWith('story:')&&!Object.values(roomStory).includes(k)&&!k.startsWith('story:floor:')?defaults[1]:k.startsWith('runtime:')?loose:defaults[0];
 return f.members[k]||f.base[base]||base;
}
function titleFor(id){const k=sceneId(id),titles=folders().titles;return Object.hasOwn(titles,k)?titles[k]:'';}
function groupSelect(value,label,all=false){
 const sel=el('select');sel.setAttribute('aria-label',label);
 if(all)sel.add(new Option('Все группы',''));
 for(const name of [...folders().names,loose])sel.add(new Option(name,name));
 sel.value=value;return sel;
}
function groupName(old=''){
 const name=prompt('Название группы сцен',old)?.trim();
 if(!name||name===old)return;
 if(name.length>80||[...folders().names,loose].includes(name)){alert('Выберите уникальное название до 80 символов.');return;}
 return name;
}
function editGroup(action){
 const old=filterGroup;
 if(action!=='new'&&(!old||old===loose))return;
 const remove=action==='delete',name=remove?loose:groupName(action==='new'?'':old);
 if(!name||remove&&!confirm('Удалить группу «'+old+'»? Все её сцены останутся в разделе «Без группы».'))return;
 remember();const f=folders();
 if(action==='new')f.names.push(name);
 else{
  f.names=f.names.flatMap(n=>n!==old?[n]:remove?[]:[name]);
  for(const base of defaults)if((f.base[base]||base)===old)f.base[base]=name;
  for(const [id,g] of Object.entries(f.members))if(g===old)f.members[id]=name;
 }
 filterGroup=name;filterText='';sceneChanged();
}
function renameScene(row){
 const name=prompt('Название сцены',row.name)?.trim();
 if(!name||name===row.name)return;
 if(name.length>100){alert('Название должно быть не длиннее 100 символов.');return;}
 remember();setTitle(row.id,name);sceneChanged();
}
function setTitle(id,name){
 if(!id)return;
 const k=sceneId(id);
 if(name)folders().titles[k]=name;else delete folders().titles[k];
 if(k.startsWith('custom:'))api().renameCustom(k,name);
 save();
}
function chooseGroup(row,done){
 const modal=el('dialog'),form=el('form'),field=el('input'),error=el('small');
 modal.id='algar-scene-group';modal.setAttribute('aria-label',row?'Переместить сцену':'Создать сцену');
 form.append(el('strong',row?'Переместить «'+row.name+'»':'Создать сцену'));
 if(!row){field.placeholder='Название сцены (необязательно)';field.maxLength=100;field.setAttribute('aria-label','Название новой сцены');form.append(field);}
 const pick=groupSelect(row?groupFor(row.id):groupFor(currentSceneId()||'custom:new'),'Группа сцен');
 const newName=el('input');newName.hidden=true;newName.maxLength=80;newName.placeholder='Название новой группы';
 pick.add(new Option('+ Создать группу',''));pick.onchange=()=>{newName.hidden=!!pick.value;error.textContent='';if(!pick.value)newName.focus();};
 const ok=el('button',row?'Переместить':'Создать');ok.type='submit';
 form.append(el('label','Группа сцен'),pick,newName,error,ok,button('Отмена',()=>modal.close()));
 form.onsubmit=ev=>{
  ev.preventDefault();const group=pick.value||newName.value.trim();
  if(!pick.value&&(!group||[...folders().names,loose].includes(group))){error.textContent='Введите новое уникальное название группы.';return;}
  remember();if(!pick.value)folders().names.push(group);
  const id=row?row.id:api().createScene();
  folders().members[sceneId(id)]=group;
  if(!row&&field.value.trim())setTitle(id,field.value.trim());
  modal.close();if(row){filterGroup=group;filterText='';}
  done?.(id);sceneChanged();
 };
 modal.append(form);(document.fullscreenElement||document.body).append(modal);
 modal.onclose=()=>modal.remove();
 for(const event of ['pointerdown','click','keydown'])modal.addEventListener(event,e=>e.stopPropagation());
 modal.showModal();
}
function trash(){if(!db.sceneTrash||typeof db.sceneTrash!=='object'||Array.isArray(db.sceneTrash))db.sceneTrash={};return db.sceneTrash;}
function archived(id){return typeof id==='string'&&Object.hasOwn(trash(),sceneId(id));}
function allScenes(){
 const map=new Map();
 for(const row of window.algarNavigatorStory||[])map.set(sceneId(row.id),{...row,id:sceneId(row.id),key:row.id,type:'story'});
 for(const row of api()?.allRoutes?.()||api()?.routes()||[]){const id=sceneId(row.id);if(!map.has(id))map.set(id,{id,key:id,name:row.label||id,status:row.state,type:id.startsWith('custom:')?'custom':'room'});}
 for(const row of Object.values(db.catalog||{})){if(!row||typeof row.id!=='string')continue;const id=sceneId(row.id),prior=map.get(id);map.set(id,{...row,...prior,id,key:prior?.key||row.key||id,bg:prior?.bg||row.bg,backgroundKey:row.backgroundKey||prior?.backgroundKey,name:prior?.name||row.name||id,type:prior?.type||'record'});}
 for(const row of api()?.customScenes()||[])map.set(row.id,{...row,type:'custom'});
 for(const [id,row] of Object.entries(trash()))if(row&&typeof row==='object'&&!map.has(id))map.set(id,{...row,id,key:row.key||id,type:row.type||'record'});
 // A dedicated close-up must not inherit the published administrative-hall background.
 for(const id of ['story:admin-deputy','runtime:13:admin|admin-door-locked']){const row=map.get(id);if(row)map.set(id,{...row,bg:'assets/locations/directorate-door-close.webp',backgroundKey:'native:assets/locations/directorate-door-close.webp'});}
 return Array.from(map.values(),row=>({...row,name:titleFor(row.id)||row.name}));
}
function locationOf(row,rows,seen=new Set()){
 if(!row)return '';if(seen.has(row.id))return row.id;seen.add(row.id);
 const id=sceneId(row.id);
 if(row.location&&row.location!==id){const parent=rows.find(x=>x.id===sceneId(row.location));return parent?locationOf(parent,rows,seen):sceneId(row.location);}
 if(['story:entry','story:dark','story:room','story:seated','story:switch-dark','story:switch-ready','story:switch-lit','story:repeat-dark','story:repeat-lit'].includes(id))return 'Комната допроса';
 const known=stackId(id);
 if(known!==id)return known==='Пост без охранника'?'Пост охраны':known;
 if((row.type==='custom'||row.type==='record')&&row.bg){const parent=rows.find(x=>x.type==='story'&&x.bg===row.bg);if(parent)return locationOf(parent,rows,seen);}
 if(row.type==='custom'&&row.name){const parent=rows.find(x=>x.id!==id&&x.type!=='custom'&&x.name===row.name);if(parent)return locationOf(parent,rows,seen);}
 return id;
}
function currentSceneId(){const a=api();if(!a||root.hidden)return '';const s=a.current(),checkpoint=a.checkpoint();if(checkpoint)return sceneId(checkpoint);if(s.id.startsWith('custom:'))return s.id;if(['committee','committee-locked','committee-unrendered'].includes(s.mode)&&s.room)return sceneId(s.room);
 const modes={guard:'story:guard',hall:'story:hall',admin:'story:admin',katrin:'story:katrin','guard-repeat':'story:guard-repeat','note-reading':'story:note-reading','note-reaction':'story:note-reaction','beta-access':'story:beta-access','beta-door-open':'story:beta-unlock','beta-corridor':'story:beta-corridor','beta-kelt-door':'story:beta-kelt-door','beta-knock':'story:beta-knock','beta-office-end':'story:beta-office-end',seated:'story:seated'};
 if(Object.hasOwn(modes,s.mode))return modes[s.mode];return 'runtime:'+s.id+'|'+s.mode;
}
function activeRows(){return allScenes().filter(x=>!archived(x.id));}
function physicalId(id){id=sceneId(id);if(id.startsWith('custom:variant-')){const row=api()?.customScenes?.().find(x=>x.id===id);if(row?.variantOf&&row.variantOf!==id&&!row.variantOf.startsWith('custom:variant-'))return physicalId(row.variantOf);}if(!id.startsWith('story:'))return id;const groups={'Пост охраны':'story:guard','Пост без охранника':'story:guard','Холл следственного отдела':'story:hall','Административный корпус':'story:admin','Секретариат — Катрин':'story:katrin','Дверь кабинета Кельта':'story:beta-kelt-door','Кабинет Вэрана':'story:beta-office','Переключатель света':'story:room'};if(['story:entry','story:dark','story:seated'].includes(id))return 'story:room';return groups[stackId(id)]||id;}
function groupTiles(sheet,rows){
 const seen=new Map();for(const t of sheet.tiles){for(const raw of t.members||[t.id]){const id=physicalId(raw);if(!seen.has(id))seen.set(id,{...t,id,selected:id,members:[id],group:id,page:0});}}sheet.tiles=[...seen.values()];
}
function sceneChanged(){source=null;save();window.dispatchEvent(new Event('algar:scene-catalog-change'));if(!panel.hidden)draw();}
function archiveScene(id){id=sceneId(id);if(!id||archived(id))return false;const row=allScenes().find(x=>x.id===id)||{id,key:id,name:id,type:'record'};const incoming=(api().configuredLinks?.()||[]).filter(l=>sceneId(l.to)===id);const note=row.type==='story'?'\nСюжетный код сохраняется: штатная последовательность истории не переписывается.':'';
 if(!confirm('Переместить сцену «'+row.name+'» в корзину? Она исчезнет из каталога, листов и доступных переходов.'+note+'\nНастроенных входящих стрелок: '+incoming.length))return false;
 remember();Object.defineProperty(trash(),id,{value:{id,key:row.key||id,name:row.name,bg:row.bg,type:row.type,location:row.location,deletedAt:new Date().toISOString()},writable:true,enumerable:true,configurable:true});sceneChanged();return true;
}
function restoreSceneFromTrash(id){id=sceneId(id);if(!archived(id))return;remember();delete trash()[id];sceneChanged();}
function capture(){const a=api();if(!a||root.hidden||a.current().busy||['committee-locked','committee-unrendered'].includes(a.current().mode))return;const id=currentSceneId();if(!id||archived(id)||id.startsWith('custom:'))return;const s=a.current(),existing=(window.algarNavigatorStory||[]).find(x=>x.id===id),k=id;const next={...existing,id,key:existing?.id||a.checkpoint()||s.id+'|'+s.mode,name:existing?.name||a.allRoutes?.().find(x=>sceneId(x.id)===id)?.label||s.room||s.id+' · '+s.mode,bg:existing?.bg||a.background(),backgroundKey:window.algarBetaBackgrounds?.currentKey()};if(JSON.stringify(db.catalog[k])!==JSON.stringify(next)){db.catalog[k]=next;save();}}
function seed(){if(db.seed157)return;const rows=window.algarNavigatorStory||[];if(!rows.length)return;const sheet=db.sheets[0];for(const row of rows){db.catalog[row.id]={...row,key:null};if(!sheet.tiles.some(t=>t.id===row.id)){const i=rows.filter(x=>x.section===row.section).indexOf(row);sheet.tiles.push({id:row.id,x:20+i%7*190,y:20+row.section*440+Math.floor(i/7)*155,page:0});}}const chains=[['arrival','guard','guard-talk','guard-denial','hall','admin','katrin','beta-katrin-continue','beta-call','beta-call-reply','beta-handover','beta-access','beta-unlock','beta-corridor','beta-kelt-door','beta-knock','beta-office','beta-kelt-refusal','beta-kelt-support','beta-kelt-final','beta-office-end'],['hall','floor:common','floor:waiting','floor:vestibule'],['floor:waiting','floor:receptionLeft'],['floor:waiting','floor:receptionRight'],['empty-guard','note-reading','note-reaction','note-returned','journal'],['door','entry','dark','room','switch-dark','switch-ready','switch-lit','seated'],['switch-lit','repeat-dark','repeat-lit']];sheet.links||=[];for(const chain of chains)for(let i=1;i<chain.length;i++){const from='story:'+chain[i-1],to='story:'+chain[i];if(!sheet.links.some(l=>l.from===from&&l.to===to))sheet.links.push({from,to});}db.seed157=true;save();}
function stackId(id){const groups=[['Пост охраны','arrival','guard','inspect-alan','note-blocked','guard-talk','guard-denial','guard-repeat','inspect-crest'],['Холл следственного отдела','hall-before','hall-common','hall-exit','hall-admin-blocked','hall'],['Административный корпус','admin','admin-deputy','admin-registration','admin-records','beta-access','beta-unlock'],['Секретариат — Катрин','katrin','beta-katrin-continue','beta-call','beta-call-reply','beta-handover'],['Дверь кабинета Кельта','beta-kelt-door','beta-knock'],['Кабинет Вэрана','beta-office','beta-kelt-refusal','beta-kelt-support','beta-kelt-final','beta-office-end'],['Пост без охранника','empty-guard','note-reading','note-reaction','note-returned'],['Переключатель света','switch-dark','switch-ready','switch-lit','repeat-dark','repeat-lit']];for(const [name,...ids] of groups)if(ids.some(x=>'story:'+x===id))return name;return id;}
function migrate(){if(db.stack159)return;for(const sheet of db.sheets){const seen=new Map();for(const t of sheet.tiles){const g=stackId(t.id);if(!seen.has(g)){seen.set(g,{...t,group:g,members:[t.id]});}else seen.get(g).members.push(t.id);}sheet.tiles=[...seen.values()];}db.stack159=true;save();}
function draw(){seed();db.stack159=true;const rows=allScenes();for(const sh of db.sheets)groupTiles(sh,rows);save();for(const sh of db.sheets)for(const link of sh.links||[]){if(link.elementId||link.migrated162||!link.userCreated||archived(link.from)||archived(link.to))continue;if(link.from.startsWith('story:')||link.from.startsWith('custom:')){link.sourceKey=link.from;link.elementId=api().connect(link.from,link.to);}link.migrated162=true;}const actual=api().configuredLinks?.()||[];const native=api().nativeLinks?.()||[];for(const sh of db.sheets){const ids=new Set(sh.tiles.map(t=>sceneId(t.id)));sh.links=(sh.links||[]).filter(l=>!l.configured&&!l.elementId&&!l.native);for(const a of actual){const from=physicalId(a.from),to=physicalId(a.to);if(from!==to&&ids.has(from)&&ids.has(to))sh.links.push({...a,from,to});}for(const a of native){const from=physicalId(a.from),to=physicalId(a.to);if(from!==to&&ids.has(from)&&ids.has(to)&&!sh.links.some(l=>l.from===from&&l.to===to))sh.links.push({...a,from,to});}}save();panel.replaceChildren();const sheet=db.sheets[db.index]||db.sheets[0];const bar=el('div');bar.style.cssText='display:flex;gap:5px;flex-wrap:wrap;align-items:center';panel.append(bar);const close=button('×',()=>{source=null;panel.hidden=true;panel.style.display='none';});close.setAttribute('aria-label','Закрыть навигатор сцен');close.style.cssText='position:absolute;right:8px;top:6px;z-index:2;font-size:24px;line-height:1;padding:3px 8px';panel.append(close);bar.style.paddingRight='40px';bar.append(el('strong','Навигатор сцен'),el('small','Одна плитка — локация · вариации справа'),button('↶',()=>history(past,future)),button('↷',()=>history(future,past)),button('Экспорт проекта',exportProject),button('Импорт проекта',importProject),button('GitHub · Публикация',()=>window.algarBetaPublication.open(panel)),button('Управление сценами · группы, имена',()=>openCatalog()),button('Корзина сцен',()=>openCatalog(true)));
const sel=el('select');db.sheets.forEach((s,i)=>sel.add(new Option((s.group?s.group+' / ':'')+s.name,i)));sel.value=db.index;sel.onchange=()=>{db.index=+sel.value;source=null;save();draw()};bar.append(sel,button('+ Лист',()=>{const name=prompt('Название листа');if(!name)return;remember();db.sheets.push({name,group:'',zoom:1,tiles:[]});db.index=db.sheets.length-1;save();draw()}),button('Название',()=>{const n=prompt('Название листа',sheet.name);if(n){remember();sheet.name=n;save();draw()}}),button('Группа',()=>{const n=prompt('Название группы',sheet.group);if(n!==null){remember();sheet.group=n;save();draw()}}));
const zoom=el('input');zoom.type='range';zoom.min=.35;zoom.max=2;zoom.step=.05;zoom.value=sheet.zoom;bar.append(el('span','Масштаб'),zoom);
const allActive=activeRows();const catalog=Object.fromEntries(allActive.filter(x=>physicalId(x.id)===x.id).map(x=>[x.id,x]));const pick=el('select');for(const row of Object.values(catalog))pick.add(new Option(row.name,row.id));bar.append(button('+ Новая сцена',()=>chooseGroup(null,id=>sheet.tiles.push({id,x:40,y:40,fresh:true,members:[id]}))),pick,button('Добавить сцену',()=>{if(!pick.value||sheet.tiles.some(t=>(t.members||[t.id]).includes(pick.value)))return;remember();sheet.tiles.push({id:pick.value,x:20+sheet.tiles.length%4*170,y:20+Math.floor(sheet.tiles.length/4)*140,page:0,fresh:true,members:[pick.value]});save();draw()}));
const visibleTiles=()=>sheet.tiles.filter(t=>(t.members||[t.id]).some(id=>!archived(id)));
const search=el('input');search.placeholder='Поиск сцены';search.value=searchText;search.oninput=()=>{searchText=search.value;for(const opt of pick.options)opt.hidden=!opt.text.toLowerCase().includes(searchText.toLowerCase());const match=[...pick.options].find(o=>!o.hidden);if(match)pick.value=match.value;};bar.append(search,button('Найти',()=>{const t=sheet.tiles.find(t=>(t.members||[t.id]).includes(pick.value));if(!t){alert('Сцены нет на этом листе');return;}sheet.panX=viewport.clientWidth/2-(t.x+75)*sheet.zoom;sheet.panY=viewport.clientHeight/2-(t.y+65)*sheet.zoom;transform();save();}));
bar.append(button('Проверить связи',()=>{const ids=new Set(Object.values(catalog).map(x=>x.id)),links=(sheet.links||[]).filter(l=>!archived(l.from)&&!archived(l.to)),missing=links.filter(l=>!ids.has(l.from)||!ids.has(l.to)),visual=links.filter(l=>!l.elementId),isolated=visibleTiles().filter(t=>!(t.members||[t.id]).some(id=>links.some(l=>l.from===id||l.to===id)));const broken=(api().configuredLinks?.()||[]).filter(l=>!ids.has(sceneId(l.to))||catalog[sceneId(l.to)]?.status==='planned');const unassigned=(api().unassignedArrows?.()||[]).filter(l=>!archived(sceneId(l.from)));const report=el('section');report.style.cssText='position:absolute;inset:8%;z-index:10;background:#211b16;border:1px solid #bd975d;padding:12px;overflow:auto;display:flex;flex-direction:column;gap:8px';panel.append(report);report.append(button('Закрыть проверку',()=>report.remove()),el('strong','Диагностика переходов'),el('div','Недоступные назначения: '+broken.length+' · Ненастроенные стрелки: '+unassigned.length),el('small','Сюжетные линии без стрелок: '+visual.length+' · Изолированные плитки: '+isolated.length+' · Неизвестные узлы: '+missing.length));for(const l of [...broken,...unassigned]){const from=sceneId(l.from),to=l.to?sceneId(l.to):null;const row=el('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:6px;align-items:center;border-top:1px solid #806443;padding:6px';row.append(el('span',(catalog[from]?.name||from)+' → '+(to?(catalog[to]?.name||to):'Не назначено')),button('Открыть исходную сцену',()=>{if(api().editScene(from)){panel.hidden=true;panel.style.display='none';}else alert('Исходная сцена недоступна');}));report.append(row);}if(!broken.length&&!unassigned.length)report.append(el('p','В сохранённых пользовательских стрелках проблем не найдено. Это не проверка сюжетных событий.'));}),button('Заметка',()=>{const t=prompt('Текст заметки');if(!t)return;remember();(sheet.notes||=[]).push({text:t,x:(40-(sheet.panX||0))/sheet.zoom,y:(40-(sheet.panY||0))/sheet.zoom,color:'#51432b'});save();draw();}));
const workspace=el('div');workspace.style.cssText='display:flex;flex:1;min-height:0;gap:8px';panel.append(workspace);const sidebar=el('aside');sidebar.style.cssText='width:24%;min-width:120px;max-width:230px;overflow:auto;display:flex;flex-direction:column;gap:5px';workspace.append(sidebar);sidebar.append(el('strong','Группы и сцены'));const viewport=el('div');viewport.style.cssText='flex:1;overflow:hidden;min-height:0;background:#171410;position:relative;touch-action:none;cursor:grab';workspace.append(viewport);const settings=el('aside');settings.style.cssText='width:23%;min-width:115px;max-width:210px;overflow:auto;display:flex;flex-direction:column;gap:5px';workspace.append(settings);settings.append(el('strong','Выбранная сцена'),el('small','Выберите плитку на карте'));const board=el('div');board.style.cssText='position:absolute;left:0;top:0;width:1800px;height:2900px;transform-origin:0 0;';viewport.append(board);
sheet.panX=Number.isFinite(sheet.panX)?sheet.panX:0;sheet.panY=Number.isFinite(sheet.panY)?sheet.panY:0;
function transform(){board.style.transform='translate('+sheet.panX+'px,'+sheet.panY+'px) scale('+sheet.zoom+')';zoom.value=sheet.zoom;updateMini();}
const mini=el('canvas');mini.width=180;mini.height=110;mini.style.cssText='position:absolute;right:8px;bottom:8px;width:180px;height:110px;border:1px solid #bd975d;background:#211b16;z-index:5;touch-action:none';viewport.append(mini);
let bounds;function updateMini(){const ctx=mini.getContext('2d');const xs=visibleTiles().flatMap(t=>[t.x,t.x+150]),ys=visibleTiles().flatMap(t=>[t.y,t.y+175]);const x=Math.min(0,...xs),y=Math.min(0,...ys),w=Math.max(1,...xs)-x,h=Math.max(1,...ys)-y,k=Math.min(170/w,100/h);bounds={x,y,k};ctx.clearRect(0,0,180,110);ctx.fillStyle='#b18b52';for(const t of visibleTiles())ctx.fillRect(5+(t.x-x)*k,5+(t.y-y)*k,Math.max(2,150*k),Math.max(2,175*k));ctx.strokeStyle='#fff0c8';ctx.strokeRect(5+(-sheet.panX/sheet.zoom-x)*k,5+(-sheet.panY/sheet.zoom-y)*k,viewport.clientWidth/sheet.zoom*k,viewport.clientHeight/sheet.zoom*k);}
mini.onpointerdown=e=>{e.stopPropagation();mini.setPointerCapture(e.pointerId);miniMove(e);};mini.onpointermove=e=>{if(mini.hasPointerCapture(e.pointerId))miniMove(e);};function miniMove(e){const rect=mini.getBoundingClientRect(),{x,y,k}=bounds;sheet.panX=viewport.clientWidth/2-(x+((e.clientX-rect.left)*180/rect.width-5)/k)*sheet.zoom;sheet.panY=viewport.clientHeight/2-(y+((e.clientY-rect.top)*110/rect.height-5)/k)*sheet.zoom;transform();save();}transform();
for(const g of [...new Set(Object.values(catalog).map(r=>groupFor(r.id)))]){const details=el('details');details.open=true;details.append(el('summary',g));for(const r of Object.values(catalog).filter(r=>groupFor(r.id)===g)){const b=button(r.name,()=>{let t=sheet.tiles.find(t=>t.id===r.id);if(!t){remember();t={id:r.id,members:[r.id],x:20+sheet.tiles.length%5*190,y:20+Math.floor(sheet.tiles.length/5)*240};sheet.tiles.push(t);save();draw();return;}sheet.panX=viewport.clientWidth/2-(t.x+75)*sheet.zoom;sheet.panY=viewport.clientHeight/2-(t.y+80)*sheet.zoom;selectedScene=r.id;save();draw();});b.style.cssText='display:block;width:100%;text-align:left;margin:3px 0;white-space:normal';details.append(b);}sidebar.append(details);}
function scaleAt(z,x,y){const old=sheet.zoom;z=Math.max(.35,Math.min(2,z));sheet.panX=x-(x-sheet.panX)*z/old;sheet.panY=y-(y-sheet.panY)*z/old;sheet.zoom=z;transform();}
zoom.oninput=()=>{scaleAt(+zoom.value,viewport.clientWidth/2,viewport.clientHeight/2);lines();save()};
const fingers=new Map();let gesture=null;
function resetGesture(){const a=[...fingers.values()];gesture=a.length>=2?{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}:a.length?{x:a[0].x,y:a[0].y}:null;}
viewport.addEventListener('pointerdown',e=>{if(e.target.closest('article,button,input,select'))return;const rect=viewport.getBoundingClientRect();fingers.set(e.pointerId,{x:e.clientX-rect.left,y:e.clientY-rect.top});viewport.setPointerCapture(e.pointerId);resetGesture();viewport.style.cursor='grabbing';e.preventDefault();});
viewport.addEventListener('pointermove',e=>{if(!fingers.has(e.pointerId)||!gesture)return;const rect=viewport.getBoundingClientRect();fingers.set(e.pointerId,{x:e.clientX-rect.left,y:e.clientY-rect.top});const a=[...fingers.values()];if(a.length>=2){const x=(a[0].x+a[1].x)/2,y=(a[0].y+a[1].y)/2,d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(gesture.d>0)scaleAt(sheet.zoom*d/gesture.d,gesture.x,gesture.y);sheet.panX+=x-gesture.x;sheet.panY+=y-gesture.y;}else{sheet.panX+=a[0].x-gesture.x;sheet.panY+=a[0].y-gesture.y;}resetGesture();transform();});
for(const event of ['pointerup','pointercancel','lostpointercapture'])viewport.addEventListener(event,e=>{if(!fingers.delete(e.pointerId))return;resetGesture();if(!fingers.size){viewport.style.cursor='grab';lines();save();}});
viewport.addEventListener('wheel',e=>{e.preventDefault();const rect=viewport.getBoundingClientRect();if(e.ctrlKey||e.metaKey)scaleAt(sheet.zoom*Math.exp(-e.deltaY*.002),e.clientX-rect.left,e.clientY-rect.top);else{sheet.panX-=e.deltaX;sheet.panY-=e.deltaY;transform();}lines();save();},{passive:false});
bar.append(button('К началу',()=>{sheet.panX=0;sheet.panY=0;transform();save()}));
const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('width','1800');svg.setAttribute('height','2900');svg.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:visible';board.append(svg);
const cuts=el('div');cuts.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:3;overflow:visible';board.append(cuts);
function lines(){updateMini();svg.replaceChildren();cuts.replaceChildren();const used=[],paths=[];for(const link of sheet.links||[]){if(archived(link.from)||archived(link.to))continue;const a=visibleTiles().find(t=>(t.members||[t.id]).includes(link.from)),b=visibleTiles().find(t=>(t.members||[t.id]).includes(link.to));if(!a||!b||a===b)continue;const p=document.createElementNS(ns,'path');p.setAttribute('d','M'+(a.x+150)+' '+(a.y+55)+' C'+(a.x+190)+' '+(a.y+55)+' '+(b.x-40)+' '+(b.y+55)+' '+b.x+' '+(b.y+55));p.setAttribute('fill','none');p.setAttribute('stroke',({normal:'#e8bd78',condition:'#b078df',dialogue:'#5799d9',action:'#62a77b',locked:'#d65e5e',planned:'#999999'})[link.type]||'#e8bd78');if(['locked','planned'].includes(link.type))p.setAttribute('stroke-dasharray','5 4');p.setAttribute('stroke-width','2');if(!link.elementId&&!link.native)p.setAttribute('stroke-dasharray','5 4');p.setAttribute('opacity',link.elementId||link.native?'1':'.55');svg.append(p);paths.push({link,p});}
const radius=15/sheet.zoom,gap=radius*4+5/sheet.zoom;const free=(x,y)=>used.every(q=>Math.hypot(q.x-x,q.y-y)>=gap)&&visibleTiles().every(t=>x<t.x-radius||x>t.x+150+radius||y<t.y-radius*3||y>t.y+175+radius);
for(const {link,p} of paths){const length=p.getTotalLength(),mid=p.getPointAtLength(length/2);let pos=null;for(let i=0;i<=20&&!pos;i++){for(const sign of i?[1,-1]:[0]){const q=p.getPointAtLength(length*Math.max(.08,Math.min(.92,.5+sign*i*.025)));if(free(q.x,q.y)){pos=q;break;}}}if(!pos){for(let ring=1;!pos;ring++){for(let k=0;k<16;k++){const a=k*Math.PI/8,x=mid.x+Math.cos(a)*ring*gap,y=mid.y+Math.sin(a)*ring*gap;if(free(x,y)){pos={x,y};break;}}}}used.push(pos);if(Math.hypot(pos.x-mid.x,pos.y-mid.y)>gap){const leader=document.createElementNS(ns,'path');leader.setAttribute('d','M'+mid.x+' '+mid.y+' L'+pos.x+' '+pos.y);leader.setAttribute('stroke','#b58b55');leader.setAttribute('stroke-dasharray','3 3');svg.append(leader);}
const b=button('×',()=>{if(!confirm(link.elementId?'Убрать назначение игровой стрелки?':'Убрать только визуальную связь?'))return;remember();if(link.sourceKey&&link.elementId)api().disconnect(link.sourceKey,link.elementId);sheet.links=sheet.links.filter(x=>x!==link);save();lines();});b.title='Разорвать связь';b.setAttribute('aria-label','Разорвать связь '+link.from+' → '+link.to);b.style.cssText='position:absolute;pointer-events:auto;touch-action:manipulation;left:'+pos.x+'px;top:'+pos.y+'px;width:'+radius*2+'px;height:'+radius*2+'px;transform:translate(-50%,-50%);border:1px solid #a87b45;border-radius:50%;padding:0;font-size:'+20/sheet.zoom+'px;line-height:1;z-index:4';cuts.append(b);const edit=button('⚙',()=>{const types=['normal','condition','dialogue','action','locked','planned'];const n=prompt('Тип нити: 1 обычная, 2 условная, 3 диалог, 4 действие, 5 закрытая, 6 план',String(Math.max(0,types.indexOf(link.type))+1));if(!n||!types[+n-1])return;remember();link.type=types[+n-1];save();lines();});edit.title='Тип связи (визуальная отметка)';edit.style.cssText=b.style.cssText+';top:'+(pos.y+radius*2)+'px;font-size:'+14/sheet.zoom+'px';cuts.append(edit);}}
for(const note of sheet.notes||[]){const box=el('article');box.style.cssText='position:absolute;left:'+note.x+'px;top:'+note.y+'px;width:150px;padding:8px;background:'+note.color+';white-space:pre-wrap;z-index:1';box.append(el('div',note.text),button('Править',()=>{const t=prompt('Заметка',note.text);if(t!==null){remember();note.text=t;save();draw();}}),button('Убрать',()=>{if(confirm('Точно убрать заметку?')){remember();sheet.notes=sheet.notes.filter(n=>n!==note);save();draw();}}));board.append(box);}for(const t of visibleTiles()){const variants=allActive.filter(x=>physicalId(x.id)===t.id).sort((a,b)=>Number(b.id===t.id)-Number(a.id===t.id));if(!variants.length)continue;const v=variants.find(x=>x.id===t.selected)||variants[(t.page||0)%variants.length];const card=el('article');card.style.cssText='position:absolute;width:150px;background:#392d20;border:1px solid #bd975d;border-radius:5px;padding:4px;box-sizing:border-box;left:'+t.x+'px;top:'+t.y+'px';board.append(card);if(t.fresh)card.classList.add('ae-nav-new');if(source?.tile===t)card.classList.add('ae-nav-source');
const title=el('div',variants.length>1?(t.group?.includes(':')?v.name:t.group||v.name):v.name);title.style.cssText='cursor:grab;touch-action:none;font-size:12px;';card.append(title);if(variants.length>1){card.append(el('small',variants.length+' вариаций'));}if(v.status==='unlinked')card.append(el('small','Нет сюжетного моста'));if(v.status==='placeholder')card.append(el('small','Заглушка'));
function worked(){t.fresh=false;card.classList.remove('ae-nav-new');save();}
function tap(){worked();if(!source){selectedScene=v.id;draw();return;}if(source){if(source.tile===t)return;const from=source.id,to=v.id;if(from===to)return;if(!source.key||!(/^(story:|custom:)/.test(source.key))){alert('Откройте исходную сцену и назначьте переход непосредственно на стрелке.');source=null;draw();return;}sheet.links||=[];if(!sheet.links.some(l=>l.from===from&&l.to===to&&(l.elementId||l.native))){remember();const link={from,to,userCreated:true};if(source.key){link.sourceKey=source.key;link.elementId=api().connect(source.key,to);}sheet.links.push(link);}source=null;save();draw();return;}if(variants.length>1){const modal=el('div');modal.style.cssText='position:absolute;inset:12%;z-index:5;background:#211b16;border:1px solid #bd975d;padding:10px;overflow:auto;display:flex;flex-wrap:wrap;gap:8px;align-content:flex-start';panel.append(modal);modal.append(button('×',()=>modal.remove()));for(const x of variants){const b=button(x.name,()=>{remember();t.selected=x.id;t.page=variants.indexOf(x);save();draw()});b.style.cssText='width:140px;display:flex;flex-direction:column;align-items:center';const im=el('img');im.loading='lazy';im.decoding='async';im.alt='';const preview=window.algarBetaBackgrounds?.preview(x)||x.bg;if(preview)im.src=preview;im.style.cssText='width:130px;height:75px;object-fit:cover';b.prepend(im);const entry=el('div');entry.style.cssText='display:flex;flex-direction:column;gap:4px';entry.append(b,button('В корзину',()=>archiveScene(x.id)));modal.append(entry);}}}
const img=el('img');img.alt='';img.loading='lazy';img.decoding='async';img.draggable=false;img.style.cssText='display:block;width:100%;height:75px;object-fit:cover;background:#100e0b;touch-action:none;cursor:grab';const preview=window.algarBetaBackgrounds?.preview(v)||v.bg;if(preview)img.src=preview;card.append(img);
for(const handle of [title,img]){let drag;handle.onpointerdown=e=>{worked();drag={x:e.clientX,y:e.clientY,a:t.x,b:t.y,moved:false};handle.setPointerCapture(e.pointerId)};handle.onpointermove=e=>{if(!drag||source)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true;if(!drag.moved)return;if(!drag.saved){remember();drag.saved=true;}t.x=drag.a+(e.clientX-drag.x)/sheet.zoom;t.y=drag.b+(e.clientY-drag.y)/sheet.zoom;card.style.left=t.x+'px';card.style.top=t.y+'px';lines()};handle.onpointerup=()=>{const moved=drag?.moved;drag=null;save();if(!moved)tap()};handle.onpointercancel=()=>{drag=null;save()};}
if(!source&&selectedScene===v.id){card.onclick=ev=>{if(ev.target!==title&&ev.target!==img)tap()};card.style.borderColor='#e9cf93';settings.replaceChildren(el('strong',v.name),el('small',groupFor(v.id)));settings.append(button('+ Добавить вариацию',()=>{const name=prompt('Название вариации')?.trim();if(!name)return;remember();const id=api().createVariant(t.id,name);if(id){save();draw();}}));if(variants.length>1){settings.append(el('strong','Вариации локации'));for(const variant of variants){settings.append(button(variant.name,()=>{if(api().editScene(variant.id)){panel.hidden=true;panel.style.display='none';}else alert('Вариация пока недоступна');}));}}settings.append(button('Открыть редактор',()=>{worked();if(api().editScene(v.id)){panel.hidden=true;panel.style.display='none';}else alert('Сцена пока недоступна');}),button('Дублировать',()=>{remember();const id=api().createScene(v.id,true);folders().members[id]=groupFor(v.id);sheet.tiles.push({id,x:t.x+170,y:t.y,fresh:true,members:[id]});save();draw();}),button('Диалоги',()=>{worked();try{if(api().openDialogues(v.id)){panel.hidden=true;panel.style.display='none';}else alert('Сцена пока недоступна');}catch{alert('Сцена пока недоступна');}}),button('Связать',()=>{worked();source={tile:t,id:v.id,key:v.key||(v.id.startsWith('story:')?v.id:null)};draw()}),button('Переименовать',()=>renameScene(v)),button('Переместить в группу',()=>chooseGroup(v)),button('В корзину',()=>archiveScene(v.id)),button('Убрать с листа',()=>{if(!confirm('Точно убрать плитку с листа? Сцены останутся в каталоге.'))return;remember();sheet.tiles=sheet.tiles.filter(x=>x!==t);save();draw()}));}else if(source?.tile===t)card.append(button('Отмена',()=>{source=null;draw()}));else card.onclick=e=>{if(e.target!==title&&e.target!==img)tap()};}lines();}
const manager=el('section');manager.id='algar-all-scenes';manager.hidden=true;manager.style.cssText='position:absolute;inset:2%;z-index:12500;background:#211b16;color:#f4d8a4;border:1px solid #b98b52;display:none;flex-direction:column;box-sizing:border-box;padding:12px;gap:8px;overflow:hidden';document.getElementById('stage').append(manager);
const managerStyle=el('style');managerStyle.textContent='#algar-all-scenes button,#algar-all-scenes input{background:#fff!important;color:#111!important;-webkit-text-fill-color:#111!important;border:1px solid #9a7950;border-radius:4px;padding:5px;font:inherit}#algar-all-scenes input::placeholder{color:#555!important;-webkit-text-fill-color:#555!important}#algar-all-scenes .scene-stack{border:1px solid #806443;padding:8px;background:#392d20;border-radius:6px;min-width:0}#algar-all-scenes .scene-entry{display:flex;gap:8px;align-items:center;padding:6px;border-top:1px solid #806443;flex-wrap:wrap}#algar-all-scenes img{width:110px;aspect-ratio:16/9;object-fit:cover;background:#15100c}';document.head.append(managerStyle);
let showTrash=false,filterText='',expanded=new Set();
for(const event of ['pointerdown','pointerup','click','keydown'])manager.addEventListener(event,e=>{if(event==='keydown'&&e.key==='Escape'){e.preventDefault();closeCatalog();}e.stopPropagation();});
function closeCatalog(){manager.hidden=true;manager.style.display='none';manager.style.pointerEvents='none';manager.replaceChildren();}
function openCatalog(trashView=false){showTrash=trashView;filterText='';manager.hidden=false;manager.style.display='flex';manager.style.visibility='visible';manager.style.pointerEvents='auto';try{capture();drawCatalog();}catch(err){console.error('Scene catalog',err);manager.replaceChildren(el('strong','Не удалось открыть каталог сцен'),el('p',String(err?.message||err)),button('Закрыть',closeCatalog));}}
function drawCatalog(){
 if(manager.hidden)return;manager.replaceChildren();const head=el('div');head.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap';const rows=allScenes(),active=rows.filter(x=>!archived(x.id)),removed=rows.filter(x=>archived(x.id));
 head.append(el('strong','Редактор всех сцен'),button('Сцены ('+active.length+')',()=>{showTrash=false;drawCatalog();}),button('Корзина ('+removed.length+')',()=>{showTrash=true;drawCatalog();}),button('×',closeCatalog));manager.append(head);
 if(![...folders().names,loose].includes(filterGroup))filterGroup='';
 if(!showTrash){
  const tools=el('div');tools.style.cssText='display:flex;gap:6px;flex-wrap:wrap;align-items:center';
  const picker=groupSelect(filterGroup,'Фильтр по группе сцен',true);
  picker.onchange=()=>{filterGroup=picker.value;filterText='';drawCatalog();};
  tools.append(picker,button('+ Группа',()=>editGroup('new')));
  if(filterGroup&&filterGroup!==loose)tools.append(button('Переименовать группу',()=>editGroup('rename')),button('Удалить группу',()=>editGroup('delete')));
  manager.append(tools);
 }
 const search=el('input');search.type='search';search.placeholder='Найти локацию или сцену';search.value=filterText;manager.append(search);
 const list=el('div');list.style.cssText='flex:1;min-height:0;overflow:auto;touch-action:pan-y;display:flex;flex-direction:column;gap:8px';manager.append(list);
 function renderList(){list.replaceChildren();const groups=new Map();for(const row of (showTrash?removed:active)){if(!showTrash&&filterGroup&&groupFor(row.id)!==filterGroup)continue;const g=groupFor(row.id);if(!groups.has(g))groups.set(g,[]);groups.get(g).push(row);}
 for(const [group,items] of groups){const title=group,q=filterText.trim().toLowerCase();if(q&&!title.toLowerCase().includes(q)&&!items.some(x=>x.name.toLowerCase().includes(q)))continue;
 const card=el('article');card.className='scene-stack';const top=el('div');top.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap';const cover=el('img'),url=window.algarBetaBackgrounds?.preview(items[0])||items[0].bg;cover.loading='lazy';cover.decoding='async';if(url)cover.src=url;cover.alt='';top.append(cover,el('strong',title+' · '+items.length));const multiple=items.length>1,open=true;card.append(top);
 if(open){for(const row of items){const entry=el('div');entry.className='scene-entry';const im=el('img'),src=window.algarBetaBackgrounds?.preview(row)||row.bg;im.loading='lazy';im.decoding='async';if(src)im.src=src;im.alt='';const label=el('div');label.style.cssText='flex:1;min-width:120px';label.append(el('strong',row.name),el('div',row.type==='custom'?'Пользовательская сцена':row.type==='story'?'Сюжетная сцена':row.status==='planned'?'Помещение без готовой сцены':'Игровая сцена'));entry.append(im,label);
 if(showTrash)entry.append(button('Вернуть',()=>restoreSceneFromTrash(row.id)));
 else {label.append(el('small',groupFor(row.id)));entry.append(button('Переместить',()=>chooseGroup(row)),button('Переименовать',()=>renameScene(row)));const visit=button('Открыть / редактировать',()=>{if(row.status==='planned'){alert('Для помещения ещё нет готовой сцены.');return;}if(row.id.startsWith('runtime:')&&currentSceneId()!==row.id){alert('Это записанное состояние. Откройте его по сюжету.');return;}try{if(api().editScene(row.id)){window.dispatchEvent(new Event('algar:catalog-open-scene'));closeCatalog();panel.hidden=true;panel.style.display='none';}else alert('Сцена пока недоступна');}catch(e){alert('Не удалось открыть сцену: '+e.message);}});entry.append(visit,button('Удалить сцену',()=>archiveScene(row.id)));}
 card.append(entry);}}
 list.append(card);}
 if(!list.children.length)list.append(el('p',showTrash?'Корзина пуста':'Сцены не найдены'));
 }
 search.oninput=()=>{filterText=search.value;renderList();};renderList();
}
window.addEventListener('algar:scene-catalog-change',drawCatalog);
managerStyle.textContent+=`
#algar-scene-group[open]{visibility:visible!important;pointer-events:auto!important;position:fixed;inset:0;margin:auto;width:min(345px,85vw);height:fit-content;box-sizing:border-box;background:#241e19;color:#f4d8a4;border:1px solid #b98b52;border-radius:10px;padding:18px;font:15px system-ui}
#algar-scene-group::backdrop{background:#08060499}
#algar-scene-group form{display:grid;gap:9px;overflow-wrap:anywhere}
#algar-scene-group [hidden]{display:none!important}
#algar-scene-group select,#algar-scene-group button,#algar-scene-group input,#algar-all-scenes select{min-width:0;max-width:100%;box-sizing:border-box;background:#fff;color:#111;-webkit-text-fill-color:#111;border:1px solid #ab895b;border-radius:5px;font:inherit;padding:7px}
#algar-scene-group button[type=submit]{background:#edce98;font-weight:600}
#algar-all-scenes .scene-entry{flex-wrap:wrap}
`;
window.algarSceneCatalog={moveCurrent:()=>{const row=allScenes().find(r=>r.id===currentSceneId());if(row)chooseGroup(row);},groupFor,titleFor,setTitle,create:done=>chooseGroup(null,done),open:openCatalog,archived,archive:archiveScene,current:currentSceneId,rows:allScenes,canonical:sceneId,capture};
normalizeVestibule(db);save();
new MutationObserver(()=>{if(panel.hidden&&panel.childNodes.length)panel.replaceChildren();}).observe(panel,{attributes:true,attributeFilter:['hidden']});
window.algarSceneNavigator={open(){capture();panel.hidden=false;panel.style.display='flex';draw()},project,validProject,applyPublished:p=>{if(!validProject(p))throw Error('Неверный проект');restore({...p,characterLibrary:p.characterLibrary??null});},redraw:()=>{if(!panel.hidden)draw();drawCatalog();}};setInterval(()=>{if(!document.hidden&&!root.hidden&&api()&&!api().current().busy)capture()},8000);
})();