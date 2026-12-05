(() => {
  'use strict';
  // The paths are invisible. Each particle travels at a continuous angular speed,
  // with independent phase and luminance; only its own tiny point of light is drawn.
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const tau=Math.PI*2;
  const game=document.getElementById('game');
  const targets=[
    {button:document.getElementById('accept'), shell:document.querySelector('.accept-shell'), name:'accept', paths:[[1.03,1.10,-.12,2.4],[.89,1.25,.13,-2.05],[.96,.79,.07,2.75]],color:[255,216,131]},
    {button:document.getElementById('reject'), shell:document.querySelector('.reject-shell'), name:'reject', paths:[[1.03,1.10,.12,-2.25],[.90,1.28,-.12,2.65],[.97,.78,-.07,-2.1]],color:[255,179,128]},
    {button:document.getElementById('submitBatch'),shell:document.querySelector('.batch'),name:'submit',paths:[[1.01,1.04,-.055,-2.0],[.88,1.34,.06,2.35],[.97,.72,-.075,2.7]],color:[193,240,153]}
  ];
  for(const panel of document.querySelectorAll('.task-note,.registry,.detail,.modal')){
    // These are positioned decorative pieces, not distorted full-panel images.
    const add=()=>{if(!panel.querySelector(':scope > .frame-corner'))for(const p of ['tl','tr','bl','br']){const i=document.createElement('i');i.className='frame-corner '+p;i.setAttribute('aria-hidden','true');panel.append(i)}if(!panel.querySelector(':scope > .frame-crest')){const i=document.createElement('i');i.className='frame-crest';i.setAttribute('aria-hidden','true');panel.append(i)}};
    add();if(panel.classList.contains('detail'))new MutationObserver(add).observe(panel,{childList:true});
  }
  function surface(shell,front){const c=document.createElement('canvas');c.className='spark-layer '+(front?'spark-front':'spark-back');c.setAttribute('aria-hidden','true');shell.append(c);const scale=Math.min(2,window.devicePixelRatio||1);const w=shell.offsetWidth+48,h=shell.offsetHeight+56;c.width=Math.round(w*scale);c.height=Math.round(h*scale);const ctx=c.getContext('2d');ctx.scale(scale,scale);return {ctx,w,h}}
  function random(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
  for(const [i,t] of targets.entries()){
    t.back=surface(t.shell,false);t.front=surface(t.shell,true);t.hw=t.shell.offsetWidth/2;t.hh=t.shell.offsetHeight/2;t.rand=random(8923+i*319);const r=t.rand;
    t.particles=Array.from({length:t.name==='submit'?3:0},(_,j)=>({orbit:j,phase:j*tau/3+r()*.5,glowPhase:j/3+r()*.12,period:3.1+r()*.9,size:1.35+r()*.55,speed:.91+r()*.18,tail:.38+r()*.19}));
    if(t.name==='submit'){
      const x=24,y=28,w=t.shell.offsetWidth,h=t.shell.offsetHeight;
      const vertices=[[x+15,y+1],[x+w-15,y+1],[x+w-8,y+5],[x+w-1,y+h/2],[x+w-8,y+h-5],[x+w-15,y+h-1],[x+15,y+h-1],[x+8,y+h-5],[x+1,y+h/2],[x+8,y+5]];
      let distance=0;t.borderSegments=vertices.map((a,i)=>{const b=vertices[(i+1)%vertices.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);const segment={a,b,start:distance,len};distance+=len;return segment});t.borderLength=distance;
      for(let j=0;j<2;j++)t.particles.push({border:true,phase:j/2,glowPhase:j/2,period:3.8,size:3.45,tail:.53});
    }
    t.risers=Array.from({length:20},()=>({phase:r(),x:r(),speed:.23+r()*.18,size:.52+r()*1.04,drift:(r()-.5)*17,wave:r()*tau}));
  }
  let raf=0;
  // A soft optical glint, not a four-point star. The long tail and the head
  // share exactly the same envelope, so neither stays lit after the other fades.
  function light(ctx,x,y,radius,alpha,color,angle=null){
    if(alpha<.012)return;
    const c=color.join(',');
    ctx.save();ctx.translate(x,y);ctx.globalAlpha=alpha;
    const r=radius*(angle===null?4.7:6.6);
    const g=ctx.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,'rgba(255,255,244,1)');g.addColorStop(.12,`rgba(${c},.96)`);g.addColorStop(.32,`rgba(${c},.32)`);g.addColorStop(1,`rgba(${c},0)`);
    ctx.fillStyle=g;ctx.fillRect(-r,-r,r*2,r*2);
    if(angle!==null){
      ctx.rotate(angle);
      // Small elongated reflection, with completely feathered edges.
      ctx.save();ctx.scale(1,.27);const a=radius*5.2;
      const beam=ctx.createRadialGradient(0,0,0,0,0,a);
      beam.addColorStop(0,'rgba(255,255,245,.94)');beam.addColorStop(.19,'rgba(255,248,213,.79)');beam.addColorStop(.48,`rgba(${c},.24)`);beam.addColorStop(1,`rgba(${c},0)`);
      ctx.fillStyle=beam;ctx.fillRect(-a,-a,a*2,a*2);ctx.restore();
    }
    ctx.fillStyle='#fffbea';ctx.globalAlpha=alpha*.94;ctx.beginPath();ctx.ellipse(0,0,radius*.60,radius*.43,0,0,tau);ctx.fill();ctx.restore();
  }
  function intensity(p,time){const q=((time/p.period+p.glowPhase)%1+1)%1;return q>.88?0:Math.pow(Math.sin(Math.PI*q/.88),1.65)}
  function point(t,p,time){if(p.border){const d=(((time/4.5+p.phase)%1+1)%1)*t.borderLength;const s=t.borderSegments.find(s=>d<s.start+s.len)||t.borderSegments[0];const u=(d-s.start)/s.len;return{x:s.a[0]+(s.b[0]-s.a[0])*u,y:s.a[1]+(s.b[1]-s.a[1])*u,front:true};}const [rx,ry,tilt,velocity]=t.paths[p.orbit];const a=p.phase+time*velocity*p.speed;const u=Math.cos(a)*t.hw*rx,v=Math.sin(a)*t.hh*ry;return {x:t.back.w/2+u*Math.cos(tilt)-v*Math.sin(tilt),y:t.back.h/2+u*Math.sin(tilt)+v*Math.cos(tilt),front:Math.sin(a+(p.orbit===1?1.35:.25))>0}}
  function draw(now){raf=0;let alive=false;const sec=now/1000;
    for(const t of targets){const b=t.back,f=t.front; b.ctx.clearRect(0,0,b.w,b.h); f.ctx.clearRect(0,0,f.w,f.h);if(!t.active)continue;alive=true;const c=t.color.join(',');
      for(const p of t.particles){
        const fade=intensity(p,sec);
        if(fade<.012)continue;
        let prev=point(t,p,sec-p.tail);const steps=30;
        for(let j=1;j<=steps;j++){
          const v=j/steps,tm=sec-p.tail*(1-v),pt=point(t,p,tm),alpha=fade*Math.pow(v,2.5)*.8;
          if(prev.front===pt.front&&alpha>.008){const ctx=pt.front?f.ctx:b.ctx;ctx.lineCap='round';ctx.strokeStyle=`rgba(${c},${alpha*.23})`;ctx.lineWidth=3.8*v*(p.border?2:1);ctx.beginPath();ctx.moveTo(prev.x,prev.y);ctx.lineTo(pt.x,pt.y);ctx.stroke();ctx.strokeStyle=`rgba(255,242,192,${alpha})`;ctx.lineWidth=(.2+1.05*v)*(p.border?2:1);ctx.stroke()}
          prev=pt;
        }
        const pt=point(t,p,sec),before=point(t,p,sec-.012),angle=Math.atan2(pt.y-before.y,pt.x-before.x);
        light(pt.front?f.ctx:b.ctx,pt.x,pt.y,p.size*(.6+.75*fade),fade,t.color,angle);
      }
      for(const p of t.risers){const q=(p.phase+sec*p.speed)%1,fade=Math.sin(q*Math.PI)**1.5,x=24+p.x*(b.w-48)+p.drift*q+Math.sin(q*5+p.wave)*3,y=b.h-12-q*(b.h-23);light(f.ctx,x,y,p.size*(.65+.4*fade),Math.min(1,fade*.98),t.color)}
    }
    if(alive&&!document.hidden&&!reduced.matches)raf=requestAnimationFrame(draw);
  }
  function sync(){const send=targets[2].button;if(send.querySelector('br'))send.querySelector('br').replaceWith(document.createTextNode(' '));let active=false;const visible=!game.inert&&!document.hidden;const ready=!send.disabled&&send.textContent.includes('Отправить');game.classList.toggle('packet-ready',ready);for(const t of targets){t.active=visible&&!t.button.disabled&&(t.name==='submit'?t.button.textContent.includes('Отправить'):t.button.getAttribute('aria-pressed')==='true');t.shell.classList.toggle('fx-active',t.active);active ||= t.active;if(!t.active)for(const l of [t.back,t.front])l.ctx.clearRect(0,0,l.w,l.h)}if(active&&!raf&&!reduced.matches)raf=requestAnimationFrame(draw);else if(!active&&raf){cancelAnimationFrame(raf);raf=0}}
  const watcher=new MutationObserver(sync);for(const t of targets)watcher.observe(t.button,{attributes:true,attributeFilter:['disabled','aria-pressed'],childList:true});watcher.observe(game,{attributes:true,attributeFilter:['inert']});document.addEventListener('visibilitychange',sync);if(reduced.addEventListener)reduced.addEventListener('change',sync);sync();
  // Quiet, original UI audio; unlocked only by a real click/tap. No sound for disabled controls.
  const AC=window.AudioContext||window.webkitAudioContext;let audio;
  function sound(isDecision){if(!AC)return;try{audio ||= new AC();if(audio.state==='suspended')audio.resume().catch(()=>{});const t=audio.currentTime;const notes=isDecision?[[570,0,.115,.038],[925,.034,.14,.026],[1360,.063,.12,.012]]:[[510,0,.065,.028],[825,.018,.075,.014]];for(const [freq,offset,duration,gain] of notes){const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.0001,t+offset);g.gain.exponentialRampToValueAtTime(gain,t+offset+.007);g.gain.exponentialRampToValueAtTime(.0001,t+offset+duration);o.connect(g);g.connect(audio.destination);o.start(t+offset);o.stop(t+offset+duration+.01);o.onended=()=>{o.disconnect();g.disconnect()}}}catch(e){}}
  const title=document.getElementById('modalTitle');new MutationObserver(()=>{if(title.textContent==='Правила')title.textContent='Условия задания'}).observe(title,{childList:true});
  document.addEventListener('click',ev=>{const el=ev.target.closest('button,a.button');if(!el||el.disabled)return;sound(el.classList.contains('decision')||el.id==='submitBatch');el.classList.add('ui-clicked');setTimeout(()=>el.classList.remove('ui-clicked'),130)},true);
})();
