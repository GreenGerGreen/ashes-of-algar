(()=>{
 'use strict';
 const btn=document.getElementById('p-switch');if(!btn)return;
 const glyph=(dir)=>`<g class="chevron-${dir}" ${dir==='down'?'transform="translate(0 16) scale(1 -1)"':''}><path class="chevron-outline" d="M1 12 12 1 23 12 21 15 12 7 3 15Z"/><path class="chevron-gold" d="M2.4 12 12 2.4 21.6 12 20.7 13.2 12 5.4 3.3 13.2Z"/><path class="chevron-highlight" d="M4 10.9 12 2.4 20 10.9 12 4.2Z"/></g>`;
 const chevron=`<svg class="switch-chevron" viewBox="0 0 24 16" focusable="false" aria-hidden="true">${glyph('up')}${glyph('down')}</svg>`;
 btn.innerHTML=`<span class="switch-swipe-shell" aria-hidden="true"><span class="switch-rail switch-rail-left"></span><span class="switch-arrow-stack">${chevron.repeat(3)}</span><span class="switch-rail switch-rail-right"></span></span>`;
 const stack=btn.querySelector('.switch-arrow-stack');let timer=0,pointer=null,allowClick=false;
 const direction=()=>window.algarBetaSliderDirection?.(btn)||(btn.getAttribute('aria-pressed')==='true'?'down':'up');
 function syncDirection(){const dir=direction();clearTimeout(timer);if(btn.hidden||btn.dataset.swipeDirection===dir){btn.dataset.swipeDirection=dir;stack.classList.remove('is-fading');return;}stack.classList.add('is-fading');timer=setTimeout(()=>{btn.dataset.swipeDirection=direction();stack.classList.remove('is-fading');},110);}
 const threshold=()=>Math.min(34,Math.max(14,btn.getBoundingClientRect().height*.30));
 function valid(dx,dy,dir){return Math.abs(dy)>=threshold()&&Math.abs(dy)>=Math.abs(dx)*1.18&&(dir==='up'?dy<0:dy>0);}
 function activate(){if(btn.hidden)return;allowClick=true;try{btn.click();window.algarBetaSliderActivated?.(btn);syncDirection();}finally{allowClick=false;}}
 btn.addEventListener('click',e=>{if(allowClick)return;e.preventDefault();e.stopImmediatePropagation();},true);
 btn.addEventListener('keydown',e=>{if(!['Enter',' '].includes(e.key)||e.repeat)return;e.preventDefault();e.stopPropagation();activate();});
 btn.addEventListener('pointerdown',e=>{if(btn.hidden||e.button>0||pointer)return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY,dir:direction()};btn.classList.add('is-swipe-armed');try{btn.setPointerCapture(e.pointerId)}catch{}e.preventDefault();});
 btn.addEventListener('pointermove',e=>{if(!pointer||e.pointerId!==pointer.id)return;btn.classList.toggle('swipe-ready',valid(e.clientX-pointer.x,e.clientY-pointer.y,pointer.dir));e.preventDefault();});
 function end(e){if(!pointer||e.pointerId!==pointer.id)return;const p=pointer;pointer=null;btn.classList.remove('is-swipe-armed','swipe-ready');try{btn.releasePointerCapture(p.id)}catch{}if(e.type==='pointerup'&&p.dir===direction()&&valid(e.clientX-p.x,e.clientY-p.y,p.dir))activate();e.preventDefault();}
 btn.addEventListener('pointerup',end);btn.addEventListener('pointercancel',end);btn.addEventListener('lostpointercapture',()=>{pointer=null;btn.classList.remove('is-swipe-armed','swipe-ready');});
 window.algarBetaNativeSliderActivate=activate;window.algarBetaNativeSliderSync=syncDirection;
 new MutationObserver(syncDirection).observe(btn,{attributes:true,attributeFilter:['aria-pressed','hidden']});syncDirection();
})();
