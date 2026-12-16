/* Explicit transient feedback; native button navigation and editor gestures are unchanged. */
(()=>{
 'use strict';
 const stage=document.getElementById('stage'),root=document.getElementById('prologue');
 if(!stage||!root)return;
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
