/* Dialogue effects. Sprite coordinates are percentages of the unmirrored
   portrait bitmap, including its transparent margins. */
window.algarMagic=(()=>{
 'use strict';
 const alan='assets/characters/alan/cast-20.webp';
 const library=[
  {id:'admission',name:'Письмена Алана',url:'assets/magic/alan-script.webp',cols:5,rows:5,count:25,ms:67,ratio:336/400},
  {id:'pulse',name:'Пульс кристалла',ratio:1}
 ];
 const ranges={magicX:[-300,400],magicY:[-200,300],magicSize:[10,400],magicAngle:[-180,180],
  magicAlpha:[0,100],magicSpeed:[10,400],magicSeconds:[0,120],magicLines:[1,200],
  magicGlowX:[-300,400],magicGlowY:[-200,300],magicGlowSize:[10,400]};
 const bound=(key,n)=>Math.max(ranges[key][0],Math.min(ranges[key][1],n));
 const effect=r=>library.find(e=>e.id===r.magicId)||library[0];
 function fields(r){
  const legacy=!r.rowType&&!r.thought&&!r.magicOff&&r.speaker==='alan'&&r.pose===alan;
  if(!legacy&&r.rowType!=='magic')return r.magicOff?{magicOff:true}:{};
  const out={rowType:'magic',magicId:effect(r).id,magicGlow:r.magicGlow!==false,magicSound:r.magicSound!==false};
  if(r.magicOnly)Object.assign(out,{magicOnly:true,magicAnchor:r.magicAnchor==='previous'?'previous':'',speaker:'',text:''});
  for(const key of Object.keys(ranges))if(Number.isFinite(r[key]))out[key]=bound(key,r[key]);
  out.magicLines=Math.round(out.magicLines??(r.pose===alan?2:1));
  return out;
 }
 // Editors store separate cards. Only the player resolves links, after ordering.
 function card(r,pin){
  return {...fields({...r,rowType:'magic',magicOnly:true,magicAnchor:pin?'previous':''}),
    ...(r.nativeSlot!=null?{nativeSlot:r.nativeSlot}:{})};
 }
 function split(rows){
  return rows.flatMap(r=>{
   if(r.magicOnly||fields(r).rowType!=='magic')return [r];
   const speech={...r,magicOff:true};delete speech.rowType;
   for(const k of Object.keys(fields(r)))delete speech[k];
   return [speech,card(r,true)];
  });
 }
 function host(rows,i){
  const r=rows[i-1];
  return r?.speaker&&r.rowType!=='choices'&&!r.magicOnly?r:null;
 }
 function linked(rows,i){
  return rows[i]?.magicOnly&&rows[i].magicAnchor==='previous'?host(rows,i):null;
 }
 function bind(r,owner){
  return {...fields(r),pose:owner?.pose||'',speaker:owner?.speaker||'',stage:!owner};
 }
 function compile(input){
  const rows=split(input),out=[];
  for(const [i,r] of rows.entries()){
   if(!r.magicOnly){out.push({...r});continue;}
   const owner=linked(rows,i),prev=out.at(-1),next=rows[i+1];
   const fx=bind(r,owner);
   const chain=next?.rowType==='call'&&next.callAnchor;
   if(chain)fx.magicLines=Math.max(2,fx.magicLines);
   if(owner&&prev){
    prev.magicFx=fx;
    if(chain)prev.magicChain=true;
   }else if(!r.magicAnchor){
    // A free effect has its own clock and never asks for a click.
    out.push({text:'',speaker:'',stageEffect:true,magicChain:!!chain,magicFx:fx,nativeSlot:r.nativeSlot});
   }
  }
  return out;
 }
 function defaults(r){
  const original=r.pose===alan;
  return {magicX:original?59800/767:65,magicY:original?20000/2160:24,magicGlowX:original?67400/767:52,
   magicGlowY:original?46400/2160:43,magicGlowSize:100,magicSize:100,magicAngle:0,
   magicAlpha:100,magicSeconds:0,magicSpeed:100,...fields(r)};
 }
 const el=tag=>document.createElement(tag);
 function animate(node,fx,loop,motion,speed=100){
  const st=node.style;
  st.aspectRatio=String(fx.ratio);
  if(fx.url){
   st.background='url("'+fx.url+'") 100% 100% / '+fx.cols*100+'% '+fx.rows*100+'% no-repeat';
  }else st.background='radial-gradient(circle,#fff 0%,#bafff7 6%,#4beec9a6 18%,#24cbee55 34%,transparent 68%)';
  if(!motion||!node.animate)return;
  if(!fx.url)return node.animate([{opacity:.4,scale:'.52'},{opacity:1,scale:'1'},{opacity:.4,scale:'.52'}],{iterations:Infinity,duration:190000/speed,easing:'ease-in-out'});
  const length=(fx.count-1)*fx.ms+(loop?1000:0);
  const frames=Array.from({length:fx.count},(_,i)=>({
   offset:i*fx.ms/length,easing:'steps(1,end)',
   backgroundPosition:(i%fx.cols)*100/Math.max(1,fx.cols-1)+'% '+Math.floor(i/fx.cols)*100/Math.max(1,fx.rows-1)+'%'
  }));
  if(loop)frames.push({...frames.at(-1),offset:1});
  return node.animate(frames,{duration:length*100/speed,iterations:loop?Infinity:1,fill:'forwards'});
 }
 function picker(box,r,edit,layout){
  if(r.rowType!=='magic')return;
  const list=el('div');list.style.cssText='display:flex;gap:4px;margin:6px 0';
  for(const fx of library){
   const b=el('button'),thumb=el('div');b.type='button';b.style.cssText='flex:1;background:#101721;color:#fff;padding:4px;font-size:11px';
   b.setAttribute('aria-pressed',String(effect(r)===fx));
   if(effect(r)===fx)b.style.border='1px solid #6fffdc';
   thumb.style.cssText='width:44px;margin:auto';b.append(thumb,fx.name);
   b.onclick=()=>edit('magicId',fx.id);list.append(b);
   animate(thumb,fx,true,!matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  const open=el('button');open.type='button';open.textContent='Расположить магию';open.onclick=()=>layout.click();
  const details=el('details'),head=el('summary');head.textContent='Время и звук';details.append(head);
  for(const [key,title] of [['magicLines','Реплик с эффектом'],['magicSeconds','Лимит, сек. (0 — без лимита)'],['magicSpeed','Скорость, %'],['magicSound','Голос кристалла']]){
   const label=el('label'),input=el('input');label.textContent=title+' ';
   if(key==='magicSound'){input.type='checkbox';input.checked=r.magicSound!==false;input.onchange=()=>edit(key,input.checked,false);}
   else{
    input.type='number';[input.min,input.max]=ranges[key];input.step=key==='magicSeconds'?0.1:1;
    input.style.width='58px';input.value=defaults(r)[key];
    input.onchange=()=>{input.value=bound(key,key==='magicSeconds'?Number(input.value):Math.round(input.value));edit(key,Number(input.value),false);};
   }
   label.append(input);details.append(label);
  }
  box.append(list,open,details);
 }
 function place(state){
  const {actor,layer,mark,glow,row,root}=state,v=defaults(row);
  const w=actor.art.clientWidth,h=actor.art.clientHeight;
  if(!w||!h)return;
  const ratio=row.stage?w/h:actor.image.naturalWidth/actor.image.naturalHeight||767/2160;
  const iw=Math.min(w,h*ratio),ih=iw/ratio;
  if(root){
   // Put handles above the dialogue in placement mode only.
   const a=actor.art.getBoundingClientRect(),b=root.getBoundingClientRect();
   const sx=root.clientWidth/Math.max(1,b.width),sy=root.clientHeight/Math.max(1,b.height);
   Object.assign(layer.style,{left:(a.left-b.left)*sx+'px',top:(a.top-b.top)*sy+'px',width:a.width*sx+'px',height:a.height*sy+'px',scale:actor.frame.flip?'-1 1':'1 1'});
  }
  state.width=iw/w;state.height=ih/h;
  function point(node,x,y,size){
   node.style.left=(50+(x-50)*iw/w)+'%';node.style.top=(100+(y-100)*ih/h)+'%';
   node.style.width=size*ih/w+'%';
  }
  point(mark,v.magicX,v.magicY,v.magicSize*336/2160);
  mark.style.transform='translate(-50%,-50%) rotate('+v.magicAngle+'deg)';
  mark.firstChild.style.opacity=v.magicAlpha/100;
  point(glow,v.magicGlowX,v.magicGlowY,v.magicGlowSize*.05);
  const pulse=v.magicId==='pulse';
  mark.style.display=pulse?'none':'';
  glow.hidden=!pulse&&!v.magicGlow;
  if(pulse){if(root)glow.firstChild.style.filter='opacity('+v.magicAlpha+'%)';else glow.style.opacity=v.magicAlpha/100;}
  const diameter=v.magicGlowSize*.0005*ih*(root?parseFloat(layer.style.height)/h:1);
  glow.style.setProperty('--glow-diameter',diameter+'px');
 }
 function stop(s,instant=false){
  const state=s.magic;if(!state)return;
  s.magic=null;clearTimeout(state.timer);state.actor.image.removeEventListener('load',state.refresh);
  const layer=state.layer;
  if(instant||!state.motion||!layer.animate)layer.remove();
  else layer.animate([{opacity:1},{opacity:0}],{duration:320,fill:'forwards'}).finished.then(()=>layer.remove(),()=>layer.remove());
 }
 function render(s,line,root,motion,stage){
  const row=line?.magicFx;
  if(s.layout?.common)return;
  const isMagic=!!row,old=s.magic;
  if(old){
   if(s.index>=old.start&&s.index<old.end&&(!isMagic||old.row===row)&&!old.actor.exiting&&!old.actor.node.hidden){
    place(old);return;
   }
   stop(s,!!s.layout);
  }
  if(!isMagic||s.magicPlayed===row)return;
  const actor=row.stage?{art:stage,node:stage,image:stage,frame:{flip:false,left:55,w:20}}:s.actors.get(row.speaker);
  if(!actor)return;
  s.magicPlayed=row;
  const v=defaults(row),layer=el('div'),mark=el('div'),sprite=el('div'),glow=el('div');
  layer.className='ae-magic';layer.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:visible';
  layer.setAttribute('aria-hidden','true');
  mark.style.cssText='position:absolute;touch-action:none';
  glow.className='ae-crystal-glow';glow.style.cssText='aspect-ratio:1;--glow-diameter:100%';
  const light=el('i');if(!motion)light.style.animation='none';
  glow.append(light);mark.append(sprite);layer.append(mark,glow);
  if(s.layout?.magic){
   layer.dataset.aeLayout='magic';layer.style.zIndex=10004;
   mark.style.outline='1px dashed #88ffe3';mark.style.cursor='grab';
   glow.dataset.edit='true';glow.dataset.enabled='true';glow.style.minWidth='38px';
   if(actor.frame.flip)glow.style.scale='-1 1';
   root.append(layer);
  }else actor.art.append(layer);
  const state=s.magic={layer,mark,glow,row,actor,motion,root:s.layout?.magic?root:null,start:s.index,end:s.index+v.magicLines};
  state.refresh=()=>place(state);actor.image.addEventListener('load',state.refresh);
  place(state);
  if(v.magicId!=='pulse')animate(sprite,effect(row),!!s.layout,motion,v.magicSpeed);
  else{
   light.style.animationDuration=(260/v.magicSpeed)+'s';
   if(!s.layout?.magic)glow.style.opacity=v.magicAlpha/100;
  }
  if(motion&&layer.animate)layer.animate([{opacity:0},{opacity:1}],{duration:220});
  if(!s.layout&&v.magicSeconds)state.timer=setTimeout(()=>{if(s.magic===state)stop(s);},1000*v.magicSeconds);
 }
 function controls(s,bar,drag,btn){
  const state=s.magic;if(!state)return;
  const {mark,glow,row,actor}=state;
  for(const [node,key] of [[mark,'magic'],[glow,'magicGlow']]){
   const x=key+'X',y=key+'Y';
   drag(node,(d,e)=>{
    const rect=actor.art.getBoundingClientRect();
    row[x]=bound(x,d.px+(actor.frame.flip?-1:1)*(e.clientX-d.x)*100/(rect.width*state.width));
    row[y]=bound(y,d.py+(e.clientY-d.y)*100/(rect.height*state.height));place(state);
   },()=>({px:defaults(row)[x],py:defaults(row)[y]}));
  }
  const panel=el('details'),title=el('summary');title.textContent=row.magicId==='pulse'?'Импульс · перетащи точку':'Магия · перетащи узор и точку';panel.append(title);bar.append(panel);
  Object.assign(bar.style,{maxWidth:'44%',maxHeight:'72%',overflowY:'auto'});
  if(actor.frame.left+actor.frame.w/2<50){bar.style.left='auto';bar.style.right='2%';}
  panel.open=true;panel.style.width='100%';
  title.style.cursor='pointer';
  const inputs={};
  for(const [key,text] of [['magicSize','Размер'],['magicAngle','Угол'],['magicAlpha','Непрозрачность'],['magicGlowSize','Мерцание']]){
   if(row.magicId==='pulse'&&['magicSize','magicAngle'].includes(key))continue;
   const l=el('label'),input=inputs[key]=el('input'),out=el('output');
   input.type='range';[input.min,input.max]=ranges[key];input.value=defaults(row)[key];
   input.oninput=()=>{row[key]=Number(input.value);out.textContent=input.value+(key==='magicAngle'?'°':'%');place(state);};
   out.textContent=input.value+(key==='magicAngle'?'°':'%');l.style.display='flex';l.style.gap='6px';input.style.minWidth='0';input.style.flex='1';l.append(text,input,out);panel.append(l);
  }
  const l=el('label'),check=el('input');check.type='checkbox';check.checked=row.magicGlow!==false;
  check.onchange=()=>{row.magicGlow=check.checked;place(state);};l.append(check,' Активировать кристалл');if(row.magicId!=='pulse')panel.append(l);
  btn('Сбросить магию',()=>{
   for(const k of ['magicX','magicY','magicGlowX','magicGlowY',...Object.keys(inputs)])delete row[k];
   check.checked=row.magicGlow=true;
   for(const [k,input] of Object.entries(inputs)){input.value=defaults(row)[k];input.oninput();}
   place(state);
  });
 }
 return {card,split,host,linked,bind,compile,fields,picker,controls,render,stop,portrait:src=>src===alan?'assets/characters/alan/cast-20-clear.webp':''};
})();
