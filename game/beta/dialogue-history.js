/* BETA 2.62: chronological, two-sided dialogue presentation.
   Loaded inside the existing controller. Never advances or rewrites the plot. */
(()=>{
 'use strict';
 const viewport=document.createElement('div');viewport.className='dh-viewport';viewport.dataset.dialogueHistoryScroll='';viewport.setAttribute('role','region');viewport.setAttribute('aria-label','История диалога');viewport.tabIndex=0;
 const list=document.createElement('div');list.className='dh-list';viewport.append(list);
 const controls=document.createElement('div');controls.className='dh-scroll-controls';controls.dataset.dialogueHistoryScroll='';
 function scrollButton(label,path,action){
  const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);b.title=label;b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';b.onclick=ev=>{ev.stopPropagation();action();};controls.append(b);return b;
 }
 const canAnimate=()=>motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const scrollByPage=direction=>viewport.scrollBy({top:direction*viewport.clientHeight*.65,behavior:canAnimate()?'smooth':'auto'});
 const up=scrollButton('Предыдущие реплики','M5 15l7-7 7 7',()=>scrollByPage(-1));
 const down=scrollButton('К последним репликам','M5 9l7 7 7-7',()=>viewport.scrollTo({top:viewport.scrollHeight,behavior:canAnimate()?'smooth':'auto'}));
 dialog.append(viewport,controls);
 let entries=[],context=null,lastStamp=null,lastSide=new Map();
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
 function clear(){
  entries=[];context=null;lastStamp=null;lastSide=new Map();list.replaceChildren();dialog.classList.remove('dh-history','dh-edge-line');viewport.scrollTop=0;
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
  return {context,position,who,text,side,thought,final,label:name.textContent,voice:cs.getPropertyValue('--voice').trim()||'#d3ad79'};
 }
 function stamp(v){return JSON.stringify([v.position,v.who,v.text,v.side,v.thought]);}
 function latestBySpeaker(rows){
  const result=new Map();rows.forEach((v,i)=>result.set(v.who,i));return result;
 }
 function updateButtons(){const max=viewport.scrollHeight-viewport.clientHeight;up.disabled=viewport.scrollTop<2;down.disabled=max-viewport.scrollTop<2;controls.hidden=max<2;}
 function append(v){
  const before=new Map(entries.map(r=>[r.node,r.node.getBoundingClientRect()]));const wasAtEnd=viewport.scrollHeight-viewport.clientHeight-viewport.scrollTop<3;
  // A character owns a side for each line; if the director moves that
  // character, the next line follows the actual current sprite.
  lastSide.set(v.who,v.side);
  const row=document.createElement('div');row.className='dh-row';row.dataset.side=v.side;
  const card=document.createElement('article');card.className='dh-card';card.dataset.speaker=v.who;card.style.setProperty('--dh-voice',v.voice);if(v.thought)card.classList.add('dh-thought');
  const label=document.createElement('div');label.className='dh-name';label.textContent=v.label;
  const body=document.createElement('div');body.className='dh-text';body.textContent=v.text;
  card.append(label,body);row.append(card);list.append(row);entries.push({...v,node:row,card});
  const latest=latestBySpeaker(entries);entries.forEach((r,i)=>{
   r.card.classList.toggle('is-recent',latest.get(r.who)===i);
   r.card.classList.toggle('is-current',i===entries.length-1);
   if(i===entries.length-1)r.card.setAttribute('aria-current','true');else r.card.removeAttribute('aria-current');
  });
  dialog.classList.toggle('dh-edge-line',entries.length===1||v.final);
  viewport.scrollTop=viewport.scrollHeight;
  if(canAnimate()&&wasAtEnd){
   for(const r of entries){const old=before.get(r.node);if(!old)continue;const now=r.node.getBoundingClientRect(),dy=old.top-now.top;if(Math.abs(dy)>1){r.node.getAnimations().forEach(a=>a.cancel());r.node.animate([{transform:'translateY('+dy+'px)'},{transform:'translateY(0)'}],{duration:280,easing:'cubic-bezier(.2,.8,.2,1)'});}}
   card.animate([{opacity:0,translate:'0 .7cqw'},{opacity:1,translate:'0 0'}],{duration:260,easing:'ease-out'});
  }
  updateButtons();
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
 viewport.addEventListener('scroll',updateButtons,{passive:true});
 viewport.addEventListener('click',ev=>{if(!ev.target.closest('.dh-card.is-current'))ev.stopPropagation();});
 viewport.addEventListener('keydown',ev=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(ev.key)){ev.stopPropagation();if(ev.key===' '){ev.preventDefault();scrollByPage(1);}}});
 controls.addEventListener('click',ev=>ev.stopPropagation());
 window.addEventListener('resize',()=>{if(context!==null){viewport.scrollTop=viewport.scrollHeight;updateButtons();}});
 window.addEventListener('algar:dialogue-end',()=>{clear();queueMicrotask(sync);});
 window.addEventListener('algar:graphics-mode-change',()=>{if(context!==null)updateButtons();});
 sync();
})();
