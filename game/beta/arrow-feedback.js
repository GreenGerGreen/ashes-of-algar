/* Explicit transient feedback; native button navigation and editor gestures are unchanged. */
(()=>{
 'use strict';
 const stage=document.getElementById('stage'),root=document.getElementById('prologue');
 if(!stage||!root)return;
 // Shared visible-time phase: no jump from the walking/loading screen or a stalled frame.
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const nav=document.getElementById('p-nav'),door=document.getElementById('p-door-next');
 let pulseFrame=0,lastFrame=null,elapsed=0;
 const enabled=()=>!root.hidden&&!document.hidden&&!stage.classList.contains('still')&&!reduced.matches&&(!nav?.hidden||!door?.hidden||!!root.querySelector('button.ae-extra:not([hidden]):not([data-ae-deleted]):not([data-ae-removed])'));
 function resetPulse(){
  if(pulseFrame)cancelAnimationFrame(pulseFrame);
  pulseFrame=0;lastFrame=null;elapsed=0;stage.style.removeProperty('--algar-arrow-pulse');
 }
 function tick(now){
  pulseFrame=0;
  if(!enabled()){resetPulse();return;}
  if(lastFrame!==null)elapsed=(elapsed+Math.min(34,Math.max(0,now-lastFrame)))%2400;
  lastFrame=now;
  stage.style.setProperty('--algar-arrow-pulse',((1-Math.cos(elapsed*2*Math.PI/2400))/2).toFixed(4));
  pulseFrame=requestAnimationFrame(tick);
 }
 function syncPulse(){
  if(!enabled())resetPulse();
  else if(!pulseFrame){lastFrame=null;elapsed=0;stage.style.setProperty('--algar-arrow-pulse','0');pulseFrame=requestAnimationFrame(tick);}
 }
 new MutationObserver(syncPulse).observe(root,{attributes:true,attributeFilter:['hidden']});
 for(const node of [nav,door])if(node)new MutationObserver(syncPulse).observe(node,{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(syncPulse).observe(stage,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',syncPulse);
 if(reduced.addEventListener)reduced.addEventListener('change',syncPulse);else reduced.addListener?.(syncPulse);
 syncPulse();
 let pressed=null,pointer=null,origin=null;
 function reset(){if(pressed)pressed.classList.remove('algar-arrow-pressed');pressed=null;pointer=null;origin=null;}
 function arrow(target){
  // Editing measures the resting artwork, never the transient pressed state.
  if(root.classList.contains('algar-editor-active'))return null;
  const b=target?.closest?.('.p-way,#p-door-next');
  return b&&root.contains(b)&&!b.disabled&&!b.closest('[hidden]')&&b.querySelector('.way-mark:not(.ae-portal-active)')?b:null;
 }
 document.addEventListener('pointerdown',e=>{
  reset();stage.dataset.arrowInput=e.pointerType||'pointer';
  if(e.button!==0||e.isPrimary===false)return;
  const b=arrow(e.target);if(!b)return;
  pressed=b;pointer=e.pointerId;origin=[e.clientX,e.clientY];b.classList.add('algar-arrow-pressed');
 },true);
 document.addEventListener('pointermove',e=>{if(pointer===e.pointerId&&origin&&Math.hypot(e.clientX-origin[0],e.clientY-origin[1])>14)reset();},true);
 function end(e){if(pointer===e.pointerId)reset();}
 for(const event of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(event,end,true);
 document.addEventListener('click',reset,true);
 document.addEventListener('keydown',e=>{
  stage.dataset.arrowInput='keyboard';
  if(e.repeat||!['Enter',' '].includes(e.key))return;
  reset();const b=arrow(e.target);if(b){pressed=b;b.classList.add('algar-arrow-pressed');}
 },true);
 document.addEventListener('keyup',e=>{if(['Enter',' '].includes(e.key))reset();},true);
 document.addEventListener('focusout',e=>{if(e.target===pressed)reset();},true);
 window.addEventListener('blur',reset);
 window.addEventListener('algar:graphics-mode-change',reset);
 document.addEventListener('visibilitychange',reset);
 new MutationObserver(()=>{if(pressed&&(!pressed.isConnected||pressed.closest('[hidden]')))reset();}).observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
})();
