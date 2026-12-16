/* Dialogue effects. Sprite coordinates are percentages of the unmirrored
   portrait bitmap, including its transparent margins. */
window.algarMagic=(()=>{
 'use strict';
 const alan='assets/characters/alan/cast-20.webp';
 const library=[
  {id:'admission',name:'Письмена Алана',url:'assets/magic/alan-script.webp',cols:5,rows:5,count:25,ms:67,ratio:336/400},
  {id:'pulse',name:'Пульс кристалла',ratio:1},
  {id:'text',name:'Проекция текста',ratio:0.84}
 ];
 const ranges={magicX:[-300,400],magicY:[-200,300],magicSize:[10,400],magicAngle:[-180,180],
  magicFont:[30,180],magicSpacing:[80,250],magicIntensity:[0,200],magicAlpha:[0,100],magicSpeed:[10,400],magicSeconds:[0,120],magicLines:[1,200],
  magicGlowX:[-300,400],magicGlowY:[-200,300],magicGlowSize:[10,400]};
 const bound=(key,n)=>Math.max(ranges[key][0],Math.min(ranges[key][1],n));
 const effect=r=>library.find(e=>e.id===r.magicId)||library[0];
 const validKey=k=>typeof k==='string'&&/^[a-z0-9-]{1,64}$/i.test(k);
 function settings(r){
  const out={magicId:effect(r).id,magicGlow:r.magicGlow!==false,magicSound:r.magicSound!==false};
  if(out.magicId==='text'){out.projectionText=typeof r.projectionText==='string'?r.projectionText.slice(0,1000):'Список допуска';out.projectionRunes=r.projectionRunes!==false;out.projectionVertical=r.projectionVertical===true;}
  if(validKey(r.until))out.until=r.until;
  for(const key of Object.keys(ranges))if(Number.isFinite(r[key]))out[key]=bound(key,r[key]);
  out.magicLines=Math.round(out.magicLines??(r.pose===alan?2:1));
  return out;
 }
 function items(r){
  if(!Array.isArray(r.effects))return [settings(r)];
  return r.effects.filter(x=>x&&library.some(f=>f.id===x.magicId)).slice(0,library.length).map(settings);
 }
 function fields(r){
  const legacy=!r.rowType&&!r.thought&&!r.magicOff&&r.speaker==='alan'&&r.pose===alan;
  if(!legacy&&r.rowType!=='magic')return {...(r.magicOff?{magicOff:true}:{}),...(validKey(r.effectKey)?{effectKey:r.effectKey}:{})};
  if(!r.magicOnly)return {rowType:'magic',...settings(r)};
  return {rowType:'magic',magicOnly:true,magicAnchor:r.magicAnchor==='previous'?'previous':'',speaker:'',text:'',effects:items(r)};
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
 function bind(item,owner){
  return {...settings(item),pose:owner?.pose||'',speaker:owner?.speaker||'',stage:!owner};
 }
 function compile(input){
  const rows=split(input),out=[];
  for(const [i,r] of rows.entries()){
   if(!r.magicOnly){out.push({...r});continue;}
   const owner=linked(rows,i),prev=out.at(-1),next=rows[i+1];
   const effects=items(r).map(item=>bind(item,owner));
   if(!effects.length)continue;
   const chain=!!(next?.rowType==='call'&&next.callAnchor);
   for(const fx of effects){
    const target=fx.until&&rows.findIndex(line=>line.effectKey===fx.until);
    if(!(target>=i-(owner?1:0)))delete fx.until;
    if(chain)fx.magicLines=Math.max(2,fx.magicLines);
   }
   const group={magicEffects:effects,magicAudio:effects.some(e=>e.magicSound),magicChain:chain};
   if(owner&&prev)Object.assign(prev,group);
   else if(!r.magicAnchor)out.push({...group,text:'',speaker:'',stageEffect:true,nativeSlot:r.nativeSlot});
  }
  return out;
 }
 function defaults(r){
  const original=r.pose===alan;
  return {magicX:original?59800/767:65,magicY:original?20000/2160:24,magicGlowX:original?67400/767:52,
   magicGlowY:original?46400/2160:43,magicGlowSize:100,magicSize:100,magicAngle:0,
   magicFont:100,magicSpacing:140,magicIntensity:100,magicAlpha:100,magicSeconds:0,magicSpeed:100,...settings(r)};
 }
 const el=tag=>document.createElement(tag);
 function animate(node,fx,loop,motion,speed=100,row={}){
  const st=node.style;
  if(fx.id==='text'){
   const v=defaults({...row,magicId:'text'}),glyphs='ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
   Object.assign(st,{containerType:'inline-size',width:'100%',overflow:'visible',color:'#b8fff0',textAlign:'center'});
   const body=el('div');Object.assign(body.style,{fontFamily:'serif',fontSize:(v.magicFont*.12)+'cqw',lineHeight:String(v.magicSpacing/100),whiteSpace:'pre-wrap',overflowWrap:'anywhere',writingMode:v.projectionVertical?'vertical-rl':'horizontal-tb',margin:'auto',textShadow:'0 0 .12em #fff,0 0 '+(v.magicIntensity*.008)+'em #22ffbd,0 0 '+(v.magicIntensity*.016)+'em #00bfff'});
   Array.from(v.projectionText).forEach((ch,i)=>{const span=el('span');span.textContent=v.projectionRunes&&/\p{L}/u.test(ch)?glyphs[ch.toLowerCase().codePointAt(0)%glyphs.length]:ch;body.append(span);if(motion&&span.animate)span.animate([{opacity:0},{opacity:1}],{duration:35000/speed,delay:Math.min(i*3500/speed,2500),fill:'both'});});node.append(body);
   if(motion&&body.animate)body.animate([{opacity:.78},{opacity:1},{opacity:.78}],{duration:180000/speed,iterations:Infinity});return;
  }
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
 function picker(box,r,edit,layout,dialogue,record,index,names){
  const list=el('div');
  list.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:6px 0';
  const current=()=>items(record.lines[index]);
  const update=(data,rebuild=true)=>edit('effects',data,rebuild);
  function button(label,action){
   const b=el('button');b.type='button';b.textContent=label;b.onclick=action;
   b.style.cssText='padding:8px;min-height:34px;border-radius:6px;color:#ffe6b5;background:#302922;border:1px solid #927956;white-space:normal;cursor:pointer';
   return b;
  }
  function windowFor(title,wide=false){
   const overlay=el('div'),panel=el('div'),header=el('div'),caption=el('strong');
   overlay.style.cssText='position:absolute;inset:0;z-index:150;display:grid;place-items:center;padding:10px;background:#090c11e8;box-sizing:border-box;border-radius:8px';
   panel.style.cssText='display:flex;flex-direction:column;gap:12px;overflow:auto;box-sizing:border-box;padding:16px;max-height:100%;border-radius:10px;border:1px solid #987647;background:#1b1c21;color:#f7dfb7;font:14px system-ui;width:'+(wide?'100%;height:100%':'min(365px,100%)');
   overlay.setAttribute('role','dialog');overlay.setAttribute('aria-label',title);overlay.setAttribute('aria-modal','true');
   header.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:16px';
   caption.textContent=title;
   const close=()=>overlay.remove();
   const x=button('×',close);x.setAttribute('aria-label','Закрыть окно');x.style.width='36px';x.style.fontSize='19px';
   header.append(caption,x);panel.append(header);overlay.append(panel);dialogue.append(overlay);
   overlay.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();close();}};
   overlay.onclick=e=>{if(e.target===overlay)close();};
   x.focus({preventScroll:true});
   return {panel,close};
  }
  function tile(fx,large,select){
   const b=button('',select),thumb=el('div'),title=el('span');
   b.style.cssText+=';display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;width:100%;height:100%;background:#101820;font-size:'+(large?16:11)+'px';
   thumb.style.width=large?'min(22vw,32vh,210px)':'48px';
   title.textContent=fx.name;b.append(thumb,title);
   animate(thumb,fx,true,!matchMedia('(prefers-reduced-motion: reduce)').matches);
   return b;
  }
  function catalog(){
   const {panel,close}=windowFor('Добавить эффект',true),grid=el('div');
   grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:15px;overflow:auto;flex:1;grid-auto-rows:minmax(180px,1fr)';
   for(const fx of library){
    const added=current().some(item=>item.magicId===fx.id);
    const b=tile(fx,true,()=>{
     close();update([...current(),settings({magicId:fx.id})]);
    });
    if(added){b.disabled=true;b.append('✓ Уже добавлен');b.style.borderColor='#53c4a2';}
    grid.append(b);
   }
   panel.append(grid);
  }
  function modify(j,patch,rebuild=true){
   const all=current();all[j]={...all[j],...patch};update(all,rebuild);
  }
  function endpoint(j){
   const {panel,close}=windowFor('Завершение эффекта',true);
   const hint=el('p');hint.textContent='выберите на шкале диалога реплику после которой завершится данный эффект';
   hint.style.cssText='color:#b2f3dd;text-align:center;font-size:16px;margin:4px';
   const strip=el('div');strip.style.cssText='display:flex;gap:10px;flex:1;min-height:125px;overflow-x:auto;align-items:stretch;padding:6px;touch-action:pan-x;scroll-snap-type:x proximity';
   const selected=current()[j].until;
   let focus;
   record.lines.forEach((line,k)=>{
    const eligible=k>=index-(r.magicAnchor?1:0)&&!line.magicOnly&&(line.rowType==='choices'?line.choices?.some(o=>o.text?.trim()):line.text?.trim());
    const chosen=selected&&line.effectKey===selected;
    const b=button('',()=>{
     const key=line.effectKey||(line.effectKey=crypto.randomUUID());
     close();modify(j,{until:key});
    });
    b.disabled=!eligible;
    b.style.cssText+=';display:flex;flex-direction:column;align-items:stretch;text-align:left;gap:10px;flex:0 0 min(210px,65%);overflow:hidden;scroll-snap-align:center;padding:12px;opacity:'+(eligible?1:.45);
    const h=el('strong'),body=el('span');
    h.textContent=(k+1)+' · '+(line.magicOnly?'Эффект':line.rowType==='choices'?'Варианты':names.find(c=>c.id===line.speaker)?.name||line.speaker);
    body.textContent=line.magicOnly?items(line).map(v=>effect(v).name).join(', '):line.text||line.choices?.map(o=>o.text).join(' / ')||'Пустая реплика';
    body.style.cssText='overflow:auto;color:#f1e8d8;line-height:1.5;overflow-wrap:anywhere';
    b.append(h,body);
    if(chosen){b.style.background='#165041';h.append(' ✓');}
    if(eligible&&(!focus||chosen))focus=b;
    strip.append(b);
   });
   const cancel=button('Отмена',()=>{close();options(j);});
   panel.append(hint,strip,cancel);
   requestAnimationFrame(()=>{if(focus?.isConnected)strip.scrollLeft=focus.offsetLeft-strip.offsetLeft-(strip.clientWidth-focus.offsetWidth)/2;});
  }
  function options(j){
   const item=current()[j],{panel,close}=windowFor(effect(item).name);
   if(item.magicId==='text'){
    const area=el('textarea');area.value=item.projectionText;area.maxLength=1000;area.rows=5;area.placeholder='Текст проекции';area.oninput=()=>modify(j,{projectionText:area.value},false);panel.append(area);
    for(const [key,label] of [['projectionRunes','Магическая письменность'],['projectionVertical','Вертикальный текст']]){const l=el('label'),c=el('input');c.type='checkbox';c.checked=!!item[key];c.onchange=()=>modify(j,{[key]:c.checked},false);l.append(c,label);panel.append(l);}
    for(const [key,label] of [['magicFont','Размер символов'],['magicSpacing','Межстрочный интервал'],['magicIntensity','Свечение']]){const l=el('label'),c=el('input');c.type='range';[c.min,c.max]=ranges[key];c.value=defaults(item)[key];c.oninput=()=>modify(j,{[key]:Number(c.value)},false);l.append(label,c);panel.append(l);}
   }
   const end=item.until?record.lines.findIndex((line,k)=>k>=index-(r.magicAnchor?1:0)&&line.effectKey===item.until):-1;
   panel.append(button('Расположить эффект',()=>{close();layout.click(j);}));
   const choose=button(end<0?'Выбрать последнюю реплику':'Завершить после реплики №'+(end+1)+' · Изменить',()=>{close();endpoint(j);});
   panel.append(choose);
   if(item.until)panel.append(button('Отменить привязку завершения',()=>{close();modify(j,{until:undefined});}));
   for(const [key,title] of [['magicLines','Реплик с эффектом'],['magicSeconds','Лимит, сек. (0 — без лимита)'],['magicSpeed','Скорость, %'],['magicSound','Голос кристалла']]){
    if(end>=0&&(key==='magicLines'||key==='magicSeconds'))continue;
    const label=el('label'),input=el('input');label.textContent=title+' ';
    label.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:8px';
    if(key==='magicSound'){input.type='checkbox';input.checked=item.magicSound;input.onchange=()=>modify(j,{[key]:input.checked},false);}
    else{
     input.type='number';[input.min,input.max]=ranges[key];input.step=key==='magicSeconds'?0.1:1;
     input.style.width='74px';input.value=defaults(item)[key];
     input.onchange=()=>{input.value=bound(key,key==='magicSeconds'?Number(input.value):Math.round(input.value));modify(j,{[key]:Number(input.value)},false);};
    }
    label.append(input);panel.append(label);
   }
  }
  current().forEach((item,j)=>{
   const fx=effect(item),cell=el('div'),b=tile(fx,false,()=>options(j));
   cell.style.cssText='position:relative;min-width:0';
   const end=item.until?record.lines.findIndex((line,k)=>k>=index-(r.magicAnchor?1:0)&&line.effectKey===item.until):-1;
   if(end>=0)b.append('До №'+(end+1)+' вкл.');
   const remove=button('×',()=>{
    if(confirm('удалить эффект?'))update(current().filter((_,k)=>k!==j));
   });
   remove.setAttribute('aria-label','Удалить эффект · '+fx.name);
   remove.style.cssText+=';position:absolute;right:0;top:0;width:28px;min-height:28px;height:28px;font-size:18px;padding:0;color:#ffd4c7;background:#4a2524';
   cell.append(b,remove);list.append(cell);
  });
  box.append(list,button('Добавить эффект',catalog));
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
  for(const state of [...(s.effects?.values()||[])])remove(s,state,instant);
 }
 function remove(s,state,instant=false){
  s.effects.delete(state.row);syncLight(s);clearTimeout(state.timer);
  state.actor.image.removeEventListener('load',state.refresh);
  const layer=state.layer;
  if(instant||!state.motion||!layer.animate)layer.remove();
  else layer.animate([{opacity:1},{opacity:0}],{duration:320,fill:'forwards'}).finished.then(()=>layer.remove(),()=>layer.remove());
 }
 // A chosen endpoint may outlive the portrait. Keep the last projected
 // position in scene units instead of removing it with the portrait.
 function release(s,actor,stage){
  if(s.finishing||s.layout||!s.effects)return;
  for(const state of s.effects.values()){
   if(state.actor!==actor||!state.row.until||state.frozen)continue;
   const a=actor.art.getBoundingClientRect(),b=stage.getBoundingClientRect();
   if(!b.width||!b.height)continue;
   actor.image.removeEventListener('load',state.refresh);
   Object.assign(state.layer.style,{left:(a.left-b.left)*100/b.width+'%',top:(a.top-b.top)*100/b.height+'%',
    width:a.width*100/b.width+'%',height:a.height*100/b.height+'%',scale:actor.frame.flip?'-1 1':'1 1'});
   stage.append(state.layer);state.frozen=true;
  }
 }
 function syncLight(s){
  if(!s.effects)return;
  for(const state of s.effects.values()){
   const override=!!s.callLightOverride?.includes(state.row);
   if(state.row.magicId==='pulse'){state.glow.hidden=override;continue;}
   state.glow.hidden=override||state.row.magicGlow===false||[...s.effects.values()].some(other=>other.row.magicId==='pulse'&&other.actor.node===state.actor.node);
  }
 }
 function render(s,line,root,motion,stage){
  if(s.layout?.common)return;
  s.effects??=new Map();s.playedEffects??=new WeakSet();
  for(const state of s.effects.values()){
   const {row,actor}=state;
   // The choice system inserts rows during playback. Resolve the end again
   // against the actual timeline, including any inserted answers.
   const end=row.until?s.rows.findIndex(r=>r.effectKey===row.until)+1:state.end;
   if(s.index>=end||(!state.frozen&&(actor.exiting||actor.node.hidden||!actor.node.isConnected)))remove(s,state,!!s.layout);
   else if(!state.frozen)place(state);
  }
  for(const row of line?.magicEffects||(line?.magicFx?[line.magicFx]:[])){
   if(!s.playedEffects.has(row))start(s,row,root,motion,stage);
  }
  // When both tiles are active the pulse owns the shared crystal light.
  syncLight(s);
 }
 function start(s,row,root,motion,stage){
  const actor=row.stage?{art:stage,node:stage,image:stage,frame:{flip:false,left:55,w:20}}:s.actors.get(row.speaker);
  if(!actor)return;
  s.playedEffects.add(row);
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
  const state={layer,mark,glow,row,actor,motion,root:s.layout?.magic?root:null,start:s.index,end:s.index+v.magicLines};
  s.effects.set(row,state);
  state.refresh=()=>{place(state);syncLight(s);};actor.image.addEventListener('load',state.refresh);
  place(state);
  if(v.magicId!=='pulse')animate(sprite,effect(row),!!s.layout,motion,v.magicSpeed,row);
  else{
   light.style.animationDuration=(260/v.magicSpeed)+'s';
   if(!s.layout?.magic)glow.style.opacity=v.magicAlpha/100;
  }
  if(motion&&layer.animate)layer.animate([{opacity:0},{opacity:1}],{duration:220});
  if(!s.layout&&!row.until&&v.magicSeconds)state.timer=setTimeout(()=>remove(s,state),1000*v.magicSeconds);
 }
 function controls(s,bar,drag,btn){
  const state=s.effects?.values().next().value;if(!state)return;
  const {mark,glow,row,actor}=state;
  for(const [node,key] of [[mark,'magic'],[glow,'magicGlow']]){
   const x=key+'X',y=key+'Y';
   drag(node,(d,e)=>{
    const rect=actor.art.getBoundingClientRect();
    row[x]=bound(x,d.px+(actor.frame.flip?-1:1)*(e.clientX-d.x)*100/(rect.width*state.width));
    row[y]=bound(y,d.py+(e.clientY-d.y)*100/(rect.height*state.height));place(state);
   },()=>({px:defaults(row)[x],py:defaults(row)[y]}));
  }
  const panel=el('details'),title=el('summary');title.textContent=row.magicId==='pulse'?'Импульс · перетащи точку':'Эффект · перетащи узор и точку';panel.append(title);bar.append(panel);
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
  btn('Сбросить эффект',()=>{
   for(const k of ['magicX','magicY','magicGlowX','magicGlowY',...Object.keys(inputs)])delete row[k];
   check.checked=row.magicGlow=true;
   for(const [k,input] of Object.entries(inputs)){input.value=defaults(row)[k];input.oninput();}
   place(state);
  });
 }
 return {syncLight,release,items,settings,card,split,host,linked,bind,compile,fields,picker,controls,render,stop,portrait:src=>src===alan?'assets/characters/alan/cast-20-clear.webp':''};
})();
