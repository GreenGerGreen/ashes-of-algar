/* Load the unchanged game controller; attach a small checkpoint adapter inside its
   lexical scope. If the controller changes incompatibly, the original game still loads. */
(async()=>{
 'use strict';
 const launch=document.getElementById('storyLaunch');
 const controls=[...document.querySelectorAll('#stage nav button')];
 const saved=controls.map(b=>b.disabled);controls.forEach(b=>b.disabled=true);
 const load=(src)=>new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>reject(Error('Не удалось загрузить '+src));document.body.append(s)});
 let loaded=false;
 try {
  const [core,bridge,committee,history,admin]=await Promise.all(['game.js?v=422','story-bridge.js?v=433','committee-beta.js?v=421','dialogue-history.js?v=386','admin-sequence.js?v=438'].map(async name=>{const r=await fetch(name,{cache:'no-cache'});if(!r.ok)throw Error(name+' '+r.status);return r.text()}));
  const mark='window.startAlgarPrologue=start;';
  if(core.split(mark).length!==2)throw Error('Контрольная точка контроллера изменилась.');
  // The only source used is the same-origin, installed game script. No user text or external code is evaluated.
  const accented=core.replace(/Алан(?=(?:а|у|ом|е)?(?:[^А-ЯЁа-яё]|$))/gu,'А́лан');
  const patched=accented.replace('assets/items/alan-note.webp','assets/items/alan-note-cut119.webp').replace('assets/locations/repeat-dark.webp','assets/locations/repeat-dark.webp?v=119').replace('assets/locations/repeat-lit.webp','assets/locations/repeat-lit.webp?v=119').replace(mark,bridge+'\n'+committee+'\n'+history+'\n'+admin+'\n'+mark);
  const url=URL.createObjectURL(new Blob([patched],{type:'text/javascript'}));
  try {await load(url);loaded=typeof window.startAlgarPrologue==='function';}finally{URL.revokeObjectURL(url)}
  if(!loaded)throw Error('Контроллер не запустился.');
  if(window.algarNoteReady)await window.algarNoteReady;
 } catch(err){console.error('Algar story adapter',err);if(!loaded)await load('game.js');}
 try {
  await load('registry-launch.js?v=191');await load('archive-launch.js?v=191');await load('sky-control.js');
 }finally{controls.forEach((b,i)=>b.disabled=saved[i]);if(launch)launch.disabled=typeof window.algarStoryJump!=='function';}
 document.dispatchEvent(new Event('algar-story-ready'));
})().catch(err=>{console.error(err);const p=document.getElementById('storyError');if(p)p.textContent=String(err);});
