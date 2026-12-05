(() => {
  'use strict';
  // The paths are invisible. Each particle travels at a continuous angular speed,
  // with independent phase and luminance; only its own tiny point of light is drawn.
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const tau=Math.PI*2;
  const game=document.getElementById('game');
  const targets=[
    {button:document.getElementById('accept'), shell:document.querySelector('.accept-shell'), name:'accept', paths:[[1.02,.54,-.22,.91],[.91,.73,.19,-.66],[.97,.36,.33,.78]],color:[255,216,131]},
    {button:document.getElementById('reject'), shell:document.querySelector('.reject-shell'), name:'reject', paths:[[1.04,.55,.18,-.83],[.93,.74,-.20,.69],[.96,.37,-.35,-.73]],color:[255,179,128]},
    {button:document.getElementById('submitBatch'),shell:document.querySelector('.batch'),name:'submit',paths:[[1.01,.67,-.13,-.72],[.86,.45,.29,.85],[.99,.53,-.34,.59]],color:[193,240,153]}
  ];
  for(const panel of document.querySelectorAll('.task-note,.registry,.detail,.modal')){
    // These are positioned decorative pieces, not distorted full-panel images.
    const add=()=>{if(!panel.querySelector(':scope > .frame-corner'))for(const p of ['tl','tr','bl','br']){const i=document.createElement('i');i.className='frame-corner '+p;i.setAttribute('aria-hidden','true');panel.append(i)}if(!panel.querySelector(':scope > .frame-crest')){const i=document.createElement('i');i.className='frame-crest';i.setAttribute('aria-hidden','true');panel.append(i)}};
    add();if(panel.classList.contains('detail'))new MutationObserver(add).observe(panel,{childList:true});
  }
  function surface(shell,front){const c=document.createElement('canvas');c.className='spark-layer '+(front?'spark-front':'spark-back');c.setAttribute('aria-hidden','true');shell.append(c);const scale=Math.min(2,window.devicePixelRatio||1);const w=shell.offsetWidth+48,h=shell.offsetHeight+64;c.width=Math.round(w*scale);c.height=Math.round(h*scale);const ctx=c.getContext('2d');ctx.scale(scale,scale);return {ctx,w,h}}
  function random(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
  for(const [i,t] of targets.entries()){
    t.back=surface(t.shell,false);t.front=surface(t.shell,true);t.hw=t.shell.offsetWidth/2;t.hh=t.shell.offsetHeight/2;t.rand=random(8923+i*319);const r=t.rand;
    t.particles=Array.from({length:18},(_,j)=>({orbit:j%3,phase:r()*tau,glowPhase:r()*tau,glowSpeed:.75+r()*1.25,size:1.0+r()*1.35,speed:.83+r()*.34}));
    t.risers=Array.from({length:12},()=>({phase:r(),x:r(),speed:.10+r()*.18,size:.65+r()*.85,drift:(r()-.5)*12}));
  }
  let raf=0;
  function spark(ctx,x,y,radius,alpha,color){if(alpha<.012)return;ctx.globalAlpha=alpha;const r=radius*5.2;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,249,217,1)');g.addColorStop(.19,`rgba(${color.join(',')},.96)`);g.addColorStop(.42,`rgba(${color.join(',')},.23)`);g.addColorStop(1,`rgba(${color.join(',')},0)`);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.fillStyle='#fff9de';ctx.beginPath();ctx.arc(x,y,radius*.48,0,tau);ctx.fill();if(alpha>.78&&radius>1.8){ctx.globalAlpha=(alpha-.78)*1.8;ctx.beginPath();ctx.moveTo(x,y-radius*2.7);ctx.lineTo(x+radius*.36,y-radius*.36);ctx.lineTo(x+radius*2.7,y);ctx.lineTo(x+radius*.36,y+radius*.36);ctx.lineTo(x,y+radius*2.7);ctx.lineTo(x-radius*.36,y+radius*.36);ctx.lineTo(x-radius*2.7,y);ctx.lineTo(x-radius*.36,y-radius*.36);ctx.closePath();ctx.fill()}ctx.globalAlpha=1}
  function draw(now){raf=0;let alive=false;const sec=now/1000;
    for(const t of targets){const b=t.back,f=t.front; b.ctx.clearRect(0,0,b.w,b.h); f.ctx.clearRect(0,0,f.w,f.h);if(!t.active)continue;alive=true;const cx=b.w/2,cy=b.h/2,hw=t.hw,hh=t.hh;
      for(const p of t.particles){const [rx,ry,tilt,velocity]=t.paths[p.orbit];const a=p.phase+sec*velocity*p.speed;const u=Math.cos(a)*hw*rx,v=Math.sin(a)*hh*ry;const x=cx+u*Math.cos(tilt)-v*Math.sin(tilt),y=cy+u*Math.sin(tilt)+v*Math.cos(tilt);
        const fade=Math.pow(Math.max(0,Math.sin(sec*p.glowSpeed+p.glowPhase)),2.3);const depth=Math.sin(a+(p.orbit===1?1.8:0.35));const layer=depth>0?f:b;spark(layer.ctx,x,y,p.size*(.6+.7*fade),fade*(depth>0?.94:.72),t.color)}
      for(const p of t.risers){const q=(p.phase+sec*p.speed)%1;const fade=Math.sin(q*Math.PI)**2;const x=24+p.x*(b.w-48)+p.drift*q,y=b.h-25-q*(b.h-36);spark(f.ctx,x,y,p.size*(.6+.4*fade),fade*.56,t.color)}
    }
    if(alive&&!document.hidden&&!reduced.matches)raf=requestAnimationFrame(draw);
  }
  function sync(){let active=false;const visible=!game.inert&&!document.hidden;for(const t of targets){t.active=visible&&!t.button.disabled&&(t.name==='submit'?t.button.textContent.includes('Отправить'):t.button.getAttribute('aria-pressed')==='true');t.shell.classList.toggle('fx-active',t.active);active ||= t.active;if(!t.active)for(const l of [t.back,t.front])l.ctx.clearRect(0,0,l.w,l.h)}if(active&&!raf&&!reduced.matches)raf=requestAnimationFrame(draw);else if(!active&&raf){cancelAnimationFrame(raf);raf=0}}
  const watcher=new MutationObserver(sync);for(const t of targets)watcher.observe(t.button,{attributes:true,attributeFilter:['disabled','aria-pressed'],childList:true});watcher.observe(game,{attributes:true,attributeFilter:['inert']});document.addEventListener('visibilitychange',sync);if(reduced.addEventListener)reduced.addEventListener('change',sync);sync();
  // Quiet, original UI audio; unlocked only by a real click/tap. No sound for disabled controls.
  const AC=window.AudioContext||window.webkitAudioContext;let audio;
  function sound(isDecision){if(!AC)return;try{audio ||= new AC();if(audio.state==='suspended')audio.resume().catch(()=>{});const t=audio.currentTime;const notes=isDecision?[[570,0,.115,.038],[925,.034,.14,.026],[1360,.063,.12,.012]]:[[510,0,.065,.028],[825,.018,.075,.014]];for(const [freq,offset,duration,gain] of notes){const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.0001,t+offset);g.gain.exponentialRampToValueAtTime(gain,t+offset+.007);g.gain.exponentialRampToValueAtTime(.0001,t+offset+duration);o.connect(g);g.connect(audio.destination);o.start(t+offset);o.stop(t+offset+duration+.01);o.onended=()=>{o.disconnect();g.disconnect()}}}catch(e){}}
  document.addEventListener('click',ev=>{const el=ev.target.closest('button,a.button');if(!el||el.disabled)return;sound(el.classList.contains('decision')||el.id==='submitBatch');el.classList.add('ui-clicked');setTimeout(()=>el.classList.remove('ui-clicked'),130)},true);
})();
