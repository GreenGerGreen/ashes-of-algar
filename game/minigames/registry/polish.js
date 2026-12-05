
(function(){
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  function ensureCtx(){
    if(!AC) return null;
    if(!ctx) ctx = new AC();
    if(ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq,start,dur,type,gain,out){
    const c = ensureCtx(); if(!c) return;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq,start);
    g.gain.setValueAtTime(0.0001,start);
    g.gain.exponentialRampToValueAtTime(gain,start+0.012);
    g.gain.exponentialRampToValueAtTime(0.0001,start+dur);
    osc.connect(g); g.connect(out); osc.start(start); osc.stop(start+dur+0.02);
  }
  function noise(start,dur,gain,out){
    const c = ensureCtx(); if(!c) return;
    const buffer = c.createBuffer(1, Math.floor(c.sampleRate*dur), c.sampleRate);
    const data = buffer.getChannelData(0);
    for(let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*(1 - i/data.length);
    const src = c.createBufferSource(); src.buffer = buffer;
    const filter = c.createBiquadFilter(); filter.type='highpass'; filter.frequency.value=1100;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001,start);
    g.gain.exponentialRampToValueAtTime(gain,start+0.006);
    g.gain.exponentialRampToValueAtTime(0.0001,start+dur);
    src.connect(filter); filter.connect(g); g.connect(out); src.start(start); src.stop(start+dur+0.02);
  }
  function playClick(kind){
    const c = ensureCtx(); if(!c) return;
    const now = c.currentTime + 0.002;
    const out = c.createGain(); out.gain.value = 0.8; out.connect(c.destination);
    if(kind === 'decision'){
      tone(560, now, .13, 'triangle', .05, out);
      tone(920, now+.045, .16, 'sine', .045, out);
      tone(1280, now+.09, .14, 'sine', .028, out);
      noise(now, .05, .013, out);
    } else {
      tone(430, now, .09, 'triangle', .035, out);
      tone(710, now+.03, .08, 'sine', .02, out);
      noise(now, .028, .01, out);
    }
  }
  function onActivate(ev){
    const target = ev.target.closest('button, a, .record');
    if(!target) return;
    const kind = target.classList.contains('decision') ? 'decision' : 'soft';
    playClick(kind);
    target.classList.add('ui-clicked');
    clearTimeout(target._uiClickTimer);
    target._uiClickTimer = setTimeout(()=>target.classList.remove('ui-clicked'), 160);
  }
  function syncDecisionState(){
    document.querySelectorAll('.decision').forEach(btn=>{
      const pressed = btn.getAttribute('aria-pressed') === 'true';
      btn.classList.toggle('selected', pressed);
    });
  }
  function init(){
    document.addEventListener('pointerdown', onActivate, {passive:true});
    document.addEventListener('keydown', (ev)=>{
      if((ev.key === 'Enter' || ev.key === ' ') && document.activeElement?.matches('button,a,.record')) onActivate({target:document.activeElement});
    });
    syncDecisionState();
    const observer = new MutationObserver(syncDecisionState);
    document.querySelectorAll('.decision').forEach(btn=>observer.observe(btn,{attributes:true,attributeFilter:['aria-pressed','disabled']}));
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
