/* BETA-03 – floorplan integration. Injected inside original prologue controller. */
const committeeL=(ru,en,es)=>({ru,en,es})[lang]||ru;
const committeeRoomNames={
 vestibule:['Вестибюль','Entrance vestibule','Vestíbulo'], waiting:['Зал ожидания','Waiting hall','Sala de espera'], common:['Общий холл','Central hall','Vestíbulo central'], department:['Холл следственного отдела','Investigative wing hall','Vestíbulo de investigación'], guard:['Пост охраны — А́лан','Guard post — Alan','Puesto de guardia — Alan'], admin:['Административный корпус','Administrative reception — Katrin','Recepción administrativa — Katrin'], directorate:['Холл дирекции','Directorate hall','Vestíbulo de dirección'], keltdoor:['Дверь кабинета Вэрана','Veran’s office door','Puerta del despacho de Veran'], office:['Кабинет Вэрана Кельта','Veran Kelt’s office','Despacho de Veran Kelt'],
 receptionLeft:['Левая приёмная зала ожидания','Left waiting-hall reception','Recepción izquierda'], receptionRight:['Правая приёмная зала ожидания','Right waiting-hall reception','Recepción derecha'], regCrystal:['Регистрация кристаллов','Crystal registration','Registro de cristales'], regGeneral:['Общая регистрация','General registration','Registro general'], checkpoint:['Приём граждан и пропускной пункт','Citizen admission and checkpoint','Admisión y control de acceso'],
 investigation:['Следственный отдел','Investigative department','Departamento de investigación'], briefing:['Зал совещаний','Meeting room','Sala de reuniones'], identification:['Комната для опознания','Identification room','Sala de identificación'], captain:['Кабинет капитана следственного отдела','Investigation captain’s office','Despacho del capitán de investigación'], investigators:['Личные кабинеты следователей','Investigator offices','Despachos de investigadores'], interrogation:['Комната допроса','Interrogation room','Sala de interrogatorios'], archive:['Архив устройств и кристаллов','Device and crystal archive','Archivo de dispositivos y cristales'], investigationArchive:['Архив документов по следствию','Case-file archive','Archivo de expedientes'], secretArchive:['Секретный архив','Restricted archive','Archivo secreto'], adminSupport:['Отдел административного обеспечения','Administrative support','Apoyo administrativo'], records:['Отдел делопроизводства','Records department','Departamento de documentación'], chancellery:['Канцелярия','Chancellery','Cancillería'], director:['Кабинет директора','Director’s office','Despacho del director'], deputy:['Кабинет заместителя','Deputy’s office','Despacho del subdirector'], service:['Служебный кабинет','Service office','Despacho de servicio'], officeOther:['Кабинет дирекции','Directorate office','Despacho de dirección'], rest:['Комната отдыха персонала','Staff lounge','Sala de descanso'], cafeteria:['Столовая','Canteen','Comedor'], kitchen:['Кухня','Kitchen','Cocina'], receptionNW:['Верхняя левая приёмная','Northwest reception','Recepción noroeste'], receptionNE:['Верхняя правая приёмная','Northeast reception','Recepción noreste'], medic:['Медпункт','Medical room','Puesto médico'], server:['Серверная / техузел','Technical hub','Núcleo técnico'], technical:['Техническое помещение','Technical room','Sala técnica'], population:['Архивные данные населения','Population records','Archivo de población'], civil:['Гражданский архив','Civil archive','Archivo civil'], operative:['Оперативный отдел','Operations department','Departamento operativo'], operativeCaptain:['Кабинет капитана оперативного отдела','Operations captain’s office','Despacho del capitán operativo'], operativeSenior:['Кабинет старшего оперативного сотрудника','Senior operations office','Despacho del oficial superior'], operativeSpecialist:['Кабинет ведущего специалиста','Lead specialist’s office','Despacho del especialista principal']
};
// Coordinates normalized to the exact author plan, red/green marks are camera anchors, NOT new NPC positions.
const committeePins={vestibule:[57.8,88.6],waiting:[57.6,55.8],common:[57.9,32.2],department:[46.9,26.8],guard:[43.3,25.3],admin:[71.1,23.2],directorate:[81.9,22.0],keltdoor:[86.4,19.5],office:[86.1,15.1],receptionLeft:[52.4,47.2],receptionRight:[63.7,47.0],regCrystal:[47.5,79.8],regGeneral:[68.6,79.8],checkpoint:[57.7,76.4],investigation:[26.9,32.1],briefing:[17.4,23.1],identification:[30.4,23.0],captain:[12.0,35.6],investigators:[11.0,27.0],interrogation:[40.4,22.4],archive:[57.8,16.3],investigationArchive:[51.3,8.0],secretArchive:[63.6,7.8],adminSupport:[69.5,30.1],records:[80.4,29.7],chancellery:[89.4,31.0],director:[80.3,12.5],deputy:[90.3,18.3],service:[91.0,22.2],officeOther:[90.3,26.4],rest:[46.0,41.0],cafeteria:[42.4,48.5],kitchen:[25.8,46.6],receptionNW:[52.3,42.1],receptionNE:[63.8,42.1],medic:[70.8,39.6],server:[71.2,46.0],technical:[78.0,45.0],population:[37.7,73.2],civil:[76.0,72.7],operative:[21.1,86.2],operativeCaptain:[13.3,77.4],operativeSenior:[9.6,82.2],operativeSpecialist:[6.5,88.7]};
// Only real independent artwork is installed for playable rooms. Other plan pins explicitly remain in production.
const vestibuleAliases=new Set(['regCrystal','regGeneral','checkpoint']);
const committeeArt={vestibule:'committee-vestibule.webp',waiting:'committee-waiting.webp',common:'committee-common.webp',receptionLeft:'committee-administrative.webp',receptionRight:'committee-reception.webp'};
const committeeExisting=new Set(['department','guard','admin','directorate','keltdoor','office','interrogation']);
const committeeGraph={vestibule:['waiting','population','civil','operative'],waiting:['vestibule','common','receptionLeft','receptionRight','receptionNW','receptionNE','cafeteria','medic','rest','server','technical'],common:['waiting','department','admin','archive'],department:['common','guard','investigation'],guard:['department','interrogation'],admin:['common','directorate','adminSupport','records'],directorate:['admin','keltdoor','director','deputy','service','officeOther','chancellery'],keltdoor:['directorate','office'],office:['keltdoor','directorate'],receptionLeft:['waiting'],receptionRight:['waiting'],interrogation:['guard']};
const committeeReady=id=>Object.hasOwn(committeeArt,id)||committeeExisting.has(id);
const committeeName=id=>window.algarBetaSceneAlias?.(id)||committeeL(...(committeeRoomNames[id]||[id,id,id]));
let committeeCurrent=null,committeeMapOpen=false,committeeBeforeMap=false,committeeMapSelected=null;
const committeeOverlay=document.createElement('div');committeeOverlay.id='committee-effects';committeeOverlay.hidden=true;committeeOverlay.setAttribute('aria-hidden','true');betaRoot.append(committeeOverlay);
const committeeCaption=document.createElement('div');committeeCaption.id='committee-location';committeeCaption.hidden=true;root.append(committeeCaption);
const committeeMapBtn=document.createElement('button');committeeMapBtn.id='committee-map-button';committeeMapBtn.type='button';committeeMapBtn.hidden=true;root.append(committeeMapBtn);
const committeeMap=document.createElement('section');committeeMap.id='committee-map';committeeMap.hidden=true;committeeMap.setAttribute('role','dialog');committeeMap.setAttribute('aria-modal','true');committeeMap.innerHTML='<header><h2></h2><button type="button" class="committee-close"></button></header><div id="committee-plan-frame"><div id="committee-plan"></div></div><aside><h3></h3><p class="committee-description"></p><button class="map-go" type="button"></button><div class="map-legend"></div></aside>';root.append(committeeMap);
const committeeKatrinActors=document.createElement('div');committeeKatrinActors.id='committee-katrin-actors';committeeKatrinActors.hidden=true;committeeKatrinActors.innerHTML='<img alt=""><img alt="">';betaRoot.append(committeeKatrinActors);
const committeeBaseScene=setScene;setScene=function(n){committeeBaseScene(n);bg.style.transformOrigin=n>=18?'center center':'0 0';committeeKatrinActors.hidden=true;for(const img of committeeKatrinActors.children)img.removeAttribute('src');committeeOverlay.hidden=true;committeeCaption.hidden=true;committeeMapBtn.hidden=true;committeeCurrent=null;};
const committeeBaseClean=cleanNav;cleanNav=function(...args){committeeBaseClean.apply(this,args);committeeMapBtn.hidden=true;committeeCaption.hidden=true;committeeOverlay.hidden=true;committeeKatrinActors.hidden=true;};
function committeeSetCurrent(id,showMap=true){committeeCurrent=id;committeeCaption.textContent=committeeName(id);window.algarBetaSyncEntryGate?.();committeeCaption.hidden=false;committeeMapBtn.textContent=committeeL('Карта','Map','Mapa');committeeMapBtn.hidden=!showMap;}
function committeeArrow(id,x,y,angle,action,override){const key='floor-'+id;navWords[lang][key]=override||committeeName(id);const b=marker(key,x,y,angle,action||(()=>committeeTravel(id)));b.dataset.floorTarget=id;b.dataset.floorReady=String(committeeReady(id));return b;}
function committeeNoArt(id){if(!prologueActive||busy)return;const from=committeeCurrent;mode='committee-unrendered';committeeMapBtn.hidden=true;committeeOverlay.hidden=true;betaLine('irel','Это помещение ещё не доступно в экспериментальной сборке.','This room is not yet available in the experimental build.','Esta sala aún no está disponible en la versión experimental.',true);committeeCurrent=from;}
function committeeTravel(id){if(!prologueActive||busy||window.algarSceneCatalog?.archived(id))return;if(vestibuleAliases.has(id))id='vestibule';if(id===committeeCurrent&&mode==='committee')return;if(!committeeReady(id)){committeeNoArt(id);return;}switch(id){case 'guard':setScene(2);showGuard();break;case 'department':showHall();break;case 'admin':if(guardDenied)showAdmin();else {const from=committeeCurrent;mode='committee-locked';betaLine('irel',navWords.ru.adminLineBefore,navWords.en.adminLineBefore,navWords.es.adminLineBefore,true);committeeCurrent=from;}break;case 'directorate':if(betaDirectorOpened)betaCorridor();else if(committeeCurrent==='admin')adminPlaceholder('deputy');break;case 'keltdoor':if(betaDirectorOpened)betaKeltDoor();break;case 'office':if(betaDirectorOpened&&committeeCurrent==='keltdoor')betaKnock();break;case 'interrogation':{const from=committeeCurrent;mode='committee-locked';betaLine('irel',committeeL('Без разрешения на допрос меня не пропустят.','I cannot enter without interrogation permission.','No puedo entrar sin autorización para interrogar.'),'I cannot enter without interrogation permission.','No puedo entrar sin autorización para interrogar.',true);committeeCurrent=from;break;}default:committeeShow(id);}}
const committeeRoomIndex=Object.fromEntries(Object.keys(committeeArt).map((id,i)=>[id,18+i]));for(const arr of Object.values(sceneLanguages))for(const id of Object.keys(committeeArt))arr.push('assets/locations/'+committeeArt[id]);
// Small, separate magic ribbons. No rectangles, monitors or panels.
function committeeMagic(id){committeeOverlay.hidden=true;if(id!=='vestibule')return;committeeOverlay.innerHTML='<svg viewBox="0 0 1672 941" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><path class="magic-flow" d="M455 188 Q353 235 487 279 T1002 231 Q1309 174 1241 117"/><path class="magic-edge" d="M464 188 Q359 242 487 282 T1002 233 Q1309 174 1241 117"/><path class="magic-flow" d="M273 512 Q317 488 361 521 T283 557 M1352 514 Q1400 486 1444 523 T1365 557"/><g class="rem-magic-detail"><path class="rem-magic-bloom" d="M455 188 Q353 235 487 279 T1002 231 Q1309 174 1241 117 M273 512 Q317 488 361 521 T283 557 M1352 514 Q1400 486 1444 523 T1365 557"/><g class="rem-magic-glint"><circle cx="455" cy="188" r="2"/><circle cx="487" cy="279" r="2.1"/><circle cx="1002" cy="231" r="2"/><circle cx="1241" cy="117" r="2.2"/><circle cx="361" cy="521" r="2"/><circle cx="1444" cy="523" r="2"/></g><g class="rem-magic-glint"><path d="M273 508l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM1352 510l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/></g></g></svg>';committeeOverlay.hidden=false;}
// Lobby staff are part of the background. Elsewhere show the speaker in the room.
// Retain the old layout for the original pack and separately authored backgrounds.
const paintedMarkers={mira:[44,37],evelin:[62,34],silas:[59,35],ofelia:[81,34],agata:[25,50],felix:[75,42],loran:[37,49],severin:[73,50]};
function alignCommitteeMarkers(){
 const painted=window.algarBetaBackgrounds?.visibleSource()?.endsWith('-cast.webp');
 for(const b of nav.querySelectorAll('button[data-witness]')){
  const id=b.dataset.witness, point=paintedMarkers[id];
  if(!point)continue;
  const person=window.algarWitnesses.find(p=>p.id===id);
  const x=painted?point[0]:person.x,y=painted?point[1]:person.y-person.size-6;
  const img=b.nextElementSibling;
  if(img?.classList.contains('committee-witness'))img.hidden=!!painted;
  // Respect positions explicitly adjusted in the scene editor.
  if(b.style.left===b.dataset.markerX && b.style.top===b.dataset.markerY){
   b.dataset.markerX=b.style.left=x+'%';
   b.dataset.markerY=b.style.top=y+'%';
  }
 }
}
window.addEventListener('algar:background-rendered',alignCommitteeMarkers);
function committeeMeet(room){
 for(const person of window.algarWitnesses){
  if(person.room!==room)continue;
  const {id,name,x,y,size}=person;
  const b=lookPoint('reception',x,size?y-size-6:y,()=>{
   if(!busy&&!editorDialogue&&mode==='committee')editorDialogueStart(person.lines);
  });
  delete b.dataset.way;
  b.dataset.aeStableKey='witness-'+id;
  b.dataset.witness=id;
  b.setAttribute('aria-label',name);
  b.title=name;
  if(size){
   b.dataset.markerX=b.style.left;b.dataset.markerY=b.style.top;
   const img=document.createElement('img');
   img.alt='';
   img.src=window.algarCharacterManager.source(window.algarCast.path(id,1));
   img.className='committee-witness';
   img.style.cssText='position:absolute;pointer-events:none;left:'+x+'%;bottom:'+(100-y)+'%;height:'+size+'%;width:auto;transform:translateX(-50%) scaleX('+(x>50?-1:1)+');filter:drop-shadow(0 .3cqw .25cqw #11090a88)';
   b.after(img);
  }
 }
}
function committeeShow(id){if(!committeeArt[id])return;stopEffects();cleanNav();busy=false;mode='committee';setScene(committeeRoomIndex[id]);committeeSetCurrent(id);nav.hidden=false;nav.dataset.area='committee';
 const arrow=(target,x,y,a,fn,label)=>committeeArrow(target,x,y,a,fn,label);
 if(id==='vestibule'){
  arrow('waiting',50,68,0);arrow('operative',7,88,-85);arrow('population',23,43,-35);arrow('civil',78,43,35);
 }else if(id==='waiting'){
  arrow('common',50,49,0);arrow('vestibule',50,91,180);arrow('receptionLeft',16,35,-55);arrow('receptionRight',85,32,55);arrow('cafeteria',8,79,-90);arrow('medic',91,79,90);
 }else if(id==='common'){
  arrow('department',15,56,-75);arrow('admin',86,56,75);arrow('archive',50,50,0);arrow('waiting',50,90,180);
 }else if(id==='receptionLeft'||id==='receptionRight'){
  arrow('waiting',50,89,180);if(id==='receptionLeft')arrow('receptionNW',15,58,-65);else arrow('receptionNE',87,73,50);
 }
 committeeMeet(id);alignCommitteeMarkers();committeeMagic(id);if(motion){try{bg.animate([{opacity:.55},{opacity:1}],{duration:260,easing:'ease-out'});}catch(e){}}
}
const committeeOldHall=showHall;showHall=function(){committeeOldHall();if(mode!=='hall')return;nav.replaceChildren();nav.dataset.area='committee';nav.hidden=false;committeeSetCurrent('department');committeeArrow('guard',50,59,0,walkFromHall,navWords[lang].room);committeeArrow('investigation',19,65,-80);committeeArrow('common',82,70,80);};
const committeeOldGuard=showGuard;showGuard=function(){committeeOldGuard();if(mode==='guard')committeeSetCurrent('guard');};
const committeeOldAdmin=showAdmin;showAdmin=function(){committeeOldAdmin();if(mode!=='admin')return;const old=nav.querySelector('[data-way="hall"]');if(old)old.remove();committeeArrow('common',62,86,225);committeeSetCurrent('admin');};
const committeeOldCorridor=betaCorridor;betaCorridor=function(){committeeOldCorridor();if(mode!=='beta-corridor')return;committeeSetCurrent('directorate');nav.dataset.area='committee';committeeArrow('director',17,58,-70);committeeArrow('deputy',85,58,70);};
const committeeOldKeltDoor=betaKeltDoor;betaKeltDoor=function(){committeeOldKeltDoor();committeeSetCurrent('keltdoor',mode==='beta-kelt-door');};
// Each pair is [left, right]. Keep the listener's reaction independent from the speaker.
const prologueGuardBeats=[[7,1],[7,2],[20,12],[13,13],[13,17],[8,1],[7,18],[16,14]];
const prologueKatrinBeats=[
 [13,1],[13,2],[9,1],[7,18],[8,13],[7,4],[15,1],
 [7,1],[12,3],[17,13],[17,1],[19,7],[19,18],[20,19]
];
const prologueOfficeBeats=[
 [1,2],[17,1],[17,18],[18,18],[1,16],[16,16],[1,19],[10,19],
 [6,1],[15,1],[14,17],[14,16],[1,4],[9,12],[7,12],[14,16],
 [1,3],[18,3],[1,17],[16,1],[1,18],[18,18],[2,20],[3,20]
];
const castPose=(id,n)=>window.algarCast.path(id,n);
function stageSprite(img,id,n,side,x){
 const m=window.algarCharacterManager,src=castPose(id,n);
 const frame=m.dialogueFrame({side,actorX:x},betaRoot.clientWidth,betaRoot.clientHeight);
 const props={position:'absolute',top:frame.top+'%',left:frame.left+'%',right:'auto',bottom:'auto',
  width:frame.w+'%',height:frame.size+'%','object-fit':'contain','object-position':'center bottom',
  'transform-origin':'center bottom',scale:frame.flip?'-1 1':'1 1',transform:m.dialogueTransform(id,src,frame.w*betaRoot.clientWidth/100,frame.size*betaRoot.clientHeight/100)};
 for(const [key,val] of Object.entries(props))if(img.style.getPropertyValue(key)!==val)img.style.setProperty(key,val,'important');
 const url=m.source(src);if(img.getAttribute('src')!==url)img.src=url;
}
function syncCommitteePortraits(){
 if(!prologueActive)return;
 if((mode==='beta-office'||mode==='beta-office-end')&&!betaActors.hidden){
  const [i,k]=mode==='beta-office-end'?[1,19]:prologueOfficeBeats[betaKeltPage];
  stageSprite(betaIrel,'irel',i,'left');
  stageSprite(betaKelt,'kelt',k,'right');
 }
 if(mode==='katrin'&&!committeeKatrinActors.hidden){
  const [k,i]=prologueKatrinBeats[katrinPage],effect=katrinDialogue[katrinPage][5];
  const handover=effect==='handover';
  stageSprite(committeeKatrinActors.children[0],'katrin',k,'left',handover?36.75:25);
  stageSprite(committeeKatrinActors.children[1],'irel',i,'right',handover?63.25:75);
  committeeKatrinActors.dataset.action=effect||'';
  betaProp.hidden=true; // The crystal is already drawn in Katrin's hand.
 }
}
window.addEventListener('algar:graphics-mode-change',syncCommitteePortraits);
window.addEventListener('algar:character-library-change',syncCommitteePortraits);
window.addEventListener('resize',syncCommitteePortraits);
// Legacy staged portraits enter once; changing their pose never restarts the entrance.
function committeeActorEntrance(el){
 if(!editorMotionEnabled())return;
 const shift=getComputedStyle(el).translate==='none'?'0px 0px':getComputedStyle(el).translate;
 const sign=el===betaIrel||el===committeeKatrinActors.children[0]?-1:1;
 try{el.animate([{opacity:0,translate:(sign*betaRoot.clientWidth*.055)+'px 0px'},{opacity:1,translate:shift}],{duration:editorActorDuration,easing:'ease-out'});}catch{}
}
function committeeKatrinExit(done){
 if(!editorMotionEnabled()||committeeKatrinActors.hidden){done();return;}
 const t=token;busy=true;next.disabled=true;
 for(const [i,el] of [...committeeKatrinActors.children].entries()){
  try{el.animate([{opacity:1,translate:getComputedStyle(el).translate},{opacity:0,translate:((i?1:-1)*betaRoot.clientWidth*.055)+'px 0px'}],{duration:editorActorDuration,easing:'ease-in',fill:'forwards'});}catch{}
 }
 setTimeout(()=>{for(const el of committeeKatrinActors.children)el.getAnimations().filter(a=>a.effect?.target===el&&a.playState==='finished').forEach(a=>a.cancel());if(t!==token||!prologueActive||mode!=='katrin')return;busy=false;next.disabled=false;done();},editorActorDuration+20);
}
betaRenderOffice=function(){const first=betaActors.hidden||!betaIrel.hasAttribute('src');const [who,kp,ip,ru,en,es]=ALGAR_KELT_DIALOGUES[betaKeltPage];betaActors.hidden=false;betaActors.dataset.kelt='standing';syncCommitteePortraits();betaIrel.classList.toggle('quiet',who!=='irel');betaKelt.classList.toggle('quiet',who!=='kelt');betaLine(who,ru,en,es);dialog.dataset.side=who==='irel'?'left':'right';committeeSetCurrent('office',false);if(first){committeeActorEntrance(betaIrel);committeeActorEntrance(betaKelt);}};
const committeeOldEnd=betaOfficeEnd;betaOfficeEnd=function(){committeeOldEnd();window.algarCharacterManager?.showStandardIrel(betaIrel);betaKelt.src='assets/characters/kelt/beta-standing.webp';betaActors.dataset.kelt='standing';syncCommitteePortraits();committeeSetCurrent('office');};
const committeeOldKatrinRender=renderKatrinLine;
renderKatrinLine=function(){
 const first=committeeKatrinActors.hidden;
 committeeOldKatrinRender();$('p-katrin-layers').hidden=true;
 committeeKatrinActors.hidden=false;syncCommitteePortraits();
 const [who,,,,,action]=katrinDialogue[katrinPage];
 dialog.dataset.side=who==='irel'?'right':'left';
 for(const [i,id] of ['katrin','irel'].entries()){
  const el=committeeKatrinActors.children[i],enter=first||el.hidden;
  el.hidden=!katrinDialogue.slice(0,katrinPage+1).some(line=>line[0]===id);
  el.classList.toggle('quiet',who!==id);
  el.style.translate=id==='katrin'&&['call','reply'].includes(action)?'0 0':'';
  if(!el.hidden&&enter)committeeActorEntrance(el);
 }
 committeeSetCurrent('admin',false);
};
const committeePriorGo=go;go=function(){if(mode==='katrin'&&katrinPage===katrinDialogue.length-1&&!busy&&prologueActive&&journalModal.hidden){committeeKatrinExit(()=>{committeePriorGo();window.algarBetaDialogueCompleted?.('native:katrin');});return;}if(mode==='committee-unrendered'||mode==='committee-locked'){const id=committeeCurrent;dialog.hidden=true;if(id==='department')showHall();else if(id==='admin')showAdmin();else if(id==='guard')showGuard();else if(id==='directorate')betaCorridor();else committeeShow(id||'common');return;}return committeePriorGo();};
// Keep the plan tied to the player’s actual room. Pins select information; they do not teleport through walls.
function committeePinState(id){if(window.algarSceneCatalog?.archived(id))return 'planned';if(id===committeeCurrent)return 'current';if(!committeeReady(id))return 'planned';if((id==='admin'&&!guardDenied)||(['directorate','keltdoor','office'].includes(id)&&!betaDirectorOpened)||id==='interrogation')return 'locked';return 'ready';}
function committeeDescribe(id){committeeMapSelected=id;const state=committeePinState(id);const adjacent=(committeeGraph[committeeCurrent]||[]).includes(id);const aside=committeeMap.querySelector('aside');aside.querySelector('h3').textContent=committeeName(id);aside.querySelector('.committee-description').textContent=state==='current'?committeeL('Ты находишься здесь.','You are here.','Estás aquí.'):state==='planned'?committeeL('На генплане. Отдельная иллюстрация и вход ещё не готовы.','On the floor plan. Independent art and entry not ready.','En el plano. Ilustración y entrada aún no disponibles.'):state==='locked'?committeeL('Сюжетный доступ пока закрыт.','Story access is still locked.','El acceso narrativo sigue bloqueado.'):adjacent?committeeL('Соседняя локация. Можно пройти через соответствующий выход.','Adjacent location. You can walk through its exit.','Ubicación contigua. Puedes pasar por su salida.'):committeeL('Доступно по коридорам и переходам.','Reachable via corridors and connections.','Accesible por los corredores.');const btn=aside.querySelector('.map-go');btn.textContent=committeeL('Перейти','Walk there','Ir');btn.disabled=!(state==='ready'&&adjacent);}
function committeeOpenMap(){if(!prologueActive||busy||committeeMapBtn.hidden||!committeeCurrent)return;committeeBeforeMap=nav.hidden;nav.hidden=true;committeeMapOpen=true;committeeMap.hidden=false;committeeMap.querySelector('header h2').textContent=committeeL('ККМН-2 · план подразделения','KKMN-2 · floor plan','KKMN-2 · plano');committeeMap.querySelector('.committee-close').textContent=committeeL('Закрыть','Close','Cerrar');const p=committeeMap.querySelector('#committee-plan');p.replaceChildren();for(const [id,xy] of Object.entries(committeePins)){if(vestibuleAliases.has(id)||window.algarSceneCatalog?.archived(id))continue;let b=document.createElement('button');b.type='button';b.className='committee-pin';b.dataset.room=id;b.dataset.status=committeePinState(id);b.style.left=xy[0]+'%';b.style.top=xy[1]+'%';b.textContent=id===committeeCurrent?'●':b.dataset.status==='planned'?'·':b.dataset.status==='locked'?'×':'◆';b.setAttribute('aria-label',committeeName(id));b.title=committeeName(id);b.addEventListener('click',()=>committeeDescribe(id));p.append(b);}committeeMap.querySelector('.map-legend').textContent=committeeL('● Текущая локация · ◆ готовый кадр · × закрыто сюжетом · · ещё не прорисовано. Туалеты, кладовки и раздевалки без входа.','● Current · ◆ ready · × story locked · · not drawn. No entry to toilets, storerooms or changing rooms.','● Actual · ◆ listo · × cerrado · · sin ilustrar. Sin acceso a baños, almacenes ni vestuarios.');committeeDescribe(committeeCurrent);committeeMap.querySelector('.committee-close').focus();}
function committeeCloseMap(){committeeMap.hidden=true;committeeMapOpen=false;nav.hidden=committeeBeforeMap;committeeMapBtn.focus({preventScroll:true});}
committeeMapBtn.addEventListener('click',committeeOpenMap);committeeMap.querySelector('.committee-close').addEventListener('click',committeeCloseMap);committeeMap.querySelector('.map-go').addEventListener('click',()=>{const id=committeeMapSelected;if(!(committeeGraph[committeeCurrent]||[]).includes(id)||committeePinState(id)!=='ready')return;committeeCloseMap();committeeTravel(id);});document.addEventListener('keydown',e=>{if(committeeMapOpen&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();committeeCloseMap();}},true);
const committeeBaseLeave=leave;leave=function(...args){committeeMap.hidden=true;committeeMapOpen=false;committeeMapBtn.hidden=true;committeeCaption.hidden=true;committeeOverlay.hidden=true;committeeKatrinActors.hidden=true;for(const img of committeeKatrinActors.children)img.removeAttribute('src');committeeCurrent=null;return committeeBaseLeave.apply(this,args);};
// Developer checkpoints preserve the author’s opening and restore only necessary story flags.
const committeeBaseJump=window.algarStoryJump;window.algarStoryJump=function(target){if(!target.startsWith('floor:'))return committeeBaseJump(target);const rawId=target.slice(6),id=vestibuleAliases.has(rawId)?'vestibule':rawId;if(!committeeArt[id])throw Error('Unknown floor checkpoint: '+id);if(prologueActive)leave();const startedHere=start({checkpoint:true});++token;stopEffects();cleanNav();busy=false;guardDenied=true;corridorOccupied=true;committeeShow(id);return startedHere;};


/* BETA scene editor: use real scene IDs and guarded existing navigation. */
const editorCharacters=new Map();

const editorPoses={alan:poses.filter(Boolean),katrin:window.algarCast.characters.find(c=>c.id==='katrin')?.poses||[],irel:['beta-standing','skeptic','glasses','smirk','annoyed','tired','pleased','plea'].map(x=>'assets/characters/irel/'+x+'.webp'),kelt:['beta-standing','welcome','serious','thoughtful'].map(x=>'assets/characters/kelt/'+x+'.webp')};
function editorRegister(id,n){if(id)editorCharacters.set(id,{id,name:n||labels.ru[id]||id,poses:editorPoses[id]||[]});}
for(const row of script)if(row[1])editorRegister(row[1]);
for(const row of katrinDialogue)editorRegister(row[0],row[0]==='katrin'?katrinNames.ru:labels.ru[row[0]]);
for(const row of ALGAR_KELT_DIALOGUES)editorRegister(row[0],row[0]==='kelt'?'Вэран Кельт':labels.ru[row[0]]);
new MutationObserver(()=>{if(!dialog.hidden){const id=dialog.dataset.speaker;editorRegister(id,name.textContent);const full=window.algarCharacterManager?.merge(Array.from(editorCharacters.values())).find(c=>c.id===id)?.name;if(full&&name.textContent!==full){requestAnimationFrame(()=>{if(!dialog.hidden&&dialog.dataset.speaker===id&&name.textContent!==full)name.textContent=full;});}}}).observe(dialog,{subtree:true,childList:true,attributes:true,attributeFilter:['data-speaker','hidden']});
let editorDialogue=null;
const editorActor=document.createElement('div');editorActor.id='ae-dialogue-actor';editorActor.hidden=true;editorActor.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:4;overflow:hidden';betaRoot.append(editorActor);
const editorBound=(v,min,max,def)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):def;
// Resolve the gesture on Remi's own line. Saved explicit pose IDs always win.
function remiGesture(row,session){
 if(row.speaker!=='remi'||row.pose)return row.pose;
 const i=session.rows.indexOf(row),previous=i>0?session.rows[i-1]:session.layout?.previous;
 const text=String(row.text||'').toLowerCase().replaceAll('ё','е');
 const before=String(previous?.text||'').toLowerCase().replaceAll('ё','е');
 if(/стесняюсь|застенчиво|смущ[ае]|краснею|засмущ|мне (так |очень )?неловко|стыдно мне|мне стыдно/.test(text)&&!/не (стесняюсь|смущаюсь|стыдно)/.test(text))return castPose('remi',22);
 const request=previous&&previous.speaker!=='remi'&&!previous.thought&&
  /рассмотри|рассмотреть|разгляд[ие]|изучи|изучить|осмотри|осмотреть|приглядись|под лупой|через лупу|посмотри.{0,24}(внимательн|поближе|кристалл|механизм|деталь|что это|на это|на эту|на этот)/.test(before)&&
  !/не (надо |нужно |стоит )?(посмотр|смотр|рассм|осмотр|изуч)|не (просил|просила)/.test(before);
 if((request||/под лупой|через лупу|дай-?ка (посмотрю|взгляну)|сейчас (осмотрю|рассмотрю|изучу)/.test(text))&&!/не (буду|могу|стану|хочу)|отказываюсь/.test(text))return castPose('remi',21);
 return '';
}
function editorPose(row,session){
 const c=session.chars.get(row.speaker),m=window.algarCharacterManager;
 const wanted=row.speaker==='irel'?m?.effectiveIrelPose(row.pose,c?.poses):row.speaker==='alan'?m?.effectiveAlanPose(row.pose,c?.poses):row.speaker==='katrin'?(m?.effectiveKatrinPose(row.pose)??row.pose):remiGesture(row,session);
 const poses=[...new Set([wanted,...(c?.poses||[])].filter(x=>typeof x==='string'&&(x.startsWith('assets/characters/')||m?.isCustom(x))))];
 return poses.map(src=>({src,url:window.algarMagic.portrait(src)||m?.source(src)||(!m?.isCustom(src)?src:'')})).filter(x=>x.url);
}
function editorRoster(rows){
 const first=new Map();for(const row of rows)if(row.speaker&&!first.has(row.speaker))first.set(row.speaker,row);
 return [...first.values()];
}
// Stable slots for each side, reserved for the entire dialogue, not just visible speakers.
function editorGroupRows(rows){
 const groups={left:new Map(),right:new Map()};
 for(const row of rows){if(!row.speaker)continue;const g=groups[row.side==='left'?'left':'right'];if(row.speaker&&!g.has(row.speaker))g.set(row.speaker,row);}
 return {left:[...groups.left.values()],right:[...groups.right.values()]};
}
function editorGroupCenters(widths,side){
 const n=widths.length;
 if(n<2)return n?[side==='right'?75:25]:[];
 // Fit silhouettes in a half-screen, reserving space for the listener animation.
 const gap=1.2,available=46;
 const span=widths.reduce((sum,w)=>sum+w,0)+gap*(n-1);
 const factor=Math.min(1,available/span);
 let edge=25-span*factor/2;
 return widths.map(width=>{
  const center=edge+width*factor/2;
  edge+=(width+gap)*factor;
  return side==='right'?100-center:center;
 });
}
function editorPoseWidth(row,r,m,session){
 const f=m.dialogueFrame(row,r.width,r.height,null,100,100);
 const src=editorPose(row,session)[0]?.src;
 const stored=window.algarBetaBackgrounds?.record?.(src);
 const aspect=stored?.width>0&&stored?.height>0?stored.width/stored.height:
  window.algarCast.aspect(src)??(['irel','alan'].includes(row.speaker)?1024/1920:.55);
 const calibration=m.calibration?.(row.speaker,src)?.scale??100;
 return Math.max(3,Math.min(f.w,f.size*r.height/Math.max(1,r.width)*aspect*calibration/100));
}
// Apply one group transform after calculating every actor's unscaled slot.
function editorGroupFrame(f,scale=100,x=0,y=0){
 const k=scale/100,center=50+(f.left+f.w/2-50)*k+x,floor=100+(f.floor-100)*k+y,size=f.size*k,w=f.w*k;
 return {...f,left:center-w/2,top:floor-size,floor,size,w};
}
function editorPosition(row,session,common=false){
 const r=betaRoot.getBoundingClientRect(),m=window.algarCharacterManager;
 let adjusted={...row};
 if(m&&row.actorX==null){
  const side=row.side==='left'?'left':'right',group=session.groups[side],i=group.findIndex(x=>x.speaker===row.speaker);
  if(group.length>1&&i>=0){const widths=group.map(x=>editorPoseWidth(x,r,m,session));
   const centers=editorGroupCenters(widths,side);
   if(group.length===2&&Number.isFinite(group[1-i].actorX)){
    const fixed=group[1-i].actorX,space=Math.min(23,(widths[0]+widths[1])/2+1);
    if(Math.abs(fixed-centers[i])<space){
     const mid=side==='right'?75:25;
     centers[i]=Math.max(9,Math.min(91,fixed+(fixed<mid?space:-space)));
    }
   }
   adjusted.actorX=centers[i];}
 }
 const frame=m?.dialogueFrame(adjusted,r.width,r.height,row.thought?session.target:null,100,100)||{size:110,w:68.75,left:(row.side==='left'?25:75)-34.375,top:-10,floor:100,flip:row.side==='right'};
 return editorGroupFrame(frame,session.scale,session.x,session.y);
}
function editorAlignArt(actor,row,loaded=false){
 const m=window.algarCharacterManager,f=actor.frame;if(!m||!f||!actor.loadedSrc)return;
 const r=betaRoot.getBoundingClientRect();
 actor.art.style.transform=m.dialogueTransform(row.speaker,actor.loadedSrc,f.w*r.width/100,f.size*r.height/100,loaded?actor.image:null);
}
let crystalVoiceBuffer,crystalVoiceSample;
function prepareCrystalVoice(){
 prepareSound();
 if(!actx)return;
 crystalVoiceBuffer??=fetch('assets/sounds/crystal-voice.mp3')
  .then(r=>{if(!r.ok)throw Error('Crystal voice');return r.arrayBuffer();})
  .then(bytes=>actx.decodeAudioData(bytes))
  .then(buffer=>crystalVoiceSample=buffer)
  .catch(()=>{crystalVoiceBuffer=null;return null;});
}
function stopCrystalVoice(actor){
 actor.voiceTicket=null;
 if(!actor.crystalVoice)return;
 try{actor.crystalVoice.stop();}catch{}
 actor.crystalVoice=null;
}
// One set of small repeating alpha maps for every call. The portrait keeps
// its own calibrated circular mask, including its feathered edge.
let callRevealFrames;
function makeCallRevealFrames(){
 const tile=document.createElement('canvas');
 tile.width=tile.height=96;
 const ctx=tile.getContext('2d'),frames=[];
 if(!ctx)return [{opacity:0},{opacity:1}];
 const pixels=ctx.createImageData(96,96),onset=[];
 for(let y=0;y<96;y++)for(let x=0;x<96;x++){
  const u=x*Math.PI/48,v=y*Math.PI/48;
  onset.push(.42+.15*Math.sin(3*u+2*v)+.14*Math.sin(4*v-u)+.12*Math.cos(7*u-5*v)+.19*(Math.random()-.5));
 }
 for(let step=0;step<=18;step++){
  const t=step/18;
  for(let i=0;i<onset.length;i++)pixels.data[4*i+3]=step===0?0:step===18?255:255*(t-onset[i]+.13*Math.sin(i+step*2.7)*(1-t))/.22;
  ctx.putImageData(pixels,0,0);
  const mask='url("'+tile.toDataURL()+'")';
  frames.push({maskImage:mask,webkitMaskImage:mask,opacity:Math.min(1,t*3),filter:'brightness('+(1+.68*Math.sin(Math.PI*t))+')'});
 }
 return frames;
}
// Use the ringing part of the same chord. The pitch settles as the call fades.
function playCallExit(){
 if(!crystalVoiceSample||!actx||volume<=0)return;
 const voice=actx.createBufferSource(),gain=actx.createGain(),now=actx.currentTime;
 voice.buffer=crystalVoiceSample;
 voice.playbackRate.setValueAtTime(1,now);
 voice.playbackRate.linearRampToValueAtTime(.84,now+.68);
 const peak=.84*Math.min(1,volume/100);
 gain.gain.setValueAtTime(0,now);
 gain.gain.linearRampToValueAtTime(peak,now+.065);
 gain.gain.exponentialRampToValueAtTime(peak*.018,now+1.12);
 gain.gain.linearRampToValueAtTime(0,now+1.24);
 voice.connect(gain);gain.connect(actx.destination);activeSources.add(voice);
 voice.onended=()=>{activeSources.delete(voice);voice.disconnect();gain.disconnect();};
 voice.start(now,.39);voice.stop(now+1.25);
}
function endProjection(actor,closing=false){
 const ring=closing&&actor.projectionKind==='call';
 actor.projectionKind='';
 actor.reveal?.cancel();actor.reveal=null;
 stopCrystalVoice(actor);
 if(ring)playCallExit();
}
function syncProjection(actor,session){
 const img=actor.image;
 if(session.layout||session.finishing||actor.exiting||editorDialogue!==session)return;
 const kind=actor.node.hidden?'':actor.row?.rowType==='call'?'call':actor.row?.magicAudio?'magic-'+session.rows.indexOf(actor.row):'';
 if(actor.projectionKind===kind)return;
 endProjection(actor,!actor.node.hidden);
 if(!kind||!img.complete||!img.naturalWidth||img.getAttribute('src')!==actor.loadedUrl)return;
 actor.projectionKind=kind;
 if(kind==='call'&&editorMotionEnabled()&&actor.art.animate){
  callRevealFrames??=makeCallRevealFrames();
  actor.reveal=actor.art.animate(callRevealFrames,{duration:980,easing:'ease-in-out'});
 }
 playCrystalVoice(actor,session);
}
async function playCrystalVoice(actor,session){
 const ticket=actor.voiceTicket={};
 const buffer=await crystalVoiceBuffer;
 if(!buffer||editorDialogue!==session||session.finishing||actor.exiting||
    actor.voiceTicket!==ticket||!actor.node.isConnected||actor.node.hidden||volume<=0)return;
 const voice=actx.createBufferSource(),gain=actx.createGain();
 voice.buffer=buffer;gain.gain.value=Math.min(1,volume/100);
 voice.connect(gain);gain.connect(actx.destination);
 actor.crystalVoice=voice;activeSources.add(voice);
 voice.onended=()=>{
  activeSources.delete(voice);voice.disconnect();gain.disconnect();
  if(actor.crystalVoice===voice)actor.crystalVoice=null;
 };
 voice.start();
}
function editorSetImage(actor,row,session){
 const options=editorPose(row,session),first=options[0],img=actor.image;
 if(!first){actor.node.hidden=true;return;}
 actor.node.hidden=false;
 if(actor.src===first.src&&actor.loadedSrc&&img.getAttribute('src')===actor.loadedUrl){editorAlignArt(actor,row,true);return;}

 actor.src=first.src;let index=0;const generation=(actor.poseGeneration||0)+1;actor.poseGeneration=generation;
 const ghost=actor.poseGhost;
 const paint=()=>{const option=options[index];if(!option){endProjection(actor);actor.node.hidden=true;actor.loadedSrc='';img.removeAttribute('src');ghost?.remove();actor.poseGhost=null;flushActorExits(session);return;}actor.loadedSrc=option.src;actor.loadedUrl=option.url;editorAlignArt(actor,row,false);img.src=option.url;};
 const loaded=img.onload;img.onload=()=>{if(editorDialogue!==session||actor.poseGeneration!==generation)return;loaded?.();if(ghost&&actor.poseGhost===ghost){actor.poseGhost=null;img.style.opacity='1';try{img.animate([{opacity:0},{opacity:1}],{duration:editorActorDuration,easing:'ease-in-out'});const fade=ghost.animate([{opacity:1},{opacity:0}],{duration:editorActorDuration,easing:'ease-in-out',fill:'forwards'});fade.onfinish=()=>ghost.remove();fade.oncancel=()=>ghost.remove();}catch{ghost.remove();}}};
 img.onerror=()=>{if(editorDialogue!==session||actor.poseGeneration!==generation)return;index++;paint();};paint();
 if(ghost){img.style.opacity='0';if(img.complete&&img.naturalWidth)queueMicrotask(()=>{if(actor.poseGhost===ghost&&actor.poseGeneration===generation)img.onload?.();});}
}
function editorMakeActor(session,id){
 const node=document.createElement('div'),art=document.createElement('div'),image=document.createElement('img');node.className='ae-dialogue-person';node.dataset.speaker=id;node.style.cssText='position:absolute;overflow:hidden;pointer-events:none;transform-origin:center bottom;';
 art.style.cssText='position:absolute;inset:0;transform-origin:center bottom;pointer-events:none;';
 image.alt='';image.decoding='async';image.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center bottom;pointer-events:none;';art.append(image);node.append(art);editorActor.append(node);const a={node,art,image,src:'',row:null};session.actors.set(id,a);return a;
}
const editorActorDuration=320;
function editorMotionEnabled(){return motion&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches;}
function editorActorOuter(row,s,f,opponentX){
 const center=f.left+f.w/2;
 if(Number.isFinite(opponentX)&&Math.abs(center-opponentX)>.01)return center<opponentX?'left':'right';
 const candidates=s.roster.filter(x=>x.speaker!==row.speaker).map(x=>{const frame=editorPosition(s.last.get(x.speaker)||x,s,false);return {x:frame.left+frame.w/2,side:x.side};}).filter(x=>Math.abs(x.x-center)>.01);
 const opposite=candidates.filter(x=>x.side!==row.side),list=opposite.length?opposite:candidates;
 list.sort((a,b)=>Math.abs(a.x-center)-Math.abs(b.x-center));
 return list.length?(center<list[0].x?'left':'right'):(row.side==='right'?'right':'left');
}
function editorRemoveActor(s,actor){
 endProjection(actor);clearTimeout(actor.exitTimer);actor.poseGhost?.remove();actor.image.onerror=null;actor.image.onload=null;actor.image.removeAttribute('src');actor.node.remove();
 if(s.actors.get(actor.node.dataset.speaker)===actor)s.actors.delete(actor.node.dataset.speaker);
}
// Exits and entrances are committed together when the incoming artwork is ready.
function queueActorExit(s,actor){
 if(!actor||actor.exiting)return;
 if(!editorMotionEnabled()){editorDismissActor(s,actor);return;}
 (s.pendingExits??=new Set()).add(actor);
}
function flushActorExits(s){
 if(!s.pendingExits?.size||s!==editorDialogue||s.painting)return;
 const incoming=s.actors.get(s.enteringSpeaker);
 if(incoming&&!incoming.node.hidden&&!s.pendingExits.has(incoming)&&
    (!incoming.image.complete||!incoming.image.naturalWidth))return;
 for(const actor of s.pendingExits)editorDismissActor(s,actor);
 s.pendingExits.clear();
}
function prepareNextPortrait(s){
 if(s.layout||s.guardChoiceWaiting)return;
 const row=s.rows[s.index+1];
 if(!row||row.stageEffect||row.rowType==='choices'||row.nativeRemote)return;
 const url=editorPose(row,s)[0]?.url;
 if(!url||url===s.preload?.getAttribute('src'))return;
 const image=s.preload=new Image();
 image.decoding='async';image.src=url;
 image.decode?.().catch(()=>{});
}
function fixedCallPortrait(s,row){
 if(row.rowType==='call'||row.nativeCall)return true;
 const current=s.rows[s.index];
 if(current?.rowType==='call'&&s.rows[s.index-1]?.speaker===row.speaker)return true;
 return current?.speaker===row.speaker&&s.rows[s.index+1]?.rowType==='call';
}
function editorDismissActor(s,actor){
 if(!actor||actor.exiting)return;
 window.algarMagic.release(s,actor,editorActor);
 endProjection(actor,!s.layout);
 if(!editorMotionEnabled()||actor.node.hidden||actor.node.classList.contains('ae-entering')){editorRemoveActor(s,actor);return;}
 actor.exiting=true;actor.node.classList.add('ae-exiting');
 actor.exitTimer=setTimeout(()=>{if(editorDialogue===s&&actor.exiting)editorRemoveActor(s,actor);},editorActorDuration+20);
}
function editorRevealActor(actor,s){
 if(editorDialogue!==s||actor.exiting||!actor.node.classList.contains('ae-entering'))return;
 // A portrait must actually be loaded before fading in; the position is already calibrated.
 if(!actor.image.complete||!actor.image.naturalWidth)return;
 void actor.node.offsetWidth;
 actor.node.classList.remove('ae-entering');
}
// Call masks use the unscaled source-image coordinates, not stage coordinates.
function callMaskValues(row={}){
 const limit=(v,min,max,fallback)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback;
 return {callMaskX:limit(row.callMaskX,0,100,50),callMaskY:limit(row.callMaskY,0,100,28),callMaskRadius:limit(row.callMaskRadius,5,100,38),callMaskSoftness:limit(row.callMaskSoftness,5,100,55)};
}
function callMaskGeometry(row,img,bottom=false){
 const v=callMaskValues(row),w=img.clientWidth,h=img.clientHeight,iw=img.naturalWidth,ih=img.naturalHeight;
 if(!w||!h||!iw||!ih)return null;
 const scale=Math.min(w/iw,h/ih),width=iw*scale,height=ih*scale,left=(w-width)/2,top=bottom?h-height:(h-height)/2;
 return {x:left+width*v.callMaskX/100,y:top+height*v.callMaskY/100,r:Math.min(width,height)*v.callMaskRadius/100,softness:v.callMaskSoftness};
}
function callMaskGradient(row,img,bottom=false){
 const g=callMaskGeometry(row,img,bottom);
 if(!g)return 'radial-gradient(circle closest-side at 50% 28%,rgba(0,0,0,.8) 0%,transparent 100%)';
 return 'radial-gradient(circle '+g.r+'px at '+g.x+'px '+g.y+'px,rgba(0,0,0,.82) 0%,rgba(0,0,0,.82) '+(100-g.softness)+'%,transparent 100%)';
}
window.algarCallMask={values:callMaskValues,geometry:callMaskGeometry,gradient:callMaskGradient};
function editorActorMask(actor){
 const el=actor.node,img=actor.image,quiet=el.classList.contains('ae-listening'),projected=actor.row?.rowType==='call';
 let mask='none';
 if(projected){
  // Mask the existing alpha silhouette only; no opaque portrait background.
  mask=callMaskGradient(actor.row,img,true);
 }else if(quiet){
  const w=el.clientWidth,h=el.clientHeight;
  const fraction=w&&h&&img.naturalWidth&&img.naturalHeight?Math.min(1,h*img.naturalWidth/(w*img.naturalHeight)):1;
  const outer=Math.max(0,(1-fraction)*50);
  // The mask must travel and scale with the image, not clip the parent box.
  const fadeLeft=(el.dataset.outer==='left')!==!!actor.frame?.flip;
  mask='linear-gradient(to '+(fadeLeft?'right':'left')+',transparent '+outer+'%,#000 50%,#000 100%)';
 }
 el.style.maskImage='none';el.style.webkitMaskImage='none';
 el.style.filter='none';
 img.style.maskImage=mask;img.style.webkitMaskImage=mask;
 img.style.filter=projected?'grayscale(1) sepia(1) saturate(2.5) hue-rotate(115deg) brightness(1.14) drop-shadow(0 0 .30cqw #56e9c9aa)':quiet?'saturate(.3)':'none';img.style.transition=el.classList.contains('ae-no-motion')?'none':'filter .22s ease';
}
function editorPaintActor(actor,row,session,common,active,opponentX){
 const pair=session.pair,projected=pair?.projection.speaker===row.speaker;
 const locked=projected||pair?.host.speaker===row.speaker||fixedCallPortrait(session,row);
 const f=editorPosition(row,session,common),first=!actor.row;
 if(projected){const flip=f.flip;Object.assign(f,pinnedFrame(pair.host,pair.projection.callOffset,session),{flip});}
 actor.node.style.translate=locked?'0 0':'';
 actor.node.style.opacity=session.layout?.callPrevious&&session.layout.host?.speaker===row.speaker?'.45':'';

 const nextPose=editorPose(row,session)[0]?.src,changed=!!actor.src&&!!nextPose&&actor.src!==nextPose;
 // Snapshot the old calibrated portrait before changing its geometry. A
 // same-speaker pose change uses the same crossfade as any other pose change.
 if(changed&&!session.layout&&editorMotionEnabled()&&actor.image.complete&&actor.image.naturalWidth&&actor.frame){
  actor.poseGhost?.remove();const ghost=actor.node.cloneNode(true);ghost.querySelectorAll('.ae-magic').forEach(n=>n.remove());ghost.removeAttribute('data-speaker');ghost.setAttribute('aria-hidden','true');ghost.classList.add('ae-pose-ghost');ghost.classList.remove('ae-entering','ae-exiting');ghost.style.transition='none';ghost.style.pointerEvents='none';ghost.style.zIndex=actor.node.style.zIndex;ghost.querySelectorAll('img').forEach(im=>{im.style.opacity='1';});actor.node.before(ghost);actor.poseGhost=ghost;
 }else if(changed){actor.poseGhost?.remove();actor.poseGhost=null;actor.image.style.opacity='1';}
 actor.frame=f;actor.row=row;
 const el=actor.node;el.style.left=f.left+'%';el.style.top=f.top+'%';el.style.width=f.w+'%';el.style.height=f.size+'%';el.style.overflow='visible';el.style.clipPath='none';actor.art.style.scale=f.flip?'-1 1':'1 1';el.style.zIndex=active?String(session.roster.length+2):String(1+Math.max(0,session.roster.findIndex(x=>x.speaker===row.speaker)));
 if(projected)el.style.zIndex=String(session.roster.length+3);
 const quiet=!locked&&!common&&!session.layout&&!active,animate=!session.layout&&editorMotionEnabled();
 if(actor.exiting){clearTimeout(actor.exitTimer);actor.exiting=false;el.classList.remove('ae-exiting');}
 el.dataset.outer=editorActorOuter(row,session,f,active?null:opponentX);
 el.classList.toggle('ae-no-motion',!animate);
 el.classList.toggle('ae-listening',quiet);el.classList.toggle('ae-call-projection',row.rowType==='call');
 if(first&&animate)el.classList.add('ae-entering');
 if(changed||!actor.src||!actor.poseGhost)actor.image.onload=()=>{if(editorDialogue===session){editorAlignArt(actor,actor.row,true);editorActorMask(actor);editorRevealActor(actor,session);flushActorExits(session);syncProjection(actor,session);}};
 if(!session.layout&&!actor.projectionKind&&(row.rowType==='call'||row.magicAudio))prepareCrystalVoice();
 editorSetImage(actor,row,session);
 syncProjection(actor,session);
 editorActorMask(actor);
 if(!animate)el.classList.remove('ae-entering');
 else editorRevealActor(actor,session);
 return f;
}
function editorPreviousPose(session){
 const callPrevious=session.layout?.callPrevious,previous=callPrevious||session.layout?.previous;
 if(!previous||(!callPrevious&&previous.speaker!==session.rows[0]?.speaker))return;
 // A pinned host is already drawn at the authored frame: no duplicate silhouette.
 if(callPrevious&&session.layout.host)return;
 const option=editorPose(previous,session)[0];if(!option)return;
 const ghost=document.createElement('div'),art=document.createElement('div'),image=document.createElement('img');ghost.setAttribute('aria-hidden','true');ghost.style.cssText='position:absolute;overflow:visible;pointer-events:none;'+(callPrevious?'z-index:0;opacity:.45;':'z-index:1000;opacity:.25;');
 art.style.cssText='position:absolute;inset:0;transform-origin:center bottom;pointer-events:none;';image.alt='';image.decoding='async';image.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center bottom;';art.append(image);ghost.append(art);editorActor.append(ghost);
 const paint=()=>{const f=editorPosition(previous,session,false),r=betaRoot.getBoundingClientRect();ghost.style.left=f.left+'%';ghost.style.top=f.top+'%';ghost.style.width=f.w+'%';ghost.style.height=f.size+'%';art.style.scale=f.flip?'-1 1':'1 1';art.style.transform=window.algarCharacterManager?.dialogueTransform(previous.speaker,option.src,f.w*r.width/100,f.size*r.height/100,image)||'none';};image.onload=paint;image.src=option.url;session.previousGhost=ghost;session.previousResize=paint;paint();
}
// A call crystal light is authored independently of the projection. No old call
// acquires a light in playback until its layout has been saved.
const callGlowStyle=document.createElement('style');callGlowStyle.textContent=`
.ae-crystal-glow{position:absolute;z-index:1500;transform:translate(-50%,-50%);display:grid;place-items:center;pointer-events:none;touch-action:none;isolation:isolate}
.ae-crystal-glow[hidden]{display:none!important}
.ae-crystal-glow>i{position:absolute;width:var(--glow-diameter);height:var(--glow-diameter);border-radius:50%;pointer-events:none;background:radial-gradient(circle,#f0ffff 0%,#bafff7 7%,#66f8df 15%,#37c9ef9c 29%,#29e9b847 43%,#22bce61f 59%,transparent 73%);animation:ae-crystal-breathe 2.6s ease-in-out infinite;mix-blend-mode:screen}
.ae-crystal-glow>i::after{content:'';position:absolute;inset:23%;background:radial-gradient(ellipse at center,#eaffffcf,transparent 65%);transform:scaleX(.18) rotate(35deg);border-radius:50%;animation:ae-crystal-twinkle 3.4s ease-in-out infinite}
.ae-crystal-glow[data-edit=true]{z-index:10005;cursor:grab;pointer-events:auto;border:2px solid #83ffe2;border-radius:50%;background:#102f3940;box-shadow:0 0 0 2px #102e36,0 0 14px #59e4fa;box-sizing:border-box}
.ae-crystal-glow[data-edit=true]:active{cursor:grabbing}
.ae-crystal-glow[data-edit=true]::after{content:'';position:absolute;inset:0;background:linear-gradient(#fff,#fff) center/2px 22px no-repeat,linear-gradient(90deg,#fff,#fff) center/22px 2px no-repeat;pointer-events:none}
.ae-crystal-glow[data-edit=true]::before{content:'Мерцание · перетащи';position:absolute;left:50%;top:calc(100% + 6px);transform:translateX(-50%);white-space:nowrap;background:#102e36;color:#fff;padding:4px 7px;border-radius:4px;font:600 12px system-ui;pointer-events:none;box-shadow:0 1px 5px #000}
.ae-crystal-glow[data-edit=true][data-enabled=false]>i{visibility:hidden}
@keyframes ae-crystal-breathe{0%,100%{opacity:.68;transform:scale(.88)}38%{opacity:1;transform:scale(1.09)}64%{opacity:.78;transform:scale(.95)}81%{opacity:.91;transform:scale(1.02)}}
@keyframes ae-crystal-twinkle{0%,100%{opacity:.28}48%{opacity:.8}72%{opacity:.42}}
#stage.still .ae-crystal-glow>i,#stage.still .ae-crystal-glow>i::after{animation:none}
@media(prefers-reduced-motion:reduce){.ae-crystal-glow>i,.ae-crystal-glow>i::after{animation:none}}
`;document.head.append(callGlowStyle);
function callGlowAnchor(s,row,index){
 if(row.callGlowAnchor==='stage')return null;
 const prev=s.layout?(s.layout.host||s.layout.callPrevious):s.rows[index-1];
 const host=s.pair?.projection===row?s.pair.host:prev;
 return host&&host.speaker!==row.speaker&&host.rowType!=='call'&&host.rowType!=='choices'?host:null;
}
function callGlowFrame(s,row,index){
 const host=callGlowAnchor(s,row,index);
 if(!host)return {left:0,top:0,w:100,size:100,flip:false};
 return editorPosition(host,s,false);
}
function callGlowValues(row,frame){
 return {x:editorBound(row.callGlowX,-200,300,50),y:editorBound(row.callGlowY,-200,300,55),size:editorBound(row.callGlowSize,.5,20,5)};
}
function callGlowPoint(frame,v){
 return {x:frame.left+frame.w*(frame.flip?100-v.x:v.x)/100,y:frame.top+frame.size*v.y/100};
}
function callGlowCoordinates(frame,x,y){
 return {x:editorBound(frame.flip?100-(x-frame.left)*100/frame.w:(x-frame.left)*100/frame.w,-200,300,50),y:editorBound((y-frame.top)*100/frame.size,-200,300,55)};
}
function initCallGlow(s){
 const row=s.rows[0];if(!s.layout||s.layout.common||row.rowType!=='call')return;
 row.callGlowEnabled??=Number.isFinite(row.callGlowX)&&Number.isFinite(row.callGlowY);
 if(!row.callGlowAnchor)row.callGlowAnchor=callGlowAnchor(s,row,0)?'previous':'stage';
 const f=callGlowFrame(s,row,0),v=callGlowValues(row,f);
 if(!Number.isFinite(row.callGlowX)||!Number.isFinite(row.callGlowY)){
  const p=callGlowPoint(f,v),xy=callGlowCoordinates(f,Math.max(8,Math.min(92,p.x)),Math.max(10,Math.min(83,p.y)));
  row.callGlowX=xy.x;row.callGlowY=xy.y;
 }
 row.callGlowSize=v.size;
}
function renderCallGlow(s,row){
 const editing=!!s.layout&&!s.layout.common&&row.rowType==='call';
 const source=row.rowType==='call'?row:(!s.layout?s.pair?.projection:null);
 const previous=s.rows[s.index-1];
 const linked=s.layout?.chain||(source?.callAnchor&&previous?.magicChain?previous.magicEffects:s.pair?.host.magicEffects);
 s.callLightOverride=source?.callGlowEnabled&&linked?linked:null;
 window.algarMagic.syncLight(s);
 if(!source||s.layout?.magic||s.layout?.common||(!editing&&(source.callGlowEnabled===false||!Number.isFinite(source.callGlowX)||!Number.isFinite(source.callGlowY)))){
  if(s.callGlowNode)s.callGlowNode.hidden=true;return;
 }
 const index=s.rows.indexOf(source),f=callGlowFrame(s,source,index),v=callGlowValues(source,f),point=callGlowPoint(f,v);
 if(!s.callGlowNode){
  const node=document.createElement('div'),light=document.createElement('i');node.className='ae-crystal-glow';node.setAttribute('aria-hidden','true');node.append(light);
  if(editing){node.dataset.aeLayout='crystal-glow';root.append(node);}else editorActor.append(node);s.callGlowNode=node;
 }
 const node=s.callGlowNode,diameter=Math.max(2,betaRoot.clientHeight*v.size/100*(source.callGlowAnchor==='previous'?f.size/110:1));
 node.dataset.edit=String(editing);node.dataset.enabled=String(source.callGlowEnabled!==false);
 if(editing){
  const sceneRect=betaRoot.getBoundingClientRect(),rootRect=root.getBoundingClientRect(),sx=root.clientWidth/Math.max(1,rootRect.width),sy=root.clientHeight/Math.max(1,rootRect.height);
  const x=(sceneRect.left-rootRect.left+sceneRect.width*point.x/100)*sx,y=(sceneRect.top-rootRect.top+sceneRect.height*point.y/100)*sy;
  const hit=Math.max(42,Math.min(72,diameter));
  // Keep the handle reachable even if a previously saved position is off-screen.
  node.style.left=Math.max(hit/2,Math.min(root.clientWidth-hit/2,x))+'px';node.style.top=Math.max(hit/2,Math.min(root.clientHeight-hit/2-24,y))+'px';
  node.style.width=node.style.height=hit+'px';
 }else{node.style.left=point.x+'%';node.style.top=point.y+'%';node.style.width=node.style.height=diameter+'px';}
 node.style.setProperty('--glow-diameter',diameter+'px');node.hidden=source.callGlowEnabled===false;
}

function editorPreviousCallWindow(s){
 const previous=s.layout?.callPrevious;if(!previous||!previous.text?.trim())return;
 const ghost=document.createElement('aside'),label=document.createElement('strong'),text=document.createElement('p');
 ghost.dataset.aeLayout='call-previous';ghost.setAttribute('aria-hidden','true');
 ghost.style.cssText='position:absolute;z-index:5;pointer-events:none;left:11.5%;width:77%;bottom:4.2%;box-sizing:border-box;min-height:13%;max-height:64%;padding:1.65cqw 6.3cqw 1.35cqw 2.5cqw;display:flex;flex-direction:column;justify-content:center;background:#19151a;border:1px dashed #e6cc9e;border-radius:.45cqw;color:#f5e6ca;opacity:.45;transform-origin:center bottom;';
 label.style.cssText='position:absolute;top:0;transform:translateY(-56%);padding:.52cqw 1.5cqw;background:#2c2424;border:1px solid #e6cc9e;font:1.55cqw Georgia,serif;';
 label.style[previous.side==='right'?'right':'left']='2.1cqw';label.textContent=(s.chars.get(previous.speaker)?.name||previous.speaker)+' · предыдущая реплика';
 text.style.cssText='font-size:1.75cqw;line-height:1.38;margin:0;white-space:pre-wrap;overflow-wrap:anywhere;max-height:32cqw;overflow:hidden';text.textContent=previous.text;ghost.append(label,text);
 root.insertBefore(ghost,dialog);s.previousCallWindow=ghost;
 const resize=s.previousResize;s.previousResize=()=>{resize?.();ghost.style.transform='translate('+(previous.windowX||0)+'%,'+((previous.windowY||0)*betaRoot.getBoundingClientRect().height*.22/100)+'px) scale('+editorBound(previous.windowScale,50,140,100)/100+')';};s.previousResize();
}
function editorWindow(row){dialog.style.setProperty('--ae-window-x',(row.windowX||0)+'%');dialog.style.setProperty('--ae-window-y',((row.windowY||0)*betaRoot.getBoundingClientRect().height*.22/100)+'px');dialog.style.setProperty('--ae-window-scale',String(editorBound(row.windowScale,50,140,100)/100));}
// Full roster reserves stable positions, but only characters who have spoken are rendered during playback.
// Store offsets in the host's unflipped frame, before group scaling.
function callPlacement(row,s,host){
 const h=editorPosition(host,s),p=editorPosition(row,s);
 return {dx:(p.left+p.w/2-h.left-h.w/2)/h.w*(h.flip?-1:1),dy:(p.floor-h.floor)/h.size,ratio:p.size/h.size};
}
function pinnedFrame(host,offset,s){
 const h=editorPosition(host,s),w=h.w*offset.ratio,size=h.size*offset.ratio;
 const floor=h.floor+offset.dy*h.size;
 return {...h,size,w,floor,top:floor-size,left:h.left+h.w/2+(h.flip?-1:1)*offset.dx*h.w-w/2};
}
function initCallLayout(s){
 const host=s.layout?.host,row=s.rows[0];
 if(!host)return;
 const h=editorPosition(host,s),k=s.scale/100;
 const saved=row.callOffset;
 const p=saved?pinnedFrame(host,saved,s):null;
 const scale=p?p.size/k:Math.min(94,h.size/k*.72);
 const x=p?p.left+p.w/2:h.left+h.w*(h.flip?.21:.79);
 const floor=p?p.floor:h.top+h.size*.31+scale*k*(1-callMaskValues(row).callMaskY/100);
 row.actorX=editorBound(50+(x-50-s.x)/k,0,100,50);
 row.actorSize=editorBound(scale,10,200,90);
 row.actorOffsetY=editorBound((floor-100-s.y)/k,-100,100,0);
 row.actorFloor=row.actorY=null;
}
// Resolve adjacency before dropping empty cards from playback.
function playableDialogueLines(rows){
 return rows.flatMap((row,i)=>{
  if(!dialogueRowPlayable(row))return [];
  if(row.magicOnly&&row.magicAnchor&&!dialogueRowPlayable(rows[i-1]))return [];
  if(row.rowType==='call'&&row.callAnchor&&!dialogueRowPlayable(rows[i-1]))return [{...row,callAnchor:''}];
  return [row];
 });
}
function callPair(s,row,index=s.index){
 if(row?.rowType!=='call'||!row.callAnchor||!row.callOffset)return null;
 const host=s.rows[index-1];
 if(!host||host.stageEffect||host.speaker===row.speaker||host.rowType==='choices'||host.rowType==='call')return null;
 return {host,projection:row};
}
function callRoster(s,row){
 if(s.layout?.host)return [s.layout.host,row];
 if(s.layout)return [row];
 const pair=callPair(s,row);
 if(pair)s.pair=pair;
 else if(s.pair?.projection.speaker===row.speaker&&row.rowType!=='call')s.pair=null;
 if(s.pair){
  const {host,projection}=s.pair;
  s.last.set(host.speaker,host);
  // Keep the selected pose and frame of the holder for the entire connection.
  if(row.speaker===projection.speaker&&row.rowType==='call')s.last.set(row.speaker,{...row,side:projection.side});
  else s.last.set(projection.speaker,s.last.get(projection.speaker)?.rowType==='call'?s.last.get(projection.speaker):projection);
  if(row.speaker===host.speaker||row.speaker===projection.speaker)return;
 }
 s.last.set(row.speaker,row);
}
function editorVisibleRoster(s,row,common){
 if(common){const latest=new Map();for(let i=0;i<=s.index;i++)latest.set(s.rows[i].speaker,s.rows[i]);return s.roster.map(first=>latest.get(first.speaker)||first);}
 const preview=callRoster(s,row);
 if(preview)return preview;
 return s.roster.filter(first=>s.last.has(first.speaker)&&!s.last.get(first.speaker).nativeRemote).map(first=>s.last.get(first.speaker));
}
// A checked line dismisses only its own speaker when the player advances.
function editorCompleteLine(s){
 const row=s.rows[s.index];
 if(!row||row.stageEffect)return;
 if(row.rowType==='call'&&row.hideAfter){
  if(s.pair?.projection.speaker===row.speaker)s.pair=null;
 }else if(s.pair?.host.speaker===row.speaker)return;
 if(!row.hideAfter)return;
 if(callPair(s,s.rows[s.index+1],s.index+1))return;
 s.last.delete(row.speaker);
 const actor=s.actors.get(row.speaker);
 queueActorExit(s,actor);
}
// BETA 3.17 — one choice at the end of the first guard conversation.
const guardChoiceOptions={
 ru:[
 ['А если мы сделаем вид, что меня нет в списке?','Каор, даже не начинай. Ты прекрасно знаешь, чем это для меня закончится.'],
 ['Кто именно запретил мне допрос?','Распоряжение руководства. Если хочешь оспорить его, обращайся к мистеру Кельту.'],
 ['Ладно. Не хочу создавать тебе проблем.','Спасибо, Ирэль. Я бы помог, если бы мог.']
 ],
 en:[
 ['What if we pretend I’m not on the list?','Kaor, don’t even start. You know perfectly well how that would end for me.'],
 ['Who exactly barred me from questioning him?','Management’s orders. If you want to contest them, speak to Mr Kelt.'],
 ['All right. I don’t want to get you in trouble.','Thanks, Irel. I’d help if I could.']
 ],
 es:[
 ['¿Y si hacemos como si no estuviera en la lista?','Kaor, ni se te ocurra. Sabes perfectamente cómo acabaría eso para mí.'],
 ['¿Quién me ha prohibido interrogarlo exactamente?','Órdenes de la dirección. Si quieres impugnarlas, habla con el señor Kelt.'],
 ['De acuerdo. No quiero meterte en problemas.','Gracias, Irel. Te ayudaría si pudiera.']
 ]};
const guardChoicePanel=document.createElement('section');
guardChoicePanel.id='guard-reply-choice';guardChoicePanel.dataset.aeLayout='guard-choice';guardChoicePanel.hidden=true;guardChoicePanel.setAttribute('role','group');dialog.append(guardChoicePanel);guardChoicePanel.addEventListener('click',ev=>ev.stopPropagation());
const guardChoiceStyle=document.createElement('style');guardChoiceStyle.textContent=`
#stage #prologue #guard-reply-choice[hidden]{display:none!important}
#stage #prologue #p-dialogue.ae-answering:not(.dh-history){display:flex!important;flex-direction:column;cursor:default}
#stage #prologue #p-dialogue.ae-answering #guard-reply-choice:not([hidden]){visibility:visible!important;opacity:1!important;pointer-events:auto!important}
#stage #prologue #p-dialogue.ae-answering:not(.dh-history)>#p-text{display:none!important}
#stage #prologue #guard-reply-choice:not([hidden]){position:relative;z-index:2;display:flex;flex-direction:column;gap:.52cqw;width:100%;box-sizing:border-box;pointer-events:auto;color:var(--voice-light,#f5e9d8);max-height:34cqw;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y}
#stage #prologue #guard-reply-choice .ae-choice-group{display:flex;flex-direction:column;gap:.35cqw;min-width:0}
#stage #prologue #guard-reply-choice h3{margin:0 0 .25cqw;font:600 clamp(11px,1.05cqw,20px)/1.25 system-ui;color:var(--voice-light,#dbc6a0)}
#stage #prologue #guard-reply-choice button{display:block;position:relative;width:100%;margin:0;padding:.6cqw .85cqw;min-height:30px;box-sizing:border-box;color:#fff4e3;background:rgba(255,255,255,.045);border:1px solid var(--voice,#a48f6d);border-radius:.32cqw;text-align:left;font:400 clamp(12px,1.42cqw,28px)/1.3 system-ui;cursor:pointer;white-space:normal;touch-action:manipulation;pointer-events:auto}
#stage #prologue #guard-reply-choice button:hover,#stage #prologue #guard-reply-choice button:focus-visible{background:rgba(255,255,255,.13);outline:1px solid var(--voice-light,#94d6ce)}
#stage #prologue #p-dialogue.dh-history #guard-reply-choice:not([hidden]){max-height:none;overflow:visible;flex:none;gap:1.1cqw;padding:1.15cqw 0 0}
#stage #prologue #p-dialogue.dh-history #guard-reply-choice .ae-choice-group{width:75%;align-self:flex-start;border:1px solid var(--voice,#a48f6d);border-radius:.55cqw;background:linear-gradient(145deg,#25343aef,#172029f5);padding:.8cqw;box-shadow:0 .25cqw .65cqw #0007}
#stage #prologue #p-dialogue.dh-history #guard-reply-choice .ae-choice-group[data-side=right]{align-self:flex-end}
#stage #prologue #p-dialogue.dh-history #guard-reply-choice button{font-size:clamp(11px,1.25cqw,25px)}
#stage #prologue.ae-native-edit-play :is(#p-alan,#rem201-irel-guard,#beta-office-actors,#p-katrin-pose,#committee-katrin-actors,#cast-story,#prologue-thought-portrait){visibility:hidden!important}
@media(max-width:600px){#stage #prologue #guard-reply-choice button{padding:4px 6px;min-height:24px;font-size:clamp(10px,2.1cqw,14px)}}
`;document.head.append(guardChoiceStyle);
function closeGuardReplyChoice(){choiceEntranceAnimation?.cancel();choiceEntranceAnimation=null;priorReplyFrame.hidden=true;replyThread.hidden=true;priorReplyFrame.getAnimations?.().forEach(a=>a.cancel());replyThread.getAnimations?.().forEach(a=>a.cancel());guardChoicePanel.getAnimations?.().forEach(a=>a.cancel());dialog.classList.remove('ae-linked-choice');guardChoicePanel.hidden=true;guardChoicePanel.replaceChildren();if(guardChoicePanel.parentElement!==dialog)dialog.append(guardChoicePanel);dialog.classList.remove('ae-answering');}
// BETA 3.19 — relationship mood is independent for every interlocutor.
const moodState=new Map();window.algarJournalMood=id=>{const m=moodState.get(id);return !m?'Отношение пока неясно':m.quarrel?'В ссоре':m.value>=70?'Дружелюбное':m.value<=30?'Напряжённое':'Сдержанное';};let moodKeep=0;
const interactionTestMood=new Map(),interactionTestMemory=new Map();
const isInteractionTest=id=>/^custom:interaction-test(?:-\d+)?$/.test(id||'');
const moodDefaults={alan:50,katrin:35,kelt:70,el:50};
// BETA 3.20 — authored, weighted consequences; the visible mood is not a guarantee.
const moodChoiceMemory=new Map();
function moodOutcomePick(options,mood,roll,baseWeight=100){
 const candidates=(Array.isArray(options)?options:[]).filter(o=>o&&Number(o.weight)>0&&mood>=Math.min(o.min??0,o.max??100)&&mood<=Math.max(o.min??0,o.max??100));
 const weighted=[{value:null,weight:Math.max(1,Number(baseWeight)||100)},...candidates.map(o=>({value:o,weight:Number(o.weight)}))];
 let n=Math.max(0,Math.min(.999999999,roll))*weighted.reduce((sum,o)=>sum+o.weight,0);
 for(const o of weighted){n-=o.weight;if(n<0)return o.value;}return weighted.at(-1).value;
}
function moodChoiceKey(s,row,option,responder){return JSON.stringify([s.moodScope||'',row.speaker,row.text,responder,option.speaker||'irel',option.text]);}
function moodChoiceRecord(s,key){
 let r=s.moodMemory.get(key);if(!r){r={roll:Math.random(),quarrelRoll:Math.random(),rewarded:false};s.moodMemory.set(key,r);}return r;
}
function guardDefaultOutcomes(i){
 const replies={
 ru:['Не испытывай моё терпение, Каор. И без тебя хватает неприятностей.','Попробуй поговорить с Кельтом. Я не вправе обсуждать распоряжения руководства.','Не думай, что этим ты изменишь правила. Но спасибо.'],
 en:['Don’t test my patience, Kaor. I have enough trouble already.','Try speaking with Kelt. I’m not authorized to discuss management’s orders.','Don’t think that changes the rules. But thank you.'],
 es:['No pongas a prueba mi paciencia, Kaor. Ya tengo suficientes problemas.','Intenta hablar con Kelt. No estoy autorizado a discutir las órdenes de la dirección.','No creas que eso cambia las reglas. Pero gracias.']
 };
 return [{min:0,max:100,weight:60,reply:(replies[lang]||replies.ru)[i],target:''}];
}
function moodDefaultQuarrelOutcomes(id){
 if(id!=='alan')return [];
 return [{min:0,max:100,weight:55,reply:moodLocal('Хватит, Каор! Это распоряжение руководства, а не моя прихоть. Иди к Кельту, если так хочешь во всём разобраться.','Enough, Kaor! Those are management’s orders, not my whim. Go to Kelt if you want to get to the bottom of it.','¡Basta, Kaor! Son órdenes de la dirección, no un capricho mío. Ve a ver a Kelt si quieres aclararlo todo.'),target:JSON.stringify(['finish'])}];
}
function moodDefault(id){return moodDefaults[id]??50;}
function moodConfig(id){return window.algarBetaMoodConfig?.(id)||{};}
function moodGet(store,id){if(!store.has(id)){const cfg=moodConfig(id);store.set(id,{value:Number.isFinite(cfg.moodStart)?Math.max(0,Math.min(100,cfg.moodStart)):moodDefault(id),angry:0,quarrel:false});}return store.get(id);}
function moodApply(state,delta,angry){
 const value=Math.max(0,Math.min(100,state.value+Math.max(-100,Math.min(100,Number(delta)||0))));
 const count=state.angry+(angry===true?1:0),quarrel=count>=3;
 return {value:quarrel?Math.min(value,20):value,angry:quarrel?0:count,quarrel};
}
window.algarBetaMoodTravel=fn=>{moodKeep++;try{return fn();}finally{moodKeep--;}};
const moodPriorStart=start;start=function(...args){if(!prologueActive&&!moodKeep){moodState.clear();moodChoiceMemory.clear();}return moodPriorStart.apply(this,args);};
const moodPanel=document.createElement('section');
moodPanel.id='algar-mood-panel';moodPanel.hidden=true;
const moodName=document.createElement('strong'),moodCaption=document.createElement('small'),moodLabel=document.createElement('span');
const moodTrack=document.createElement('div'),moodPointer=document.createElement('i');
moodTrack.setAttribute('role','meter');moodTrack.setAttribute('aria-valuemin','0');moodTrack.setAttribute('aria-valuemax','100');
moodTrack.append(moodPointer);moodPanel.append(moodName,moodTrack,moodCaption,moodLabel);
// Stay inside p-world: the dialogue is a sibling of p-world, not its child.
// A higher local stacking level puts the meter above the portraits.
betaRoot.append(moodPanel);
const moodStyle=document.createElement('style');moodStyle.textContent=`
#algar-mood-panel[hidden]{display:none!important}
#algar-mood-panel{
 position:absolute;z-index:5;top:7%;width:11.6%;height:51%;box-sizing:border-box;
 display:flex;flex-direction:column;align-items:center;text-align:center;pointer-events:none;
 padding:1cqw .38cqw;gap:.32cqw;color:#ffebc3;text-shadow:0 1px 3px #000;
 font:500 clamp(9px,1.04cqw,26px)/1.16 Georgia,serif;
 background:linear-gradient(to right,#0e111be6,#10131fb8 66%,transparent);
}
#algar-mood-panel[data-side=left]{left:var(--back-inset)}
#algar-mood-panel[data-side=right]{right:var(--back-inset);background:linear-gradient(to left,#0e111be6,#10131fb8 66%,transparent)}
#algar-mood-panel strong{font-size:1.13em;overflow-wrap:anywhere;max-width:100%}
#algar-mood-panel small{color:#ead8ba;font:400 .86em/1.2 system-ui}
#algar-mood-panel span{font-weight:bold;max-width:100%;overflow-wrap:anywhere}
#algar-mood-panel [role=meter]{position:relative;flex:1;min-height:2cqw;width:clamp(5px,.56cqw,16px);margin:.74cqw 0;border-radius:1cqw;
 background:linear-gradient(to bottom,#ed3d40,#e78040 25%,#efcf86 50%,#8bcba1 72%,#24c783);
 box-shadow:0 0 0 1px #e4c18588,0 0 .65cqw #000}
#algar-mood-panel i{position:absolute;top:50%;left:50%;width:clamp(8px,.94cqw,25px);aspect-ratio:1;transform:translate(-50%,-50%) rotate(45deg);background:#fff1c8;border:1px solid #6b461c;box-shadow:0 0 .45cqw #ffdb91}
`;document.head.append(moodStyle);
function moodLocal(ru,en,es){return ({ru,en,es})[lang]||ru;}
function moodLabelFor(m){
 if(m.quarrel)return moodLocal('Ссора','Quarrel','Pelea');
 if(m.value<15)return moodLocal('Агрессия','Aggression','Agresividad');
 if(m.value<30)return moodLocal('Враждебность','Hostility','Hostilidad');
 if(m.value<45)return moodLocal('Недоверие','Distrust','Desconfianza');
 if(m.value<60)return moodLocal('Нейтральное','Neutral','Neutral');
 if(m.value<75)return moodLocal('Симпатия','Warmth','Simpatía');
 if(m.value<90)return moodLocal('Доверие','Trust','Confianza');
 return moodLocal('Дружба · поможет без отказа','Friendship · always helps','Amistad · siempre ayuda');
}
const moodChangeDuration=2500;
let moodSlide=null,moodOwner=null,moodLeaving=false,moodShownWho='',moodValueMotion=null;
function playMoodChange(from,to){
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC||document.hidden)return;
  if(!actx)actx=new AC();actx.resume().catch(()=>{});
  const duration=moodChangeDuration/1000,rate=actx.sampleRate,b=actx.createBuffer(1,Math.ceil(rate*duration),rate),d=b.getChannelData(0);
  const up=to>=from;let phase=0;
  for(let i=0;i<d.length;i++){const t=i/rate,q=t/duration,p=q*q*(3-2*q);phase+=2*Math.PI*(up?390+240*p:550-240*p)/rate;const envelope=Math.min(1,t/.16)*Math.pow(1-q,1.3);d[i]=.20*(Math.sin(phase)+.26*Math.sin(phase*2)+.13*Math.sin(phase*3))*envelope*(.86+.14*Math.sin(2*Math.PI*3*t));}
  const src=actx.createBufferSource(),g=actx.createGain();src.buffer=b;g.gain.value=.65*Math.max(0,Math.min(1,volume/100));src.connect(g);g.connect(actx.destination);activeSources.add(src);src.onended=()=>{activeSources.delete(src);src.disconnect();g.disconnect();};src.start();
 }catch{}
}
function animateMoodChange(s,before,after){
 if(!before||!after||(before.value===after.value&&before.quarrel===after.quarrel))return;
 renderMood(s);
 moodValueMotion?.cancel();moodValueMotion=null;
 if(before.value!==after.value&&editorMotionEnabled()&&moodPointer.animate){
  const anim=moodValueMotion=moodPointer.animate([{top:before.value+'%'},{top:after.value+'%'}],{duration:moodChangeDuration,easing:'ease-in-out'});
  anim.onfinish=()=>{if(moodValueMotion===anim)moodValueMotion=null;};
 }
 playMoodChange(before.value,after.value);
}
function moveMood(out){
 const start=getComputedStyle(moodPanel).transform;
 moodSlide?.cancel();moodSlide=null;moodLeaving=out;
 const edge='translateX('+(moodPanel.dataset.side==='right'?1:-1)*(moodPanel.offsetWidth+Number(moodPanel.dataset.inset)*betaRoot.clientWidth/100+3)+'px)';
 if(!editorMotionEnabled()||!moodPanel.animate){moodPanel.hidden=out;return;}
 const from=start==='none'&&!out?edge:start;
 const slide=moodSlide=moodPanel.animate([{transform:from},{transform:out?edge:'translateX(0)'}],choiceMotionTiming);
 slide.onfinish=()=>{if(slide!==moodSlide)return;moodSlide=null;moodPanel.hidden=out;};
}
function hideMood(s,immediate=false){
 s.moodWho='';s.moodThrough=null;
 if(moodOwner!==s)return;
 if(immediate){moodSlide?.cancel();moodSlide=null;moodValueMotion?.cancel();moodValueMotion=null;moodShownWho='';moodPanel.hidden=true;moodOwner=null;}
 else if(!moodLeaving&&!moodPanel.hidden)moveMood(true);
}
function renderMood(s){
 const who=s.moodWho;
 if(!who||s.layout){hideMood(s);return;}
 const frame=s.actors.get(who)?.frame||editorPosition(choiceSpeakerRow(s.rows,s.index,who),s);
 const side=frame.flip?'right':'left';
 const enter=moodPanel.hidden||moodOwner!==s||moodLeaving||moodPanel.dataset.side!==side;
 if(enter&&(moodOwner!==s||moodPanel.dataset.side!==side)){moodSlide?.cancel();moodSlide=null;}
 if(moodOwner!==s||moodShownWho!==who){moodValueMotion?.cancel();moodValueMotion=null;}
 moodOwner=s;moodShownWho=who;moodPanel.dataset.side=side;
 const center=frame.left+frame.w/2;
 const inset=Math.max(0,(frame.flip?100-center:center)-frame.w*.23-11.6);
 moodPanel.dataset.inset=String(inset);
 moodPanel.style.setProperty('--back-inset',inset+'%');
 const m=moodGet(s.moodStore,who);
 moodName.textContent=s.chars.get(who)?.name||who;
 moodCaption.textContent=moodLocal('Отношение к вам','Attitude toward you','Actitud hacia ti');
 moodLabel.textContent=moodLabelFor(m);
 moodTrack.setAttribute('aria-label',moodName.textContent+' · '+moodCaption.textContent);
 moodTrack.setAttribute('aria-valuenow',String(m.value));moodTrack.setAttribute('aria-valuetext',moodLabel.textContent);
 moodPointer.style.transition='none';
 moodPointer.style.top=m.value+'%';
 moodPanel.hidden=false;
 if(enter)moveMood(false);
}
function choiceMoodTarget(option,current,previous){
 const id=option.responder||previous?.speaker||current.speaker;
 return id&&id!=='irel'?id:'';
}
function quarrelText(id){const cfg=moodConfig(id);if(cfg.quarrelText?.trim())return cfg.quarrelText;return id==='alan'?moodLocal('Каор, довольно. Я не собираюсь продолжать этот разговор.','Kaor, enough. I’m not continuing this conversation.','Kaor, basta. No voy a seguir con esta conversación.'):moodLocal('Достаточно. На этом наш разговор окончен.','Enough. This conversation is over.','Basta. Esta conversación ha terminado.');}
function defaultGuardChoices(){return (guardChoiceOptions[lang]||guardChoiceOptions.ru).map(([text,reply],i)=>({text,reply,speaker:'irel',responder:'alan',target:'',moodDelta:[-20,0,15][i],angry:i===0,outcomes:guardDefaultOutcomes(i)}));}
function guardExtraChoices(point,original){
 const first=point===0;
 const versions={
 ru:first?['Мне нужно поговорить с задержанным. Или мне теперь и это запрещено?','Алан, можно поговорить с задержанным, пожалуйста?']:['Я его задержала, а ты мне мешаешь. Может, займёшься своей работой?','Я понимаю, у тебя инструкции. Но мне важно поговорить с ним.'],
 en:first?['I need to speak to the detainee. Is that forbidden now too?','Alan, could I speak to the detainee, please?']:['I detained him, and you’re getting in my way. Why don’t you do your job?','I understand you have orders, but I need to speak to him.'],
 es:first?['Necesito hablar con el detenido. ¿Ahora también está prohibido?','Alan, ¿puedo hablar con el detenido, por favor?']:['Yo lo detuve y tú me estorbas. ¿Por qué no haces tu trabajo?','Entiendo que tienes órdenes, pero necesito hablar con él.']
 };
 const [hostile,kind]=versions[lang]||versions.ru;return [hostile,original.text,kind].map((text,i)=>({text,reply:'',speaker:'irel',responder:'alan',target:'',moodDelta:[-20,0,10][i],angry:i===0,pose:original.pose}));
}
function upgradeGuardMoodRows(rows){
 const raw=guardStoryRows('first',true);
 // Only replace the untouched original sequence; custom author edits remain intact.
 if(rows.length!==raw.length||rows.some((r,i)=>r.speaker!==raw[i].speaker||r.text!==raw[i].text)||(rows[0].choices?.length||rows[3].choices?.length))return rows;
 const copy=rows.map(r=>({...r}));
 copy[0].choices=guardExtraChoices(0,copy[1]);copy[3].choices=guardExtraChoices(3,copy[4]);
 return copy.filter((_,i)=>i!==1&&i!==4);
}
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
const priorReplyFrame=document.createElement('aside');priorReplyFrame.className='ae-prior-reply';priorReplyFrame.dataset.aeLayout='prior-reply';priorReplyFrame.hidden=true;priorReplyFrame.setAttribute('aria-hidden','true');root.append(priorReplyFrame);
const replyThread=document.createElement('div');replyThread.className='ae-reply-thread';replyThread.dataset.aeLayout='reply-thread';replyThread.hidden=true;root.append(replyThread);
function choiceDiamonds(parent){const d=document.createElement('span');d.className='ae-frame-diamonds';d.setAttribute('aria-hidden','true');for(let i=0;i<4;i++)d.append(document.createElement('i'));parent.append(d);return d;}
choiceDiamonds(dialog);
function previousChoiceLine(s){const row=s.rows[s.index];if(row?.noPrevious||s.index<1)return null;const p=s.rows[s.index-1];return p&&p.rowType!=='choices'&&p.text?.trim()?p:null;}
function snapshotChoiceContext(s,previous=previousChoiceLine(s)){if(!previous||s.presentation==='history'&&dialog.classList.contains('dh-history'))return null;
 const cs=getComputedStyle(dialog),bounds=dialog.getBoundingClientRect();
 return {row:previous,bounds,voice:cs.getPropertyValue('--voice').trim()||'#d3ad79',label:s.chars.get(previous.speaker)?.name||previous.speaker};
}
// Shared timing for classic and history choice transitions.
const choiceMotionTiming={duration:620,easing:'cubic-bezier(.30,.06,.22,1)'};
let choiceEntranceAnimation=null;
function priorChoiceMotionFrames(from,to){
 const dx=from.left-to.left,dy=from.top-to.top;
 // Uniform width-based scaling keeps glyphs and corner diamonds proportional.
 const scale=to.width>0?Math.max(.5,Math.min(2,from.width/to.width)):1;
 return [{transformOrigin:'0 0',transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')',opacity:1},{transformOrigin:'0 0',transform:'translate(0,0) scale(1)',opacity:.78}];
}
function markChoiceExchange(spoken){
 if(spoken.length===2&&spoken[0].speaker!==spoken[1].speaker){spoken[0].choiceSpoken=true;spoken[1].choiceResponse=true;}
 return spoken;
}
function placePriorReply(s,context,animate=false){
 if(!context||dialog.classList.contains('dh-history'))return;
 const sceneRect=root.getBoundingClientRect(),target=dialog.getBoundingClientRect();if(!sceneRect.width||!sceneRect.height)return;
 const gap=sceneRect.height*.035,topSpace=target.top-sceneRect.top-gap;
 if(topSpace<sceneRect.height*.09)return;
 priorReplyFrame.hidden=false;priorReplyFrame.style.setProperty('--voice',context.voice);priorReplyFrame.dataset.side=context.row.side||'left';priorReplyFrame.style.bottom=(sceneRect.bottom-target.top+gap)+'px';priorReplyFrame.style.maxHeight=Math.max(24,Math.min(topSpace-sceneRect.height*.025,sceneRect.height*.34))+'px';priorReplyFrame.replaceChildren();
 const label=document.createElement('div'),body=document.createElement('div');label.className='ae-prior-name';label.textContent=context.label;body.className='ae-prior-text';body.textContent=context.row.text;priorReplyFrame.append(label,body);choiceDiamonds(priorReplyFrame);
 const dest=priorReplyFrame.getBoundingClientRect(),x=Math.max(sceneRect.left+10,Math.min(sceneRect.right-10,context.row.side==='right'?dest.left+dest.width*.22:dest.right-dest.width*.22));
 replyThread.hidden=false;replyThread.style.left=(x-sceneRect.left)+'px';replyThread.style.top=(dest.bottom-sceneRect.top)+'px';replyThread.style.height=Math.max(0,target.top-dest.bottom)+'px';replyThread.style.color=context.voice;
 if(animate&&editorMotionEnabled()){
  priorReplyFrame.animate(priorChoiceMotionFrames(context.bounds,dest),choiceMotionTiming);
  replyThread.animate([{opacity:0,offset:0},{opacity:0,offset:.20},{opacity:.75,offset:1}],choiceMotionTiming);
 }
}
// The choice card owns its configured speaker and pose, independently of legacy answer data.
function choiceSpeakerRow(rows,index,id){
 const current=rows[index],prior=id===current.speaker?current:rows.slice(0,index).reverse().find(r=>r.speaker===id)||rows.find(r=>r.speaker===id)||{};
 const {choices,rowType,noPrevious,...rest}=prior;
 return {...rest,speaker:id,text:'',pose:prior.pose||'',side:prior.side||(id===current.speaker?current.side:current.side==='left'?'right':'left'),thought:false,hideAfter:false};
}
function choiceSpokenPose(current,option,fallback){
 const sameSpeaker=(option.speaker||'irel')===current.speaker;
 // The speaker keeps the block pose; old per-answer speaker overrides remain stored but inactive.
 return sameSpeaker?(current.pose||fallback):fallback;
}
function applyChoiceReactionPose(spoken,option,responder,make){
 if(!option.reactionPose||!responder||responder===spoken[0].speaker)return null;
 const response=spoken.find((r,i)=>i>0&&r.speaker===responder);
 if(response){response.pose=option.reactionPose;return null;}
 return {...make(responder,''),pose:option.reactionPose};
}
function openGuardReplyChoice(s){
 if(s!==editorDialogue||s.guardChoiceWaiting)return;
 const options=(s.rows[s.index].choices||[]).filter(o=>o.text?.trim());if(!options.length)return;
 const context=snapshotChoiceContext(s);
 s.guardChoiceWaiting=true;s.moodThrough=null;next.hidden=true;next.disabled=true;
 const current=s.rows[s.index],previous=previousChoiceLine(s),speakerRow=id=>choiceSpeakerRow(s.rows,s.index,id);
 const speakers=[...new Set(options.map(o=>o.speaker||'irel'))];
 const targets=options.map(o=>choiceMoodTarget(o,current,previous));
 s.moodWho=targets.includes(previous?.speaker)?previous.speaker:targets.find(Boolean)||'';
 s.choiceRow=speakerRow(current.speaker||speakers[0]);s.roster=editorRoster([...s.rows,...speakers.map(speakerRow)]);s.groups=editorGroupRows([...s.rows,...speakers.map(speakerRow)]);
 const title=previous?({ru:'Что ответить?',en:'What do you say?',es:'¿Qué respondes?'})[lang]:({ru:'Что сказать?',en:'What to say?',es:'¿Qué decir?'})[lang];guardChoicePanel.setAttribute('aria-label',title);guardChoicePanel.replaceChildren();const groups=new Map();
 for(const id of speakers){const group=document.createElement('section'),heading=document.createElement('h3');group.className='ae-choice-group';group.dataset.speaker=id;group.dataset.side=speakerRow(id).side;heading.textContent=(s.presentation==='history'||speakers.length>1?(s.chars.get(id)?.name||id)+' · ':'')+title;group.append(heading);choiceDiamonds(group);guardChoicePanel.append(group);groups.set(id,group);}
 for(const option of options){
  const button=document.createElement('button');button.type='button';button.textContent=option.text;
  const inspect=()=>{if(editorDialogue!==s||!s.guardChoiceWaiting)return;
   const who=choiceMoodTarget(option,current,previous);
   if(who!==s.moodWho){s.moodWho=who;renderMood(s);}
  };
  button.addEventListener('focus',inspect);
  button.addEventListener('pointerenter',ev=>{if(ev.pointerType==='mouse')inspect();});
  button.addEventListener('click',ev=>{
   ev.stopPropagation();if(editorDialogue!==s||!s.guardChoiceWaiting)return;
   const selectionOrigin={bounds:button.getBoundingClientRect(),historyBounds:window.algarBetaCaptureChoiceHistory?.()};
   s.guardChoiceWaiting=false;s.choiceRow=null;closeGuardReplyChoice();
   const current=s.rows[s.index];s.rows[s.index]={...current,choices:[]};
   const make=(speaker,text)=>{const prior=[...s.rows.slice(0,s.index+1)].reverse().find(r=>r.speaker===speaker)||{};const {choices,rowType,noPrevious,...rest}=prior;return {...rest,speaker,text,...(current.nativeSlot!=null?{nativeSlot:current.nativeSlot}:{}),pose:prior.pose||'',side:prior.side||(speaker===current.speaker?current.side:current.side==='left'?'right':'left'),thought:false,hideAfter:false};};
   const responder=option.responder||previous?.speaker||current.speaker;s.moodWho=choiceMoodTarget(option,current,previous);let quarrel=false,m=null,record=null;
   if(responder&&responder!=='irel'){const before=moodGet(s.moodStore,responder);record=moodChoiceRecord(s,moodChoiceKey(s,current,option,responder));const delta=Number(option.moodDelta)||0;m=moodApply(before,delta>0&&record.rewarded?0:delta,option.angry);if(delta>0)record.rewarded=true;s.moodStore.set(responder,m);quarrel=m.quarrel;try{animateMoodChange(s,before,m);}catch(error){console.warn('Mood feedback',error);}}
   const first=make(option.speaker||'irel',option.text);first.pose=choiceSpokenPose(current,option,first.pose);const spoken=[first];
   if(quarrel){const cfg=moodConfig(responder);const variant=moodOutcomePick(cfg.quarrelOutcomes??moodDefaultQuarrelOutcomes(responder),m.value,record.quarrelRoll,cfg.quarrelWeight);spoken.push(make(responder,variant?.reply?.trim()||quarrelText(responder)));s.rows.splice(s.index+1);s.choiceTarget=variant?.target||cfg.quarrelTarget||JSON.stringify(['finish']);}
   else{const variant=m?moodOutcomePick(option.outcomes,m.value,record.roll,option.outcomeWeight):null;const reply=variant?.reply?.trim()||option.reply;const target=variant?variant.target:option.target;if(reply?.trim())spoken.push(make(responder,reply));if(target){s.rows.splice(s.index+1);s.choiceTarget=target;}}
   const silentReaction=applyChoiceReactionPose(spoken,option,responder,make);
   markChoiceExchange(spoken);
   // A scripted answer can also be the next ordinary line in the conversation.
   const following=s.rows[s.index+1];
   s.moodThrough=spoken[1]||(following?.speaker===responder&&following.rowType!=='choices'&&!following.thought?following:first);
   s.directChoiceOrigin=spoken[0].choiceSpoken?selectionOrigin:null;
   s.rows.splice(s.index+1,0,...spoken);
   const actorRows=silentReaction?[...s.rows,silentReaction]:s.rows;
   s.roster=editorRoster(actorRows);s.groups=editorGroupRows(actorRows);
   if(silentReaction)s.last.set(silentReaction.speaker,silentReaction);
   // Register the selected line and apply the listener's reaction in the same transition.
   editorAdvanceDialogue();
   if(editorDialogue===s&&s.directChoiceOrigin&&s.rows[s.index]?.choiceSpoken)editorAdvanceDialogue();
  });groups.get(option.speaker||'irel').append(button);
 }
 dialog.classList.add('ae-answering');dialog.classList.toggle('ae-linked-choice',!!previous);guardChoicePanel.hidden=false;
 if(s.presentation==='history'&&!window.algarBetaMountReplyChoices?.(guardChoicePanel,!!previous)){dialog.classList.remove('dh-history','dh-edge-line');dialog.append(guardChoicePanel);}
 editorDialogueLine();s.choiceContext=context;placePriorReply(s,context,true);if(editorMotionEnabled()&&!dialog.classList.contains('dh-history'))choiceEntranceAnimation=dialog.animate([{translate:'0 4cqw',opacity:0},{translate:'0 0',opacity:1}],choiceMotionTiming);guardChoicePanel.querySelector('button')?.focus({preventScroll:true});
}

function editorDialogueLine(){
 const s=editorDialogue;if(!s||s.finishing)return;if(!s.layout&&!s.rows[s.index]?.stageEffect&&s.beforeLine&&s.preparedIndex!==s.index){s.preparedIndex=s.index;s.beforeLine(s,s.rows[s.index]);}if(!s.layout&&!s.guardChoiceWaiting&&s.rows[s.index]?.rowType==='choices'&&s.rows[s.index].choices?.some(o=>o.text?.trim())){openGuardReplyChoice(s);return;}const row=s.guardChoiceWaiting&&s.choiceRow?s.choiceRow:s.rows[s.index],common=!!s.layout?.common;
 if(row.stageEffect){
  if(s.callGlowNode)s.callGlowNode.hidden=true;
  dialog.hidden=true;next.disabled=true;
  window.algarMagic.render(s,row,root,editorMotionEnabled(),editorActor);
  if(!s.layout&&s.stageIndex!==s.index){
   s.stageIndex=s.index;
   if(row.magicAudio){prepareCrystalVoice();playCrystalVoice(s.stageVoice={node:editorActor},s);}
   const duration=Math.max(...row.magicEffects.map(f=>(!f.until&&f.magicSeconds)||1.608*100/(f.magicSpeed||100)+.85));
   s.stageTimer=setTimeout(()=>{if(editorDialogue===s&&s.rows[s.index]===row)editorAdvanceDialogue();},duration*1000);
  }
  return;
 }
 dialog.hidden=false;
 dialog.classList.toggle('ae-call-window',row.rowType==='call');
 {dialog.dataset.speaker=row.speaker;dialog.dataset.side=row.side;dialog.style.transform='';editorWindow(row);dialog.classList.toggle('thought-mode',!!row.thought);dialog.classList.remove('p-final');name.textContent=s.chars.get(row.speaker)?.name||row.speaker;line.textContent=row.text;next.hidden=false;}
 const roster=editorVisibleRoster(s,row,common);
 const focusFrame=editorPosition(row,s,common),focusX=focusFrame.left+focusFrame.w/2;
 s.enteringSpeaker=row.speaker;s.painting=true;
 for(const entry of roster){const a=s.actors.get(entry.speaker)||editorMakeActor(s,entry.speaker);
  s.pendingExits?.delete(a);
  const f=editorPaintActor(a,entry,s,common,entry.speaker===row.speaker,focusX);if(entry.speaker===row.speaker){s.frame=f;dialog.dataset.side=f.left+f.w/2<50?'left':'right';}}
 s.painting=false;flushActorExits(s);prepareNextPortrait(s);
 s.previousResize?.();s.updateFloorGuide?.();renderMood(s,row);renderCallGlow(s,row);
 window.algarMagic.render(s,s.layout?.chain?{magicEffects:s.layout.chain}:row,root,editorMotionEnabled(),editorActor);
 next.style.pointerEvents=s.layout?'none':'auto';next.disabled=!!s.layout||!!s.guardChoiceWaiting;if(s.guardChoiceWaiting)next.hidden=true;dialog.classList.remove('p-reveal');if(motion&&!s.layout&&!s.guardChoiceWaiting&&!row.choiceResponse&&!(row.choiceSpoken&&s.directChoiceOrigin)){void dialog.offsetWidth;dialog.classList.add('p-reveal');restoreDialoguePulse();}
}
function editorDialogueStart(rows,origin=null,layout=null,settings={}){
 if(!prologueActive||busy||editorDialogue||!Array.isArray(rows)||!rows.length)return false;
 const rr=betaRoot.getBoundingClientRect(),or=origin?.getBoundingClientRect(),target=or&&rr.width&&rr.height?{left:(or.left-rr.left)/rr.width*100,right:(or.right-rr.left)/rr.width*100,top:(or.top-rr.top)/rr.height*100,bottom:(or.bottom-rr.top)/rr.height*100}:null;
 const sandbox=isInteractionTest(customRoom),sessionMood=sandbox?interactionTestMood:moodState,sessionMemory=sandbox?interactionTestMemory:moodChoiceMemory;
 rows=layout?rows:window.algarMagic.compile(playableDialogueLines(separateChoiceRows(rows)));if(!rows.length)return false;
 const s=editorDialogue={sandbox,rows:rows.map(r=>({...r})),index:0,target,layout,preview:!!settings.preview,moodStore:settings.preview?new Map([...sessionMood].map(([id,m])=>[id,{...m}])):sessionMood,hasChoices:rows.some(r=>r.choices?.some(o=>o.text?.trim())),moodWho:'',moodMemory:settings.preview?new Map([...sessionMemory].map(([key,r])=>[key,{...r}])):sessionMemory,moodScope:settings.moodScope||window.algarBetaDialogueScope?.()||'',presentation:settings.presentation==='history'?'history':'classic',scale:editorBound(settings.scale,25,175,100),x:editorBound(settings.x,-100,100,0),y:editorBound(settings.y,-100,100,0),roster:editorRoster(layout&&!layout.common&&Array.isArray(settings.rosterRows)?settings.rosterRows:[...rows,...(settings.extraRoster||[])]),groups:editorGroupRows(layout&&!layout.common&&Array.isArray(settings.rosterRows)?settings.rosterRows:[...rows,...(settings.extraRoster||[])]),last:new Map(),actors:new Map(),chars:new Map((window.algarBetaEditorBridge?.characters()||[]).map(c=>[c.id,c])),oldTransform:dialog.style.transform,navHidden:nav.hidden,dialogHidden:dialog.hidden,oldName:name.textContent,oldLine:line.textContent,side:dialog.dataset.side,speaker:dialog.dataset.speaker,nextHidden:next.hidden,nextDisabled:next.disabled,nextPointer:next.style.pointerEvents,classes:dialog.className,onEnd:settings.onEnd,beforeLine:settings.beforeLine,controls:new Map()};
 initCallLayout(s);initCallGlow(s);
 root.classList.add('ae-dialogue-running');editorActor.hidden=false;editorActor.style.display='block';
 const hideControls=()=>{if(editorDialogue!==s)return;for(const el of root.children){if(el.matches('#p-world,#p-dialogue,#ae-dialogue-actor,#p-blink,[data-ae-layout]'))continue;if(!s.controls.has(el))s.controls.set(el,[el.style.getPropertyValue('display'),el.style.getPropertyPriority('display')]);if(el.style.getPropertyValue('display')!=='none'||el.style.getPropertyPriority('display')!=='important')el.style.setProperty('display','none','important');}};
 hideControls();s.observer=new MutationObserver(hideControls);s.observer.observe(root,{childList:true});
 s.resize=()=>{editorDialogueLine();if(s.guardChoiceWaiting||s.responseContext)placePriorReply(s,s.guardChoiceWaiting?s.choiceContext:s.responseContext);};window.addEventListener('resize',s.resize);editorDialogueLine();
 if(layout){if(!layout.common&&!layout.magic){editorPreviousPose(s);editorPreviousCallWindow(s);}editorLayout();}return true;
}
document.addEventListener('click',ev=>{if(!editorDialogue||root.classList.contains('algar-editor-active')||dialog.classList.contains('dh-history')||ev.target.closest?.('#guard-reply-choice'))return;if(!dialog.contains(ev.target)){if(!ev.target.closest('[data-ae-layout]')){ev.preventDefault();ev.stopImmediatePropagation();}return;}if(editorDialogue.layout){ev.preventDefault();ev.stopImmediatePropagation();return;}ev.preventDefault();ev.stopImmediatePropagation();editorAdvanceDialogue();},true);
function editorAdvanceDialogue(){
 const s=editorDialogue;if(!s||s.layout||s.finishing||s.guardChoiceWaiting)return;clearTimeout(s.stageTimer);
 if(s.rows[s.index]?.choices?.some(o=>o.text?.trim())){openGuardReplyChoice(s);return;}
 const outgoing=s.rows[s.index],incoming=s.rows[s.index+1],linked=!!(outgoing?.choiceSpoken&&incoming?.choiceResponse&&outgoing.speaker!==incoming.speaker);
 // The consumed choice is an empty control row, not a history line.
 if(outgoing===s.moodThrough)hideMood(s);
 if(outgoing?.rowType!=='choices')window.algarBetaSyncDialogueHistory?.();
 const responseContext=linked?snapshotChoiceContext(s,outgoing):null;
 if(responseContext&&s.directChoiceOrigin)responseContext.bounds=s.directChoiceOrigin.bounds;
 if(s.responseContext){closeGuardReplyChoice();s.responseContext=null;}
 editorCompleteLine(s);
 if(++s.index<s.rows.length){
  if(responseContext){s.responseContext=responseContext;dialog.classList.add('ae-linked-choice');}
  editorDialogueLine();
  if(responseContext){placePriorReply(s,responseContext,true);if(editorMotionEnabled())choiceEntranceAnimation=dialog.animate([{translate:'0 4cqw',opacity:0},{translate:'0 0',opacity:1}],choiceMotionTiming);}
  if(linked&&s.directChoiceOrigin){window.algarBetaSyncDialogueHistory?.();s.directChoiceOrigin=null;}
  return;
 }
 if(!editorMotionEnabled()||(!s.actors.size&&moodPanel.hidden)){editorDialogueEnd(true);return;}
 s.finishing=true;if(s.callGlowNode)s.callGlowNode.hidden=true;next.disabled=true;next.style.pointerEvents='none';
 for(const actor of [...s.actors.values()])editorDismissActor(s,actor);
 const exitDuration=moodOwner===s&&moodLeaving&&!moodPanel.hidden?Math.max(editorActorDuration,choiceMotionTiming.duration):editorActorDuration;
 s.finishTimer=setTimeout(()=>{if(editorDialogue===s)editorDialogueEnd(true);},exitDuration+30);
}
function editorDialogueEnd(completed=false){
 const s=editorDialogue;if(!s)return;closeGuardReplyChoice();hideMood(s,true);window.algarMagic.stop(s,true);clearTimeout(s.stageTimer);if(s.stageVoice)stopCrystalVoice(s.stageVoice);editorDialogue=null;clearTimeout(s.finishTimer);for(const actor of s.actors.values()){endProjection(actor,completed&&!s.layout);clearTimeout(actor.exitTimer);}s.observer?.disconnect();window.removeEventListener('resize',s.resize);s.previousCallWindow?.remove();s.callGlowNode?.remove();s.cleanup?.();
 for(const [el,[value,priority]] of s.controls)el.style.setProperty('display',value,priority);
 root.classList.remove('ae-dialogue-running');for(const img of editorActor.querySelectorAll('img')){img.onerror=null;img.onload=null;img.removeAttribute('src');}editorActor.replaceChildren();editorActor.hidden=true;editorActor.style.display='none';
 nav.hidden=s.navHidden;dialog.hidden=s.dialogHidden;name.textContent=s.oldName;line.textContent=s.oldLine;dialog.dataset.side=s.side||'';dialog.dataset.speaker=s.speaker||'';next.hidden=s.nextHidden;next.disabled=s.nextDisabled;next.style.pointerEvents=s.nextPointer;dialog.className=s.classes;dialog.style.transform=s.oldTransform;for(const k of ['--ae-window-x','--ae-window-y','--ae-window-scale'])dialog.style.removeProperty(k);
 s.onEnd?.(completed,s.choiceTarget||'');window.dispatchEvent(new Event('algar:dialogue-end'));s.layout?.onClose?.();
}
function editorLayout(){
 const s=editorDialogue,row=s.rows[0],common=!!s.layout.common,bar=document.createElement('div');bar.dataset.aeLayout='';bar.className='ae-layout-bar';bar.style.cssText='position:absolute;top:2%;left:2%;z-index:10010;background:#211b16;color:#f4d8a4;padding:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;max-width:96%';
 const title=document.createElement('strong');title.textContent=s.layout.host?'Перетащи проекцию к кристаллу':common?'Общий масштаб и положение · все участники':'Расположение персонажа и окна';bar.append(title);
 const btn=(text,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;bar.append(b);return b;};
 const listeners=[];const drag=(el,move,begin)=>{let d=null;const down=e=>{if(e.target.closest('button,input,select'))return;e.preventDefault();e.stopPropagation();d={id:e.pointerId,x:e.clientX,y:e.clientY,...begin()};el.setPointerCapture(e.pointerId);};const moving=e=>{if(d?.id!==e.pointerId)return;move(d,e);};const up=e=>{if(d?.id===e.pointerId)d=null;};const old=el.style.pointerEvents,oldTouch=el.style.touchAction;el.style.pointerEvents='auto';el.style.touchAction='none';for(const [event,fn] of [['pointerdown',down],['pointermove',moving],['pointerup',up],['pointercancel',up]])el.addEventListener(event,fn);listeners.push(()=>{el.style.pointerEvents=old;el.style.touchAction=oldTouch;for(const [event,fn] of [['pointerdown',down],['pointermove',moving],['pointerup',up],['pointercancel',up]])el.removeEventListener(event,fn);});};
 // The same shared baseline is visible in both individual and group layout.
 const guide=document.createElement('div');guide.dataset.aeLayout='';guide.style.cssText='position:absolute;left:0;right:0;height:0;border-top:2px solid #ff655d;pointer-events:none;z-index:10000';
 const guideLabel=document.createElement('span');guideLabel.style.cssText='position:absolute;right:2%;bottom:4px;background:#8b342f;color:#fff;padding:3px 7px;border-radius:4px;font:12px system-ui';guide.append(guideLabel);root.append(guide);
 s.updateFloorGuide=()=>{const floor=100+s.y;guide.style.top=Math.max(.2,Math.min(99.8,floor))+'%';guide.style.borderTopStyle=floor<0||floor>100?'dashed':'solid';guideLabel.textContent='Общая нижняя линия · '+Math.round(floor)+'%'+(floor<0||floor>100?' (за сценой)':'');};s.updateFloorGuide();listeners.push(()=>{guide.remove();s.updateFloorGuide=null;});
 if(s.layout.magic){
  title.textContent='Расположение эффекта';
  window.algarMagic.controls(s,bar,drag,btn);
 }else if(common){
  const label=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output');
  label.textContent='Масштаб всех героев ';input.type='range';input.min=25;input.max=175;input.step=1;input.value=s.scale;input.setAttribute('aria-label','Масштаб всех героев');out.textContent=input.value+'%';
  input.oninput=()=>{s.scale=Number(input.value);out.textContent=s.scale+'%';editorDialogueLine();};
  label.append(input,out);bar.append(label);
  btn('100%',()=>{s.scale=100;input.value=100;out.textContent='100%';editorDialogueLine();});
  const hint=document.createElement('span');hint.textContent='Перетащи героев вместе';bar.append(hint);
  btn('Выровнять всех по линии',()=>{for(const r of s.rows){r.actorY=null;r.actorFloor=null;r.actorOffsetY=0;}s.alignFloor=true;editorDialogueLine();});
  drag(editorActor,(d,e)=>{const r=betaRoot.getBoundingClientRect();if(!r.width||!r.height)return;s.x=editorBound(d.gx+(e.clientX-d.x)*100/r.width,-100,100,0);s.y=editorBound(d.gy+(e.clientY-d.y)*100/r.height,-100,100,0);editorDialogueLine();},()=>({gx:s.x,gy:s.y}));
  btn('Сбросить положение',()=>{s.x=0;s.y=0;editorDialogueLine();});
  const pick=document.createElement('select');pick.setAttribute('aria-label','Реплика для просмотра');pick.style.cssText='max-width:180px;background:#fff;color:#000;-webkit-text-fill-color:#000';
  s.rows.forEach((r,i)=>pick.add(new Option((i+1)+' · '+(s.chars.get(r.speaker)?.name||r.speaker),String(i))));
  pick.value=String(s.index);pick.onchange=()=>{s.index=Number(pick.value);editorDialogueLine();};bar.append(pick);
 }else{
  const grid=window.algarCharacterManager?.heightGrid,standard=grid?.sceneSize??110;
  const slider=(text,min,max,initial,update)=>{const label=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output');label.textContent=text+' ';input.type='range';input.min=min;input.max=max;input.value=initial;input.setAttribute('aria-label',text);out.textContent=input.value+'%';input.oninput=()=>{out.textContent=input.value+'%';update(Number(input.value));editorDialogueLine();};label.append(input,out);bar.append(label);return {input,out};};
  const size=slider(s.layout.host?'Размер проекции':'Размер героя',10,200,row.actorSize??standard,v=>{
   if(s.layout.host){
    const old=editorPosition(row,s),center=callMaskValues(row).callMaskY/100;
    setOffset(readOffset()+(v-old.size*100/s.scale)*(1-center));
   }
   row.actorSize=v;
  }),win=slider('Размер окна',50,140,row.windowScale??100,v=>row.windowScale=v);
  const actor=s.actors.get(row.speaker);
  const readOffset=()=>editorBound((editorPosition(row,s).floor-100-s.y)/(s.scale/100),-100,100,0);
  const setOffset=v=>{row.actorY=null;row.actorFloor=null;row.actorOffsetY=editorBound(v,-100,100,0);};
  const offset=slider('Смещение от нижней линии',-100,100,readOffset(),setOffset);offset.input.step='.1';
  const syncOffset=()=>{const v=Math.round(readOffset()*10)/10;offset.input.value=v;offset.out.textContent=(v>0?'+':'')+v+'%';};
  const priorGuide=s.updateFloorGuide;s.updateFloorGuide=()=>{priorGuide?.();syncOffset();};syncOffset();
  btn('На общую линию',()=>{setOffset(0);editorDialogueLine();});
  btn('По ростомеру',()=>{row.actorX=null;row.actorY=null;row.actorFloor=null;row.actorOffsetY=0;row.actorSize=null;size.input.value=standard;size.out.textContent=standard+'%';editorDialogueLine();});
  btn('Сбросить окно',()=>{row.windowX=0;row.windowY=0;row.windowScale=100;win.input.value=100;win.out.textContent='100%';editorDialogueLine();});
  if(row.rowType==='call'){
   const checkLabel=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=row.callGlowEnabled!==false;checkLabel.append(check,' Добавить мерцание кристалла');bar.append(checkLabel);
   const glowSize=slider('Размер мерцания',.5,20,row.callGlowSize??5,v=>row.callGlowSize=v);glowSize.input.step='.5';
   renderCallGlow(s,row);
   const glow=s.callGlowNode;if(glow)drag(glow,(d,e)=>{const r=betaRoot.getBoundingClientRect();if(!r.width||!r.height)return;const f=callGlowFrame(s,row,0),xy=callGlowCoordinates(f,d.px+(e.clientX-d.x)*100/r.width,d.py+(e.clientY-d.y)*100/r.height);row.callGlowX=xy.x;row.callGlowY=xy.y;renderCallGlow(s,row);},()=>{const r=betaRoot.getBoundingClientRect(),b=glow.getBoundingClientRect();return {px:(b.left+b.width/2-r.left)*100/Math.max(1,r.width),py:(b.top+b.height/2-r.top)*100/Math.max(1,r.height)};});
   const findGlow=btn('Найти мерцание',()=>{const f=callGlowFrame(s,row,0),xy=callGlowCoordinates(f,50,45);row.callGlowX=xy.x;row.callGlowY=xy.y;row.callGlowEnabled=true;check.checked=true;glowSize.input.disabled=false;renderCallGlow(s,row);});
   const toggleGlow=()=>{
    row.callGlowEnabled=check.checked;
    glowSize.input.parentElement.hidden=findGlow.hidden=!check.checked;
    renderCallGlow(s,row);
   };
   check.onchange=toggleGlow;toggleGlow();
  }
  if(actor)drag(actor.node,(d,e)=>{const r=betaRoot.getBoundingClientRect();if(!r.width||!r.height)return;const k=s.scale/100;row.actorX=editorBound(d.cx+(e.clientX-d.x)*100/r.width/k,0,100,50);setOffset(d.offset+(e.clientY-d.y)*100/r.height/k);editorDialogueLine();},()=>({cx:50+(actor.frame.left+actor.frame.w/2-s.x-50)/(s.scale/100),offset:readOffset()}));
  drag(dialog,(d,e)=>{row.windowX=editorBound(d.wx+(e.clientX-d.x)*100/Math.max(1,d.w),-50,50,0);row.windowY=editorBound(d.wy+(e.clientY-d.y)*100/Math.max(1,d.h),-50,50,0);editorDialogueLine();},()=>({wx:row.windowX||0,wy:row.windowY||0,w:betaRoot.clientWidth*.77,h:betaRoot.clientHeight*.22}));
 }
 btn('Сохранить',()=>{try{if(s.layout.host)row.callOffset=callPlacement(row,s,s.layout.host);s.layout.onSave(common?{scale:s.scale,x:s.x,y:s.y,alignFloor:!!s.alignFloor}:row);}finally{editorDialogueEnd();}});btn('Отмена',()=>editorDialogueEnd());root.append(bar);
 s.cleanup=()=>{for(const fn of listeners)fn();bar.remove();};
}

let editorCheckpoint=null,editorCheckpointSignature='';
const editorStateSignature=()=>[scene,mode,committeeCurrent,dialog.hidden,line.textContent,bg.getAttribute('src')].join('|');
const editorJump=window.algarStoryJump;
window.algarStoryJump=function(target){if(target.startsWith('floor:')&&vestibuleAliases.has(target.slice(6)))target='floor:vestibule';if(window.algarSceneCatalog?.archived('story:'+target))throw Error('Сцена в корзине');editorCheckpoint=null;const result=editorJump(target);editorCheckpoint='story:'+target;editorCheckpointSignature=editorStateSignature();return result;};
let customRoom=null,customSnapshot=null;
function exitCustomRoom(){if(!customRoom)return;const s=customSnapshot;customRoom=null;customSnapshot=null;cleanNav();for(const [el,hidden,display] of s.nodes){el.hidden=hidden;el.style.display=display;}bg.setAttribute('src',s.src);bg.style.cssText=s.bgStyle;nav.replaceChildren(...s.nav);nav.hidden=s.navHidden;mode=s.mode;committeeCurrent=s.room;busy=s.busy;editorCheckpoint=s.checkpoint;editorCheckpointSignature=editorStateSignature();}
function enterCustomRoom(id,record){if(!record||!prologueActive||busy)return false;if(isInteractionTest(id)&&!isInteractionTest(customRoom)){interactionTestMood.clear();interactionTestMemory.clear();}if(!customRoom){customSnapshot={src:bg.getAttribute('src'),bgStyle:bg.style.cssText,nav:Array.from(nav.children).filter(e=>!e.dataset.aeExtra),navHidden:nav.hidden,mode,room:committeeCurrent,busy,checkpoint:editorCheckpoint,nodes:[...betaRoot.children,...root.children].filter(e=>![bg,nav,betaRoot].includes(e)&&!e.id.startsWith('algar-')&&!e.id.startsWith('ae-')).map(e=>[e,e.hidden,e.style.display])};}cleanNav();for(const [el] of customSnapshot.nodes)el.hidden=true;customRoom=id;mode='custom-editor';busy=false;bg.hidden=false;bg.style.transform='none';bg.style.display=record.background?'':'none';if(record.background)bg.src=record.background;nav.hidden=false;committeeCaption.hidden=false;committeeCaption.textContent=record.name;if(isInteractionTest(id)){back.hidden=false;back.textContent=labels[lang].menu;hallSceneArt.sync();window.algarBetaBackgrounds?.refresh?.();}return true;}
function editorCheckpointKey(){if(customRoom)return customRoom;if(mode==='admin-door-locked')return 'story:admin-deputy';if(mode==='beta-access')return 'story:beta-access';if(mode==='beta-door-open')return 'story:beta-unlock';if(mode==='admin')return 'story:admin';if(editorCheckpoint&&editorCheckpointSignature!==editorStateSignature())editorCheckpoint=null;return editorCheckpoint;}
// Story dialogue text overrides are independent of the one-shot story flags.
const guardStoryNames={first:'Первый разговор с охраной',repeat:'Повторный отказ охраны'};
function guardStoryAvailable(){return !customRoom&&(scene===2||scene===3);}
function guardStoryRows(phase,legacy=false){
 const col=lang==='en'?4:lang==='es'?5:3,manager=window.algarCharacterManager;
 const rows=phase==='first'?script.slice(0,guardRefusalIndex+1):[script[guardRefusalIndex]];
 const result=rows.map((r,i)=>({speaker:r[1],text:phase==='repeat'?guardRepeatLines[lang]:r[col],pose:castPose(r[1],prologueGuardBeats[phase==='repeat'?guardRefusalIndex:i][r[1]==='alan'?0:1]),side:r[1]==='alan'?'left':'right',thought:false,hideAfter:false,...(phase==='first'&&i===rows.length-1?{choices:defaultGuardChoices()}:{})}));
 return (phase==='first'&&!legacy?upgradeGuardMoodRows(result):result).map(r=>{const fx=window.algarMagic.fields(r);if(fx.rowType==='magic')fx.magicLines=1;return {...r,...fx};});
}
function guardSettings(record){return {presentation:record?.dialoguePresentation==='history'?'history':'classic',scale:record?.dialogueScale??100,x:record?.dialogueX??0,y:record?.dialogueY??0};}
function guardPreview(rows,layout,settings){
 if(!guardStoryAvailable()||!prologueActive||busy||editorDialogue||!rows.length)return false;
 const oldScene=scene,oldMode=mode,oldIndex=idx,oldCheckpoint=editorCheckpointKey(),oldNav=nav.hidden,oldDialog=dialog.hidden,oldName=name.textContent,oldLine=line.textContent,oldSide=dialog.dataset.side,oldSpeaker=dialog.dataset.speaker;
 // Preview the actual close-up, not the corridor's distant background.
 if(scene!==3)setScene(3);editorCheckpoint='story:guard-talk';editorCheckpointSignature=editorStateSignature();window.algarBetaBackgrounds?.refresh?.();
 const restore=()=>{if(!prologueActive)return;if(scene!==oldScene)setScene(oldScene);mode=oldMode;idx=oldIndex;nav.hidden=oldNav;dialog.hidden=oldDialog;name.textContent=oldName;line.textContent=oldLine;dialog.dataset.side=oldSide;dialog.dataset.speaker=oldSpeaker;editorCheckpoint=oldCheckpoint;editorCheckpointSignature=editorStateSignature();window.algarBetaBackgrounds?.refresh?.();if(!layout)settings.onEnd?.();};
 const started=editorDialogueStart(rows,null,layout,{...settings,onEnd:restore});if(!started)restore();return started;
}
function ensureGuardFinalQuestions(rows,defaults=defaultGuardChoices()){
 if(!Array.isArray(rows)||!rows.length)return rows;
 const last=rows.findLastIndex(dialogueRowPlayable);if(last<0)return rows;
 const valid=r=>Array.isArray(r.choices)&&r.choices.some(o=>typeof o.text==='string'&&o.text.trim());
 if(valid(rows[last]))return rows;
 // If the original final questions were moved by the author, don't duplicate them.
 if(rows.some(r=>r.choices?.some(o=>defaults.some(d=>d.text===o.text&&d.responder===o.responder))))return rows;
 return rows.map((r,i)=>i===last?{...r,choices:defaults.map(o=>({...o}))}:r);
}
function playGuardStory(phase,lastOnly=false){
 if(!prologueActive||editorDialogue)return false;
 const chainScope=window.algarBetaDialogueScope?.();
 const record=window.algarBetaGuardDialogue?.(phase,lang),raw=playableDialogueLines(record?.lines||guardStoryRows(phase)),all=phase==='first'&&!raw.some(r=>r.rowType==='choices')?ensureGuardFinalQuestions(raw):raw,rows=lastOnly?all.slice(-1):all;
 if(!rows.length){busy=false;if(phase==='first')guardDenied=true;stopEffects();setScene(2);showGuard();window.algarBetaDialogueCompleted?.('native:guard-'+phase,chainScope);return true;}
 setScene(3);mode='guard-custom';idx=phase==='first'?0:guardRefusalIndex;nav.hidden=true;door.hidden=true;releaseAlan();irelGuard.hidden=true;irelGuard.removeAttribute('src');busy=false;
 const started=editorDialogueStart(rows,null,null,{...guardSettings(record),moodScope:'native:guard-'+phase,onEnd:(completed,target)=>{if(!completed||!prologueActive)return;if(phase==='first')guardDenied=true;stopEffects();setScene(2);showGuard();if(target)window.algarBetaRunChoice?.(target,chainScope,new Set());else window.algarBetaDialogueCompleted?.('native:guard-'+phase,chainScope);}});
 
 return started;
}
const guardDialoguePriorGo=go;go=function(){if(editorDialogue){editorAdvanceDialogue();return;}return guardDialoguePriorGo();};
const guardDialoguePriorLeave=leave;leave=function(...args){const s=editorDialogue;if(s){s.onEnd=null;s.layout=null;editorDialogueEnd(false);}if(customRoom)exitCustomRoom();interactionTestMood.clear();interactionTestMemory.clear();return guardDialoguePriorLeave.apply(this,args);};
function guardStoryText(phase,index,fallback){const value=window.algarBetaGuardLine?.(phase,lang,index);return typeof value==='string'?value:fallback;}
const originalGuardShow=show;
show=function(i){originalGuardShow(i);if(prologueActive&&mode==='story'&&i>=0&&i<=guardRefusalIndex&&script[i]?.[0]===3&&window.algarBetaGuardDialogue?.('first',lang)?.lines?.length===guardRefusalIndex+1)line.textContent=guardStoryText('first',i,line.textContent);};
const originalGuardRepeat=showGuardRepeat;
showGuardRepeat=function(){originalGuardRepeat();if(mode==='guard-repeat')line.textContent=guardStoryText('repeat',0,guardRepeatLines[lang]);};

// These checkpoints have their own scene changes, light switch and chair controls.
const storyPair=document.createElement('div');
storyPair.id='cast-story';storyPair.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:3;overflow:hidden';
storyPair.hidden=true;betaRoot.append(storyPair);
const roomBeats=[[3,0],[16,0],[16,13],[9,13],[7,7],[9,1],[7,18]];
function syncStoryPair(){
 const visible=prologueActive&&!dialog.hidden&&!editorDialogue&&!customRoom;
 const guard=visible&&(mode==='guard-repeat'||(mode==='story'&&scene===3));
 const beat=guard?prologueGuardBeats[mode==='guard-repeat'?guardRefusalIndex:idx]:
  !visible?null:mode==='story'?roomBeats[idx-guardRefusalIndex-2]:
  mode==='light'?[0,[13,7,4,11,12][lastLightLine]]:mode==='seated'?[1,0]:null;
 root.classList.toggle('cast-guard',!!guard);
 if(!beat){storyPair.hidden=true;storyPair.replaceChildren();return;}
 storyPair.hidden=false;
 const ids=guard?['alan','irel']:['irel','el'];
 beat.forEach((n,j)=>{
  let node=storyPair.children[j];
  if(!node){
   node=document.createElement('div');node.className='ae-dialogue-person';
   node.style.cssText='position:absolute;inset:0;pointer-events:none;';
   node.dataset.outer=j?'right':'left';node.append(new Image());storyPair.append(node);
  }
  const first=node.hidden||!node.firstChild.hasAttribute('src');
  node.hidden=!n;if(!n)return;
  node.dataset.speaker=ids[j];
  node.classList.toggle('ae-listening',dialog.dataset.speaker!==ids[j]);
  const img=node.firstChild;stageSprite(img,ids[j],n,j?'right':'left');
  img.style.maskImage=node.classList.contains('ae-listening')?'linear-gradient(to right,transparent 25%,black 50%)':'none';
  if(first&&editorMotionEnabled())node.animate([{opacity:0,translate:(j?3:-3)+'cqw 0'},{opacity:1,translate:'0 0'}],{duration:320});
 });
}
new MutationObserver(syncStoryPair).observe(dialog,{attributes:true,attributeFilter:['hidden','data-speaker'],childList:true,subtree:true,characterData:true});
window.addEventListener('resize',syncStoryPair);
window.addEventListener('algar:character-library-change',syncStoryPair);
// Native thoughts use the current portrait library without replacing existing text or progression.
const prologueThoughtPortrait=document.createElement('img');prologueThoughtPortrait.id='prologue-thought-portrait';prologueThoughtPortrait.alt='';prologueThoughtPortrait.hidden=true;prologueThoughtPortrait.setAttribute('aria-hidden','true');betaRoot.append(prologueThoughtPortrait);
function prologueSyncThoughtPortrait(){
 const visible=prologueActive&&!dialog.hidden&&dialog.classList.contains('thought-mode')&&dialog.dataset.speaker==='irel'&&!editorDialogue&&!customRoom&&['guard-look','hall-line','admin-line','committee-locked','committee-unrendered','beta-after-office','note-reaction'].includes(mode);
 if(!visible){if(!prologueThoughtPortrait.hidden){prologueThoughtPortrait.hidden=true;prologueThoughtPortrait.removeAttribute('src');}return;}
 const objectX=mode==='guard-look'?({alan:456/1536*100,crest:1279/1536*100,note:590/1536*100})[inspectionKey]:null;
 const right=Number.isFinite(objectX)?objectX<50:dialog.dataset.side==='right';
 prologueThoughtPortrait.dataset.side=right?'right':'left';
 const pose=mode==='guard-look'?({alan:[16,13],crest:[1,12,16],note:[12]})[inspectionKey]?.[inspectionPage]||1:
  mode==='note-reaction'?11:mode==='beta-after-office'?14:mode==='admin-line'?13:12;
 stageSprite(prologueThoughtPortrait,'irel',pose,right?'right':'left',right?78:22);
 const first=prologueThoughtPortrait.hidden;prologueThoughtPortrait.hidden=false;
 if(first&&editorMotionEnabled()){try{prologueThoughtPortrait.animate([{opacity:0,translate:(right?3:-3)+'cqw 0'},{opacity:1,translate:'0 0'}],{duration:320,easing:'ease-out'});}catch{}}
}
// Restart the first thought aura after rendering and again when the reveal finishes.
let prologueThoughtPulseKey='',prologueThoughtPulseGeneration=0;
function prologueSyncThoughtPulse(){
 const key=prologueActive&&!dialog.hidden&&dialog.classList.contains('thought-mode')?line.textContent:'';
 if(key===prologueThoughtPulseKey)return;
 prologueThoughtPulseKey=key;const generation=++prologueThoughtPulseGeneration;if(!key||!editorMotionEnabled())return;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(generation!==prologueThoughtPulseGeneration||dialog.hidden||!dialog.classList.contains('thought-mode')||!editorMotionEnabled())return;
  const aura=dialog.querySelector('.dialogue-aura');if(!aura)return;
  aura.style.animationName='none';void aura.offsetWidth;getComputedStyle(aura).animationName;aura.style.removeProperty('animation-name');
  restoreDialoguePulse();
 }));
}
function prologueSyncThought(){prologueSyncThoughtPortrait();prologueSyncThoughtPulse();}
new MutationObserver(prologueSyncThought).observe(dialog,{attributes:true,attributeFilter:['hidden','class','data-speaker','data-side'],childList:true,subtree:true,characterData:true});
dialog.addEventListener('animationend',e=>{if(e.target===dialog&&dialog.classList.contains('thought-mode')&&e.animationName==='algar-fixed-dialogue-reveal'){prologueThoughtPulseKey='';prologueSyncThoughtPulse();}});
window.addEventListener('algar:graphics-mode-change',prologueSyncThought);
// Preflight has no side effects; refusal messages are left to the original action.
function committeeTransitionStatus(id){
 if(!id||!Object.hasOwn(committeePins,id))return 'missing';
 if(window.algarSceneCatalog?.archived(id))return 'missing';
 if(vestibuleAliases.has(id))id='vestibule';
 if(id===committeeCurrent)return 'same';
 if(!committeeReady(id))return 'refusal';
 if(id==='interrogation'||id==='admin'&&!guardDenied)return 'refusal';
 if(id==='directorate'&&!betaDirectorOpened)return committeeCurrent==='admin'?'refusal':'missing';
 if(id==='keltdoor'&&!betaDirectorOpened)return 'missing';
 if(id==='office')return betaDirectorOpened&&mode==='beta-kelt-door'?'refusal':'missing';
 return 'ready';
}
function nativeTransitionStatus(el){
 if(!el||!prologueActive||busy)return 'missing';
 if(el.dataset.floorTarget)return committeeTransitionStatus(el.dataset.floorTarget);
 const k=el.dataset.way;
 if(mode==='hall'){
  if(k==='commonHall'||k==='common'||k==='admin'&&!guardDenied)return 'refusal';
 }
 if(mode==='admin'&&['deputy','records','registration'].includes(k))return 'refusal';
 if(el.id==='p-door-next'&&mode==='story'&&idx>=0&&script[idx+1]?.[0]===scene)return 'refusal';
 return 'ready';
}
window.algarBetaEditorBridge={
 transitionStatus:committeeTransitionStatus,nativeTransitionStatus,
 testHallDefaults:()=>({language:lang,words:{...navWords[lang]},guard:['first','repeat'].map(phase=>({phase,...(window.algarBetaGuardDialogue?.(phase,lang)||{dialogueName:guardStoryNames[phase],lines:guardStoryRows(phase)})}))}),
 guardStoryAvailable,guardPreview,playGuardStory,defaultGuardChoices,ensureGuardFinalQuestions,moodDefaultQuarrelOutcomes,upgradeGuardMoodRows,guardLegacyRows:phase=>guardStoryRows(phase,true),guardStory:phase=>({phase,language:lang,title:guardStoryNames[phase],rows:guardStoryRows(phase)}),
 checkpoint:editorCheckpointKey,leaveScene:()=>{if(customRoom)exitCustomRoom();leave();},customScene:(id,record)=>{if(window.algarSceneCatalog?.archived(id)||!record)return false;if(!prologueActive){start({checkpoint:true});++token;stopEffects();cleanNav();busy=false;}return enterCustomRoom(id,record);},customActive:()=>!!customRoom,exitCustom:exitCustomRoom,
 refreshName:()=>{if(customRoom)committeeCaption.textContent=window.algarSceneNavigatorAPI?.customScenes?.().find(x=>x.id===customRoom)?.name||committeeCaption.textContent;else if(committeeCurrent)committeeCaption.textContent=committeeName(committeeCurrent);},characters:()=>{const list=Array.from(editorCharacters.values(),c=>({...c,poses:[...c.poses,...(c.id==='kelt'&&window.algarBetaBackgrounds?.activePack?.()==='alternative'?['assets/characters/kelt/welcome-full.webp']:[]),...(window.algarAlternateAssets?.extraPoses(c.id)||[])]}));return window.algarCharacterManager?.merge(list)||list;},customDialogue:editorDialogueStart,dialoguePreviewActive:()=>!!editorDialogue,
 sliderSound:kind=>playSliderSound(kind),
 discovery:()=>playDiscovery(),
 visual:kind=>{
 if(kind==='arrow'){const el=document.getElementById('p-door-next');return {className:'p-way',html:el.innerHTML};}
 if(kind==='hidden')return {className:'p-hidden-detail',html:''};
 if(kind==='switch')return {className:'ae-native-switch',html:document.getElementById('p-switch').innerHTML};
 if(kind==='power')return {className:'p-look ae-power',html:'<span class="look-mark" aria-hidden="true"><span class="look-diamond"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v10M6.3 5.5a9 9 0 1 0 11.4 0"/></svg></span></span>'};
 if(['eye','chat','hand'].includes(kind))return {className:'p-look',html:'<span class="look-mark" aria-hidden="true"><span class="look-diamond">'+pointSvg(kind)+'</span></span>'};
 return null;
 },
 interactionFlags:()=>({guardDenied,noteDiscovered,noteRead,guardLeft:!corridorOccupied,directorAccess:betaDirectorAccess,directorOpened:betaDirectorOpened,keltFinished:betaKeltFinished,chairSeated}),
 hiddenInteractionControls:()=>!customRoom&&[8,9,10,11].includes(scene)?[...(lightSwitch.hidden?['p-switch']:[]),...(chairBtn.hidden&&!chairSeated?['p-chair']:[])]:[],
 entrySceneKey:()=>customRoom||(scene>0?'native:'+scene+(scene===2&&!corridorOccupied?':empty':''):''),
 scene:()=>({id:customRoom||String(scene)+(committeeCurrent?':'+committeeCurrent:''),mode, busy, room:committeeCurrent, dialogue:dialog.dataset.side||''}),
 routes:()=>Object.keys(committeePins).filter(id=>!vestibuleAliases.has(id)).map(id=>({id,group:'ККМН-2',label:committeeName(id),state:committeePinState(id)})),
 travel:id=>{if(!prologueActive||busy||!Object.hasOwn(committeePins,id))return false;if(id===committeeCurrent)return true;if(id==='office'&&betaDirectorOpened){betaKnock();return true;}committeeTravel(id);return true;}
};
