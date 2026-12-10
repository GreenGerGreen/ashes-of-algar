/* Explicit transient feedback; native button navigation and editor gestures are unchanged. */
(()=>{
 'use strict';
 const stage=document.getElementById('stage'),root=document.getElementById('prologue');
 if(!stage||!root)return;
 // Shared absolute-time phase, not independent CSS animations on individual arrows.
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 let pulseFrame=0,lastPaint=-Infinity;
 function pulseAt(now){return (1-Math.cos(now*2*Math.PI/2800))/2;}
 function tick(now){
  pulseFrame=0;
  if(root.hidden||document.hidden||stage.classList.contains('still')||reduced.matches){stage.style.removeProperty('--algar-arrow-pulse');return;}
  if(now-lastPaint>=30){stage.style.setProperty('--algar-arrow-pulse',pulseAt(now).toFixed(4));lastPaint=now;}
  pulseFrame=requestAnimationFrame(tick);
 }
 function syncPulse(){
  if(root.hidden||document.hidden||stage.classList.contains('still')||reduced.matches){
   if(pulseFrame)cancelAnimationFrame(pulseFrame);pulseFrame=0;lastPaint=-Infinity;stage.style.removeProperty('--algar-arrow-pulse');
  }else if(!pulseFrame)pulseFrame=requestAnimationFrame(tick);
 }
 new MutationObserver(syncPulse).observe(root,{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(syncPulse).observe(stage,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',syncPulse);
 if(reduced.addEventListener)reduced.addEventListener('change',syncPulse);else reduced.addListener?.(syncPulse);
 syncPulse();
 let pressed=null,pointer=null,origin=null;
 function reset(){if(pressed)pressed.classList.remove('algar-arrow-pressed');pressed=null;pointer=null;origin=null;}
 function arrow(target){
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
