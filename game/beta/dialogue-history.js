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
  for(const id of Object.keys(committeePins)){if(vestibuleAliases.has(id))continue;all.push(['committee-locked:'+id,'Закрытая сцена: '+committeeName(id)],['committee-unrendered:'+id,'Недоступная сцена: '+committeeName(id)]);}
  return all.map(([id,label])=>({id,label}));
 };
 // Only completed native blocks returning to the free scene can start a
 // custom continuation. Do not fire on inspection preview or intermediate lines.
 const chainPriorGo=go;
 go=function(...args){
  const before=!editorDialogue&&prologueActive&&!busy&&!dialog.hidden&&journalModal.hidden?nativeId():'';
  const result=chainPriorGo.apply(this,args);
  if(before&&before!=='katrin'&&prologueActive&&!busy&&dialog.hidden&&/^(guard-first|guard-repeat|inspection:|note-reaction|hall:|admin:)/.test(before))window.algarBetaDialogueCompleted?.('native:'+before);
  return result;
 };
 function clear(){
  shapeObserver?.disconnect();entries=[];context=null;lastStamp=null;lastSide=new Map();gesture=null;suppressClick=false;list.replaceChildren();dialog.classList.remove('dh-history','dh-edge-line');viewport.scrollTop=0;
 }
 function stateForLine(){
  const session=editorDialogue;
  if(session?.layout||!prologueActive||root.hidden||dialog.hidden)return null;
  const id=session?null:nativeId();
  const presentation=session?session.presentation:id==='guard-first'||id==='guard-repeat'?window.algarBetaGuardDialogue?.(id==='guard-first'?'first':'repeat',lang)?.dialoguePresentation:window.algarBetaNativeDialoguePresentation?.(id);
  if(presentation!=='history')return null;
  const thought=dialog.classList.contains('thought-mode');
  const who=dialog.dataset.speaker||'unknown',text=line.textContent;
  if(!text.trim())return null;
  const context=session||('native:'+id);
  const position=session?session.index:mode==='story'?idx:mode==='katrin'?katrinPage:mode==='beta-office'?betaKeltPage:mode==='guard-look'?inspectionPage:null;
  const side=dialog.dataset.side==='right'?'right':'left';
  const final=!!(session?session.index===session.rows.length-1:mode==='katrin'?katrinPage===katrinDialogue.length-1:mode==='beta-office'?betaKeltPage===ALGAR_KELT_DIALOGUES.length-1:mode==='guard-look'?inspectionPage===(inspectWords[lang][inspectionKey+'Text']?.length||1)-1:next.hidden||dialog.classList.contains('p-final'));
  const cs=getComputedStyle(dialog);
  return {context,position,who,text,side,thought,final,label:name.textContent,voice:cs.getPropertyValue('--voice').trim()||'#d3ad79',rgb:cs.getPropertyValue('--voice-rgb').trim()||'211,173,121',dark:cs.getPropertyValue('--voice-dark').trim()||'#3b2920',light:cs.getPropertyValue('--voice-light').trim()||'#f3d9ae'};
 }
 function stamp(v){return JSON.stringify([v.position,v.who,v.text,v.side,v.thought]);}
 function latestBySpeaker(rows){
  const result=new Map();rows.forEach((v,i)=>result.set(v.who,i));return result;
 }
 function syncScrollMask(){viewport.classList.toggle('dh-reading-start',viewport.scrollHeight-viewport.clientHeight>2&&viewport.scrollTop<2);}
 function append(v){
  const before=new Map(entries.map(r=>[r.node,r.node.getBoundingClientRect()]));const wasAtEnd=viewport.scrollHeight-viewport.clientHeight-viewport.scrollTop<3;
  // A character owns a side for each line; if the director moves that
  // character, the next line follows the actual current sprite.
  lastSide.set(v.who,v.side);
  const row=document.createElement('div');row.className='dh-row';row.dataset.side=v.side;
  const card=document.createElement('article');card.className='dh-card';card.dataset.speaker=v.who;card.style.setProperty('--dh-voice',v.voice);card.style.setProperty('--dh-rgb',v.rgb);card.style.setProperty('--dh-dark',v.dark);card.style.setProperty('--dh-light',v.light);if(v.thought)card.classList.add('dh-thought');
  const shape=createShape();
  const label=document.createElement('div');label.className='dh-name';label.textContent=v.label;
  const body=document.createElement('div');body.className='dh-text';body.textContent=v.text;
  card.append(shape,label,body);row.append(card);list.append(row);entries.push({...v,node:row,card});shapeObserver?.observe(card);
  const latest=latestBySpeaker(entries);entries.forEach((r,i)=>{
   r.card.classList.toggle('is-recent',latest.get(r.who)===i);
   r.card.classList.toggle('is-current',i===entries.length-1);
   if(i===entries.length-1)r.card.setAttribute('aria-current','true');else r.card.removeAttribute('aria-current');
  });
  dialog.classList.toggle('dh-edge-line',entries.length===1||v.final);
  entries.forEach(r=>paintShape(r.card));viewport.scrollTop=viewport.scrollHeight;
  if(canAnimate()&&wasAtEnd){
   for(const r of entries){const old=before.get(r.node);if(!old)continue;const now=r.node.getBoundingClientRect(),dy=old.top-now.top;if(Math.abs(dy)>1){r.node.getAnimations().forEach(a=>a.cancel());r.node.animate([{transform:'translateY('+dy+'px)'},{transform:'translateY(0)'}],{duration:280,easing:'cubic-bezier(.2,.8,.2,1)'});}}
   card.animate([{opacity:0,translate:'0 .7cqw'},{opacity:1,translate:'0 0'}],{duration:260,easing:'ease-out'});
  }
  syncScrollMask();
 }
 function sync(records=[]){
  const v=stateForLine();if(!v){if(context!==null)clear();return;}
  if(context!==v.context||records.some(r=>r.target===dialog&&r.attributeName==='hidden'&&r.oldValue===null)){clear();context=v.context;}
  const id=stamp(v);
  if(lastStamp===id){dialog.classList.toggle('dh-edge-line',entries.length===1||v.final);return;}
  // A position moving backward means a checkpoint/restart rather than a new line.
  const prior=entries.at(-1);if(prior&&v.position!==null&&prior.position!==null&&v.position<prior.position){clear();context=v.context;}
  dialog.classList.add('dh-history');lastStamp=id;append(v);
 }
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
  if(!historyActive()||!root.contains(ev.target))return;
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
