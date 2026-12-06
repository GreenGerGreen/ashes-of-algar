(()=>{
  function enhanceSwitch(){
    const btn=document.getElementById('p-switch');
    if(!btn || btn.dataset.swipeEnhanced==='1') return;
    btn.dataset.swipeEnhanced='1';
    btn.innerHTML=''
      +'<span class="switch-swipe-shell" aria-hidden="true">'
      +  '<span class="switch-rail switch-rail-left"></span>'
      +  '<span class="switch-arrow-stack">'
      +    '<svg class="switch-chevron" viewBox="0 0 24 16" focusable="false" aria-hidden="true"><path d="M4 12 12 4l8 8"/></svg>'
      +    '<svg class="switch-chevron" viewBox="0 0 24 16" focusable="false" aria-hidden="true"><path d="M4 12 12 4l8 8"/></svg>'
      +    '<svg class="switch-chevron" viewBox="0 0 24 16" focusable="false" aria-hidden="true"><path d="M4 12 12 4l8 8"/></svg>'
      +  '</span>'
      +  '<span class="switch-rail switch-rail-right"></span>'
      +'</span>';

    const thresholdPx=34;
    const minDominance=1.18;
    let pointer=null;
    let allowClick=false;

    function syncDirection(){
      const pressed=btn.getAttribute('aria-pressed')==='true';
      const dir=pressed?'down':'up';
      btn.dataset.swipeDirection=dir;
      if(!pointer) btn.classList.remove('is-swipe-armed','swipe-ready');
    }

    function clearState(){
      pointer=null;
      btn.classList.remove('is-swipe-armed','swipe-ready');
      btn.style.removeProperty('--swipe-dy');
      try{ if(btn.hasPointerCapture?.(pointer?.id)) btn.releasePointerCapture(pointer.id); }catch(_){ }
    }

    function evaluateGesture(dx,dy){
      const dir=btn.dataset.swipeDirection||'up';
      const absX=Math.abs(dx), absY=Math.abs(dy);
      if(absY < thresholdPx || absY < absX*minDominance) return false;
      return dir==='up' ? dy <= -thresholdPx : dy >= thresholdPx;
    }

    btn.addEventListener('click',e=>{
      if(allowClick){ allowClick=false; return; }
      e.preventDefault();
      e.stopImmediatePropagation();
    },true);

    btn.addEventListener('keydown',e=>{
      if(e.key!=='Enter' && e.key!==' ') return;
      e.preventDefault();
      allowClick=true;
      btn.classList.add('swipe-fired');
      setTimeout(()=>btn.classList.remove('swipe-fired'),380);
      btn.click();
    });

    btn.addEventListener('pointerdown',e=>{
      if(btn.hidden || e.button>0) return;
      pointer={id:e.pointerId,startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY};
      btn.classList.add('is-swipe-armed');
      try{ btn.setPointerCapture?.(e.pointerId); }catch(_){ }
      e.preventDefault();
    });

    btn.addEventListener('pointermove',e=>{
      if(!pointer || e.pointerId!==pointer.id) return;
      pointer.lastX=e.clientX;
      pointer.lastY=e.clientY;
      const dx=e.clientX-pointer.startX;
      const dy=e.clientY-pointer.startY;
      btn.style.setProperty('--swipe-dy', String(dy));
      btn.classList.toggle('swipe-ready', evaluateGesture(dx,dy));
      e.preventDefault();
    });

    function endPointer(e){
      if(!pointer || e.pointerId!==pointer.id) return;
      const dx=(e.clientX||pointer.lastX)-pointer.startX;
      const dy=(e.clientY||pointer.lastY)-pointer.startY;
      const ok=e.type==='pointerup' && evaluateGesture(dx,dy);
      const releaseId=pointer.id;
      pointer=null;
      btn.classList.remove('is-swipe-armed','swipe-ready');
      btn.style.removeProperty('--swipe-dy');
      try{ btn.releasePointerCapture?.(releaseId); }catch(_){ }
      if(ok){
        allowClick=true;
        btn.classList.add('swipe-fired');
        setTimeout(()=>btn.classList.remove('swipe-fired'),420);
        btn.click();
      }
      e.preventDefault();
    }

    btn.addEventListener('pointerup',endPointer);
    btn.addEventListener('pointercancel',endPointer);
    btn.addEventListener('lostpointercapture',()=>{
      if(pointer){
        pointer=null;
        btn.classList.remove('is-swipe-armed','swipe-ready');
        btn.style.removeProperty('--swipe-dy');
      }
    });

    new MutationObserver(syncDirection).observe(btn,{attributes:true,attributeFilter:['aria-pressed','hidden']});
    syncDirection();
  }

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',enhanceSwitch,{once:true});
  else enhanceSwitch();
})();
