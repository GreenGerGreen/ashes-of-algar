/* BETA 2.62: chronological, two-sided dialogue presentation.
   Loaded inside the existing controller. Never advances or rewrites the plot. */
(()=>{
 'use strict';
 const viewport=document.createElement('div');viewport.className='dh-viewport';viewport.dataset.dialogueHistoryScroll='';viewport.setAttribute('role','region');viewport.setAttribute('aria-label','История диалога');viewport.tabIndex=0;
 const list=document.createElement('div');list.className='dh-list';viewport.append(list);
 const canAnimate=()=>motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 dialog.append(viewport);
 let entries=[],context=null,lastStamp=null,lastSide=new Map();
 let shapeId=0;
 // One continuous path: identical corner radii, with the short tail
 // drawn directly into the left or right edge (no overlapping diamond).
 function bubblePath(w,h,side,unit){
  const x=.5,y=.5,R=w-.5,B=h-.5,r=Math.min(Math.max(3,unit*.45),10,(R-x)/4,(B-y)/4);
  const mid=y+(B-y)*.44,half=Math.min(Math.max(3,unit*.38),7,(B-y-2*r)/4);
  const t=Math.min(11,Math.max(4,unit*.62)),lo=mid-half,hi=mid+half;
  const right=side==='right'?'V'+lo+' L'+(R+t)+' '+mid+' L'+R+' '+hi:'';
  const left=side==='left'?'V'+hi+' L'+(x-t)+' '+mid+' L'+x+' '+lo:'';
  return 'M'+(x+r)+' '+y+' H'+(R-r)+' Q'+R+' '+y+' '+R+' '+(y+r)+' '+right+' V'+(B-r)+' Q'+R+' '+B+' '+(R-r)+' '+B+' H'+(x+r)+' Q'+x+' '+B+' '+x+' '+(B-r)+' '+left+' V'+(y+r)+' Q'+x+' '+y+' '+(x+r)+' '+y+' Z';
 }
 function paintShape(card){
  const w=card.clientWidth,h=card.clientHeight;if(w<10||h<10)return;
  const svg=card.querySelector('.dh-shape');if(!svg)return;
  svg.setAttribute('viewBox','0 0 '+w+' '+h);
  const path=bubblePath(w,h,card.parentElement.dataset.side,root.clientWidth/100);
  svg.querySelectorAll('path').forEach(p=>p.setAttribute('d',path));
 }
 const shapeObserver=typeof ResizeObserver==='function'?new ResizeObserver(records=>records.forEach(r=>paintShape(r.target))):null;
 function createShape(){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),id='dh-fill-'+(++shapeId);
  svg.setAttribute('class','dh-shape');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.setAttribute('preserveAspectRatio','none');
  svg.innerHTML='<defs><linearGradient id="'+id+'" x1="0%" y1="0%" x2="100%" y2="100%"><stop class="dh-stop-top" offset="0%"/><stop class="dh-stop-bottom" offset="100%"/></linearGradient></defs><path class="dh-aura"/><path class="dh-outline" fill="url(#'+id+')"/>';
  return svg;
 }
 // Native conversations keep their own stable IDs; no progression or text is changed.
 let hallKey='',adminKey='',committeeKey='';
 const originalHallLine=hallLine;hallLine=function(key,...args){hallKey=key;return originalHallLine.call(this,key,...args);};
 const originalAdminPlaceholder=adminPlaceholder;adminPlaceholder=function(key,...args){adminKey=key;return originalAdminPlaceholder.call(this,key,...args);};
 const originalOpenKatrin=openKatrin;openKatrin=function(...args){adminKey='katrin-repeat';return originalOpenKatrin.apply(this,args);};
 const originalCommitteeTravel=committeeTravel;committeeTravel=function(id,...args){committeeKey=id;return originalCommitteeTravel.call(this,id,...args);};
 const originalCommitteeNoArt=committeeNoArt;committeeNoArt=function(id,...args){committeeKey=id;return originalCommitteeNoArt.call(this,id,...args);};
 function nativeId(){
  if(mode==='story')return scene===3?'guard-first':'interrogation-story';
  if(mode==='guard-repeat')return 'guard-repeat';
  if(mode==='guard-look')return 'inspection:'+inspectionKey;
  if(mode==='hall-line')return 'hall:'+hallKey;
  if(mode==='admin-line')return 'admin:'+adminKey;
  if(mode==='committee-locked'||mode==='committee-unrendered')return mode+':'+committeeKey;
  if(mode==='katrin'||mode==='beta-office'||mode==='beta-knock'||mode==='beta-after-office'||mode==='note-reaction'||mode==='light'||mode==='seated')return mode;
  return '';
 }
 window.algarBetaNativeDialogueCatalog=()=>{
  const all=[
   ['katrin','Катрин — разговор в приёмной'],['beta-office','Вэран — разговор в кабинете'],['beta-knock','Вэран — ответ за дверью'],['beta-after-office','Мысль после разговора с Вэраном'],
   ['interrogation-story','Допрос — сюжетный разговор'],['light','Реакция на переключатель света'],['seated','Начало допроса за столом'],['note-reaction','Мысль после чтения записки'],
   ['inspection:alan','Осмотр Алана'],['inspection:crest','Осмотр герба'],['inspection:note','Осмотр записки'],
   ['hall:commonHallLine','Мысль у общего зала'],['hall:adminLineBefore','Мысль у входа в административный отдел'],['hall:commonLine','Мысль в холле'],
   ['admin:reception','Мысль у регистрации'],['admin:deputy','Мысль у кабинета руководителя'],['admin:records','Мысль у архива'],['admin:registration','Мысль у стойки регистрации'],['admin:katrin-repeat','Мысль при повторном обращении к Катрин']
  ];
  for(const id of Object.keys(committeePins)){if(vestibuleAliases.has(id))continue;if(['admin','interrogation'].includes(id))all.push(['committee-locked:'+id,'Закрытая сцена: '+committeeName(id)]);if(!committeeReady(id))all.push(['committee-unrendered:'+id,'Недоступная сцена: '+committeeName(id)]);}
  return all.map(([id,label])=>({id,label}));
 };
 // Native text slots retain original triggers, cameras, flags and language.
 const localized=(ru,en,es)=>({ru,en,es})[lang]??ru;
 const nativeRow=(slot,speaker,text,thought=false,side='right',sceneId=null)=>({slot:String(slot),sceneId,speaker,text:String(text??''),thought,side,pose:'',hideAfter:false});
 const simple=(speaker,text,thought=false,side='right',sceneId=null)=>[nativeRow('0',speaker,text,thought,side,sceneId)];
 function nativeBeat(id,slot){
  const n=Number(slot);
  if(id==='katrin'){const [k,i]=prologueKatrinBeats[n]||[13,1],handover=katrinDialogue[n]?.[5]==='handover';return [{speaker:'katrin',side:'left',pose:castPose('katrin',k),actorX:handover?36.75:25},{speaker:'irel',side:'right',pose:castPose('irel',i),actorX:handover?63.25:75}];}
  if(id==='beta-office'){const [i,k]=prologueOfficeBeats[n]||[1,2];return [{speaker:'irel',side:'left',pose:castPose('irel',i)},{speaker:'kelt',side:'right',pose:castPose('kelt',k)}];}
  if(id==='interrogation-story'){const [i,e]=roomBeats[n-guardRefusalIndex-2]||[1,1];return [i?{speaker:'irel',side:'left',pose:castPose('irel',i)}:null,e?{speaker:'el',side:'right',pose:castPose('el',e)}:null].filter(Boolean);}
  return [];
 }
 function nativeDefaultRow(id,row){const beat=nativeBeat(id,row.slot).find(x=>x.speaker===row.speaker);return beat?{...row,pose:beat.pose,side:beat.side,...(beat.actorX!=null?{actorX:beat.actorX}:{})}:row;}
 function nativeRows(id){
  if(id==='interrogation-story')return script.flatMap((r,i)=>r[0]!==3&&r[1]?[nativeDefaultRow(id,nativeRow(i,r[1],localized(r[3],r[4],r[5]),false,r[1]==='el'?'right':'left',r[0]))]:[]);
  if(id==='katrin')return katrinDialogue.map((r,i)=>nativeDefaultRow(id,nativeRow(i,r[0],localized(r[2],r[3],r[4]),false,r[0]==='katrin'?'left':'right',14)));
  if(id==='beta-office')return ALGAR_KELT_DIALOGUES.map((r,i)=>nativeDefaultRow(id,nativeRow(i,r[0],localized(r[3],r[4],r[5]),false,r[0]==='irel'?'left':'right',17)));
  if(id==='beta-knock')return simple('kelt',localized('Войдите!','Come in!','¡Adelante!'),false,'right',16);
  if(id==='beta-after-office')return simple('irel',localized('С Вэраном я уже поговорила. Придётся искать другой путь.','I’ve already spoken to Veran. I’ll have to find another way.','Ya he hablado con Veran. Tendré que buscar otro camino.'),true,'right',16);
  if(id==='light')return lightLines[lang].map((t,i)=>nativeRow(i,'el',t,false,'right',8));
  if(id==='seated')return simple('irel',localized('Ну, что ж, давайте начнём…','Well, then, let’s begin…','Bien, pues, empecemos…'),false,'left',12);
  if(id==='note-reaction')return simple('irel',noteWords[lang].reaction,true,'right',2);
  if(id.startsWith('inspection:')){const key=id.slice(11),rows=(inspectWords[lang][key+'Text']||[]).map((t,i)=>nativeRow(i,'irel',t,true,'right',2));if(key==='note')rows.push(nativeRow('read','irel',noteWords[lang].read,true,'right',2));return rows;}
  if(id.startsWith('hall:'))return simple('irel',navWords[lang][id.slice(5)],true,'right',1);
  if(id.startsWith('admin:')){const key=id.slice(6),t=key==='deputy'?localized('Без разрешения руководства я туда не попаду. Нужно поговорить с Катрин.','I won’t get in without management’s permission. I need to talk to Katrin.','Sin permiso de la dirección no podré entrar. Tengo que hablar con Katrin.'):key==='katrin-repeat'?localized('Допуск уже получен. Не стоит задерживаться.','I already have access. No need to linger.','Ya tengo acceso. No hace falta entretenerme.'):adminWords[lang][key==='reception'?'talkPending':'pending'];return simple('irel',t,true,'right',13);}
  if(id==='committee-locked:admin')return simple('irel',navWords[lang].adminLineBefore,true,'right');
  if(id==='committee-locked:interrogation')return simple('irel',localized('Без разрешения на допрос меня не пропустят.','I cannot enter without interrogation permission.','No puedo entrar sin autorización para interrogar.'),true,'right');
  if(id.startsWith('committee-unrendered:'))return simple('irel',localized('Это помещение ещё не доступно в экспериментальной сборке.','This room is not yet available in the experimental build.','Esta sala aún no está disponible en la versión experimental.'),true,'right');
  return [];
 }
 function nativeSlot(id){if(id==='interrogation-story')return String(idx);if(id==='katrin')return String(katrinPage);if(id==='beta-office')return String(betaKeltPage);if(id.startsWith('inspection:'))return inspectionKey==='note'&&noteRead?'read':String(inspectionPage);if(id==='light')return String(lastLightLine);return '0';}
 window.algarBetaNativeDialogueRows=nativeRows;
 window.algarBetaNativeDialogueLanguage=()=>lang;
 window.algarBetaNativeDialogueScene=()=>scene;
 window.algarBetaNativeDialogueCurrent=()=>({id:nativeId(),slot:nativeSlot(nativeId())});
 function nativeCompatible(record,row,original){
  return record.lines.length===1&&row.speaker===original.speaker&&!!row.thought===!!original.thought&&row.side===original.side&&row.rowType!=='call'&&row.rowType!=='magic'&&!row.pose&&!row.hideAfter&&!row.choices?.some(o=>o.text?.trim())&&![row.actorX,row.actorY,row.actorFloor,row.actorSize].some(Number.isFinite)&&!row.actorOffsetY&&!row.windowX&&!row.windowY&&(row.windowScale==null||row.windowScale===100)&&(record.dialogueScale==null||record.dialogueScale===100)&&!record.dialogueX&&!record.dialogueY;
 }
 let nativeDepth=0,nativeSerial=0;
 // An edited continuous native conversation is played as one editor session.
 // Keep the original numbered checkpoints for camera/scene changes and completion.
 function groupedRowsForStart(record,source,slot){
  const first=source[0]?.slot,valid=new Set(source.map(r=>r.slot));let inherited=first;
  const rows=(record.lines||[]).map(r=>{if(valid.has(r.nativeSlot))inherited=r.nativeSlot;return {...r,nativeSlot:inherited};});
  if(slot===first)return playableDialogueLines(rows);
  return playableDialogueLines(rows.filter(r=>Number(r.nativeSlot)>=Number(slot)));
 }
 function applyNativeConversation(id,slot,record){
  const source=nativeRows(id),stamp=++nativeSerial,t=token,oldMode=mode,scope=window.algarBetaDialogueScope?.();
  const rows=groupedRowsForStart(record,source,slot),bySlot=new Map(source.map(r=>[r.slot,r]));
  const extraRoster=id==='katrin'?[]:[...new Map(source.flatMap(r=>nativeBeat(id,r.slot)).map(r=>[r.speaker,r])).values()];
  const finish=(target,last)=>{
   if(t!==token||!prologueActive)return;
   let kind='';try{kind=JSON.parse(target||'[]')[0];}catch{}
   if(kind&&kind!=='finish'){window.algarBetaRunChoice?.(target,scope);return;}
   if(id==='katrin'){katrinPage=katrinDialogue.length-1;betaDirectorAccess=true;betaProp.hidden=true;showAdmin();window.algarBetaDialogueCompleted?.('native:katrin');return;}
   if(id==='beta-office'){betaKeltPage=ALGAR_KELT_DIALOGUES.length-1;betaOfficeEnd();window.algarBetaDialogueCompleted?.('native:beta-office');return;}
   if(id==='interrogation-story'){
    nativeDepth++;try{show(script.length-1);}finally{nativeDepth--;}
    if(last?.text?.trim()){line.textContent=last.text;dialog.dataset.speaker=last.speaker;dialog.dataset.side=last.side;name.textContent=window.algarBetaEditorBridge?.characters().find(c=>c.id===last.speaker)?.name||last.speaker;dialog.classList.toggle('thought-mode',!!last.thought);}
    else dialog.hidden=true;
    window.algarBetaDialogueCompleted?.('native:interrogation-story');
   }
  };
  queueMicrotask(()=>{
   if(stamp!==nativeSerial||t!==token||!prologueActive||root.hidden||dialog.hidden||editorDialogue||mode!==oldMode||nativeId()!==id||nativeSlot(id)!==slot||root.classList.contains('algar-editor-active'))return;
   if(!rows.length){finish('',null);return;}
   root.classList.add('ae-native-edit-play');
   const started=editorDialogueStart(rows,null,null,{scale:record.dialogueScale??100,x:record.dialogueX??0,y:record.dialogueY??0,presentation:record.dialoguePresentation==='history'?'history':'classic',moodScope:'native:'+id,extraRoster,beforeLine:(s,row)=>{
    const original=bySlot.get(row.nativeSlot)||source[0],n=Number(original.slot);
    if(id==='katrin')katrinPage=n;else if(id==='beta-office')betaKeltPage=n;else{idx=n;if(scene!==original.sceneId)setScene(original.sceneId);}
    // In the edited Katrin conversation nativeSlot is a story checkpoint only.
    // The editor timeline owns poses, sides, coordinates, entrances and calls.
    // A listener keeps their last authored row until a new authored row changes it.
    if(id==='katrin'){
     if(!row.pose&&row.rowType!=='choices'){
      const previous=s.last.get(row.speaker);
      if(previous?.pose)row.pose=previous.pose;
     }
     return;
    }
    const beat=nativeBeat(id,original.slot);
    for(const entry of beat){if(entry.speaker===row.speaker){if(!row.pose)row.pose=entry.pose;if(row.actorX==null&&entry.actorX!=null)row.actorX=entry.actorX;continue;}const old=s.last.get(entry.speaker);
     if(old?.rowType==='call'||s.pair?.host.speaker===entry.speaker)continue;
     s.last.set(entry.speaker,{...old,...entry,text:'',thought:false,hideAfter:false});}
    if(id==='interrogation-story')for(const entry of extraRoster)if(entry.speaker!==row.speaker&&!beat.some(x=>x.speaker===entry.speaker)){s.last.delete(entry.speaker);queueActorExit(s,s.actors.get(entry.speaker));}
   },onEnd:(completed,target)=>{root.classList.remove('ae-native-edit-play');if(completed)finish(target,editorDialogue?.rows?.at(-1)||rows.at(-1));}});
   if(!started){root.classList.remove('ae-native-edit-play');finish('',rows.at(-1));}
  });
 }
 function applyNative(){
  if(!prologueActive||root.hidden||dialog.hidden||editorDialogue)return;
  const id=nativeId(),slot=nativeSlot(id),original=nativeRows(id).find(r=>r.slot===slot);
  if(!original)return;
  const group=window.algarBetaNativeConversationGroup?.(id);if(group){applyNativeConversation(id,slot,group);return;}
  const record=window.algarBetaNativeDialogueOverride?.(id,slot);
  if(!record||!Array.isArray(record.lines))return;
  const rows=playableDialogueLines(record.lines),stamp=++nativeSerial,t=token,oldMode=mode,oldScene=scene,scope=window.algarBetaDialogueScope?.(),waitsForAction=next.hidden;
  if(rows.length===1&&nativeCompatible(record,rows[0],original)){line.textContent=rows[0].text;return;}
  if(root.classList.contains('algar-editor-active')){if(rows[0])line.textContent=rows[0].text;return;}
  // Let the original scene finish preparing its native artwork before playing
  // a replacement slot. Completion returns to the original progression.
  queueMicrotask(()=>{
   if(stamp!==nativeSerial||t!==token||!prologueActive||root.hidden||dialog.hidden||editorDialogue||mode!==oldMode||scene!==oldScene||nativeId()!==id||nativeSlot(id)!==slot||root.classList.contains('algar-editor-active'))return;
   if(!rows.length){if(waitsForAction){dialog.hidden=true;return;}go();return;}
   root.classList.add('ae-native-edit-play');
   const started=editorDialogueStart(rows,null,null,{scale:record.dialogueScale??100,x:record.dialogueX??0,y:record.dialogueY??0,presentation:record.dialoguePresentation==='history'?'history':'classic',moodScope:'native:'+id+'|'+slot,onEnd:(completed,target)=>{
    root.classList.remove('ae-native-edit-play');if(!completed||t!==token||!prologueActive)return;
    let kind='';try{kind=JSON.parse(target||'[]')[0];}catch{}
    if(kind&&kind!=='finish'){window.algarBetaRunChoice?.(target,scope);return;}
    if(waitsForAction){const last=rows.at(-1);line.textContent=last.text;dialog.dataset.speaker=last.speaker;dialog.dataset.side=last.side;name.textContent=window.algarBetaEditorBridge?.characters().find(c=>c.id===last.speaker)?.name||last.speaker;dialog.classList.toggle('thought-mode',!!last.thought);return;}
    queueMicrotask(()=>{if(t===token&&prologueActive&&!editorDialogue)go();});
   }});
   if(!started){root.classList.remove('ae-native-edit-play');line.textContent=rows[0].text;}
  });
 }
 function nativeWrap(fn){return function(...args){nativeDepth++;try{return fn.apply(this,args);}finally{if(--nativeDepth===0)applyNative();}};}
 show=nativeWrap(show);renderKatrinLine=nativeWrap(renderKatrinLine);betaRenderOffice=nativeWrap(betaRenderOffice);renderInspection=nativeWrap(renderInspection);hallLine=nativeWrap(hallLine);adminPlaceholder=nativeWrap(adminPlaceholder);openKatrin=nativeWrap(openKatrin);committeeTravel=nativeWrap(committeeTravel);committeeNoArt=nativeWrap(committeeNoArt);closeNote=nativeWrap(closeNote);lightReaction=nativeWrap(lightReaction);showSeatedOpening=nativeWrap(showSeatedOpening);betaLine=nativeWrap(betaLine);
 // A continuous inspection is one session, even after reordering or adding
 // thoughts. The notebook keeps its distinct read/not-read alternatives.
 const priorInspection=guardLook;
 guardLook=function(key,...args){
  const id='inspection:'+key,record=window.algarBetaNativeInspectionGroup?.(id);
  if(!record||!['alan','crest'].includes(key))return priorInspection.call(this,key,...args);
  if(!prologueActive||mode!=='guard'||busy||editorDialogue||(key==='crest'&&!guardDenied))return;
  const scope=window.algarBetaDialogueScope?.(),origin=nav.querySelector('[data-look="'+key+'"]'),bounds=origin?.getBoundingClientRect(),t=token;
  nativeDepth++;try{priorInspection.call(this,key,...args);}finally{nativeDepth--;}
  if(mode!=='guard-look'||inspectionKey!==key)return;
  const rows=playableDialogueLines(record.lines||[]).map((r,i)=>({...r,thought:true,pose:r.pose||castPose(r.speaker,key==='alan'?([16,13][i]||13):([1,12,16][i]||16))}));
  const finish=target=>{if(!prologueActive||t!==token)return;inspectionKey=null;showGuard();if(target)window.algarBetaRunChoice?.(target,scope);else window.algarBetaDialogueCompleted?.('native:'+id);};
  queueMicrotask(()=>{
   if(!prologueActive||t!==token||mode!=='guard-look'||inspectionKey!==key||editorDialogue)return;
   if(root.classList.contains('algar-editor-active')){if(rows[0])line.textContent=rows[0].text;return;}
   if(!rows.length){finish('');return;}
   root.classList.add('ae-native-edit-play');
   const started=editorDialogueStart(rows,bounds?{getBoundingClientRect:()=>bounds}:null,null,{scale:record.dialogueScale??100,x:record.dialogueX??0,y:record.dialogueY??0,presentation:record.dialoguePresentation==='history'?'history':'classic',moodScope:'native:'+id,onEnd:(completed,target)=>{root.classList.remove('ae-native-edit-play');if(completed)finish(target);}});
   if(!started){root.classList.remove('ae-native-edit-play');finish('');}
  });
 };
 window.addEventListener('algar:dialogue-end',()=>root.classList.remove('ae-native-edit-play'));
 // Only completed native blocks returning to the free scene can start a
 // custom continuation. Do not fire on inspection preview or intermediate lines.
 const chainPriorGo=go;
 go=function(...args){
  const before=!editorDialogue&&prologueActive&&!busy&&!dialog.hidden&&journalModal.hidden?nativeId():'';
  const result=chainPriorGo.apply(this,args);
  // These responses can lead straight into a new scene or another line.
  if(before&&prologueActive&&!busy&&(/^(committee-locked:|committee-unrendered:|beta-knock$|beta-after-office$|light$)/.test(before))&&(dialog.hidden||nativeId()!==before))window.algarBetaPassageCompleted?.(before);
  if(before==='interrogation-story'&&idx===script.length-1&&mode==='story'&&prologueActive&&!busy)window.algarBetaPassageCompleted?.(before);
  if(before&&before!=='katrin'&&prologueActive&&!busy&&dialog.hidden&&/^(guard-first|guard-repeat|inspection:|note-reaction|hall:|admin:)/.test(before))window.algarBetaDialogueCompleted?.('native:'+before);
  return result;
 };
 function clear(){
  shapeObserver?.disconnect();entries=[];context=null;lastStamp=null;lastSide=new Map();gesture=null;suppressClick=false;list.replaceChildren();dialog.classList.remove('dh-history','dh-edge-line');viewport.scrollTop=0;
 }
 function stateForLine(){
  const session=editorDialogue;
  if(session?.layout||session?.rows[session.index]?.rowType==='choices'||!prologueActive||root.hidden||dialog.hidden)return null;
  const id=session?null:nativeId();
  const presentation=session?session.presentation:id==='guard-first'||id==='guard-repeat'?window.algarBetaGuardDialogue?.(id==='guard-first'?'first':'repeat',lang)?.dialoguePresentation:(window.algarBetaNativeDialogueOverride?.(id,nativeSlot(id))?.dialoguePresentation||window.algarBetaNativeDialoguePresentation?.(id));
  if(presentation!=='history')return null;
  const thought=dialog.classList.contains('thought-mode');
  const who=dialog.dataset.speaker||'unknown',text=line.textContent;
  if(!text.trim())return null;
  const context=session||('native:'+id);
  const position=session?session.index:mode==='story'?idx:mode==='katrin'?katrinPage:mode==='beta-office'?betaKeltPage:mode==='guard-look'?inspectionPage:null;
  const side=dialog.dataset.side==='right'?'right':'left';
  const final=!!(session?session.index===session.rows.length-1:mode==='katrin'?katrinPage===katrinDialogue.length-1:mode==='beta-office'?betaKeltPage===ALGAR_KELT_DIALOGUES.length-1:mode==='guard-look'?inspectionPage===(inspectWords[lang][inspectionKey+'Text']?.length||1)-1:next.hidden||dialog.classList.contains('p-final'));
  const cs=getComputedStyle(dialog);
  return {context,position,who,text,side,thought,final,choiceResponse:!!session?.rows[session.index]?.choiceResponse,choiceSpoken:!!session?.rows[session.index]?.choiceSpoken,label:name.textContent,voice:cs.getPropertyValue('--voice').trim()||'#d3ad79',rgb:cs.getPropertyValue('--voice-rgb').trim()||'211,173,121',dark:cs.getPropertyValue('--voice-dark').trim()||'#3b2920',light:cs.getPropertyValue('--voice-light').trim()||'#f3d9ae'};
 }
 function stamp(v){return JSON.stringify([v.position,v.who,v.text,v.side,v.thought]);}
 function latestBySpeaker(rows){
  const result=new Map();rows.forEach((v,i)=>result.set(v.who,i));return result;
 }
 function syncScrollMask(){viewport.classList.toggle('dh-reading-start',viewport.scrollHeight-viewport.clientHeight>2&&viewport.scrollTop<2);}
 function append(v){
  const direct=editorDialogue?.directChoiceOrigin;
  const previous=entries.at(-1),linked=!!(v.choiceResponse&&previous?.choiceSpoken&&previous.who!==v.who);
  const before=linked&&direct?.historyBounds?direct.historyBounds:new Map(entries.map(r=>[r.node,r.node.getBoundingClientRect()]));const wasAtEnd=viewport.scrollHeight-viewport.clientHeight-viewport.scrollTop<3;
  const priorBounds=linked?(direct?.bounds||previous.card.getBoundingClientRect()):null;
  if(linked)previous.card.classList.add('dh-selected-answer');
  // A character owns a side for each line; if the director moves that
  // character, the next line follows the actual current sprite.
  lastSide.set(v.who,v.side);
  const row=document.createElement('div');row.className='dh-row';row.dataset.side=v.side;
  const card=document.createElement('article');card.className='dh-card';card.dataset.speaker=v.who;card.style.setProperty('--dh-voice',v.voice);card.style.setProperty('--dh-rgb',v.rgb);card.style.setProperty('--dh-dark',v.dark);card.style.setProperty('--dh-light',v.light);if(v.thought)card.classList.add('dh-thought');
  const shape=createShape();
  const label=document.createElement('div');label.className='dh-name';label.textContent=v.label;
  const body=document.createElement('div');body.className='dh-text';body.textContent=v.text;
  card.append(shape,label,body);choiceDiamonds(card);row.append(card);list.append(row);entries.push({...v,node:row,card});shapeObserver?.observe(card);
  const latest=latestBySpeaker(entries);entries.forEach((r,i)=>{
   r.card.classList.toggle('is-recent',latest.get(r.who)===i);
   r.card.classList.toggle('is-current',i===entries.length-1);r.card.classList.remove('dh-choice-context');
   if(i===entries.length-1)r.card.setAttribute('aria-current','true');else r.card.removeAttribute('aria-current');
  });
  dialog.classList.toggle('dh-edge-line',entries.length===1||v.final);
  entries.forEach(r=>paintShape(r.card));viewport.scrollTop=viewport.scrollHeight;
  if(canAnimate()&&(wasAtEnd||linked&&direct)&&!(v.choiceSpoken&&direct)){
   for(const r of entries){if(linked&&r===previous){r.node.getAnimations().forEach(a=>a.cancel());r.card.getAnimations().forEach(a=>a.cancel());r.card.animate(priorChoiceMotionFrames(priorBounds,r.card.getBoundingClientRect()).map((f,i)=>({...f,opacity:i===0?1:.79})),choiceMotionTiming);continue;}const old=before.get(r.node);if(!old)continue;r.node.getAnimations().forEach(a=>a.cancel());const now=r.node.getBoundingClientRect(),dy=old.top-now.top;if(Math.abs(dy)>1){r.node.animate([{transform:'translateY('+dy+'px)'},{transform:'translateY(0)'}],linked?choiceMotionTiming:{duration:280,easing:'cubic-bezier(.2,.8,.2,1)'});}}
   card.animate([{opacity:0,translate:linked?'0 2.5cqw':'0 .7cqw'},{opacity:1,translate:'0 0'}],linked?choiceMotionTiming:{duration:260,easing:'ease-out'});
  }
  syncScrollMask();
 }
 function sync(records=[]){
  if(editorDialogue?.guardChoiceWaiting)return;
  const v=stateForLine();if(!v){if(context!==null)clear();return;}
  if(context!==v.context||records.some(r=>r.target===dialog&&r.attributeName==='hidden'&&r.oldValue===null)){clear();context=v.context;}
  const id=stamp(v);
  if(lastStamp===id){dialog.classList.toggle('dh-edge-line',entries.length===1||v.final);return;}
  // A position moving backward means a checkpoint/restart rather than a new line.
  const prior=entries.at(-1);if(prior&&v.position!==null&&prior.position!==null&&v.position<prior.position){clear();context=v.context;}
  dialog.classList.add('dh-history');lastStamp=id;append(v);
 }
 window.algarBetaSyncDialogueHistory=()=>sync();
 window.algarBetaCaptureChoiceHistory=()=>new Map(entries.map(r=>[r.node,r.node.getBoundingClientRect()]));
 window.algarBetaMountReplyChoices=(panel,linked)=>{if(!editorDialogue?.guardChoiceWaiting||!dialog.classList.contains('dh-history'))return false;const before=new Map(entries.map(r=>[r.node,r.node.getBoundingClientRect()]));list.append(panel);viewport.scrollTop=viewport.scrollHeight;const previous=entries.at(-1)?.card;if(previous)previous.classList.toggle('dh-choice-context',!!linked);if(canAnimate()){for(const r of entries){const old=before.get(r.node),now=r.node.getBoundingClientRect(),dy=old?old.top-now.top:0;if(Math.abs(dy)>1)r.node.animate([{transform:'translateY('+dy+'px)'},{transform:'translateY(0)'}],choiceMotionTiming);}panel.animate([{opacity:0,transform:'translateY(2.5cqw)'},{opacity:1,transform:'translateY(0)'}],choiceMotionTiming);}requestAnimationFrame(()=>{viewport.scrollTop=viewport.scrollHeight;});return true;};
 const observer=new MutationObserver(sync);
 observer.observe(dialog,{attributes:true,attributeOldValue:true,attributeFilter:['hidden','data-speaker','data-side','class']});
 observer.observe(name,{childList:true,characterData:true,subtree:true});observer.observe(line,{childList:true,characterData:true,subtree:true});observer.observe(next,{attributes:true,attributeFilter:['hidden']});
 observer.observe(root,{attributes:true,attributeFilter:['hidden']});
 viewport.addEventListener('scroll',syncScrollMask,{passive:true});
 // Native vertical scrolling (including inertia) remains untouched. A drag
 // must never be interpreted as a tap, even if Safari emits a synthetic click.
 let gesture=null,suppressClick=false;
 const historyActive=()=>prologueActive&&!root.hidden&&!dialog.hidden&&dialog.classList.contains('dh-history');
 function moved(g,x,y,scrollTop){return Math.hypot(x-g.x,y-g.y)>9||Math.abs(scrollTop-g.scroll)>3;}
 root.addEventListener('pointerdown',ev=>{
  if(!historyActive())return;
  if(!ev.isPrimary){suppressClick=true;return;}
  gesture={id:ev.pointerId,x:ev.clientX,y:ev.clientY,scroll:viewport.scrollTop};suppressClick=false;
 },{capture:true,passive:true});
 root.addEventListener('pointermove',ev=>{if(gesture?.id===ev.pointerId&&moved(gesture,ev.clientX,ev.clientY,viewport.scrollTop))suppressClick=true;},{capture:true,passive:true});
 root.addEventListener('pointerup',ev=>{if(gesture?.id===ev.pointerId){suppressClick=suppressClick||moved(gesture,ev.clientX,ev.clientY,viewport.scrollTop);gesture=null;}},{capture:true,passive:true});
 root.addEventListener('pointercancel',ev=>{if(gesture?.id===ev.pointerId){gesture=null;suppressClick=true;}},{capture:true,passive:true});
 // Capture before the native dialog click handler and the editor's scene
 // controls. Keep the actual game controls available when the last native
 // line waits for a separate interaction (light switch, chair, etc.).
 document.addEventListener('click',ev=>{
  if(!historyActive()||!root.contains(ev.target)||root.classList.contains('algar-editor-active')||ev.target.closest?.('#ae-dialogue-window,#algar-editor-panel,#algar-editor-toggle,#guard-reply-choice'))return;
  if(ev.target.closest('#p-back,#p-journal-button,#p-journal-modal,#p-note-modal,#algar-editor-toggle,#algar-editor-panel,#ae-dialogue-window,[data-ae-layout]'))return;
  if(!editorDialogue&&next.hidden&&!dialog.contains(ev.target))return;
  ev.preventDefault();ev.stopImmediatePropagation();
  if(suppressClick){suppressClick=false;return;}
  if(next.disabled||editorDialogue?.finishing)return;
  go();
 },true);
 viewport.addEventListener('keydown',ev=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(ev.key))ev.stopPropagation();});
 window.addEventListener('resize',()=>{if(context!==null){entries.forEach(r=>paintShape(r.card));viewport.scrollTop=viewport.scrollHeight;syncScrollMask();}});
 window.addEventListener('algar:dialogue-end',()=>{clear();queueMicrotask(sync);});
 window.addEventListener('algar:graphics-mode-change',()=>{if(context!==null)syncScrollMask();});
 sync();
})();
