/* BETA 2.15 — source-art menu plates, separate live labels. */
(function menuArt(){
 'use strict';
 const stage=document.getElementById('stage');
 if(!stage)return;
 const ids=['new','resume','settings','exit'];
 // All positions are measured in the existing source artwork, not the viewport.
 const original={w:1672,h:941,rects:[[442,362,886,439],[467,456,863,525],[468,538,863,607],[470,620,863,687]]};
 const comic={w:2104,h:1184,rects:[[552,446,1124,540],[583,561,1101,648],[585,665,1098,752],[586,765,1097,853]],labels:[[704,467,981,522],[707,580,979,631],[716,683,970,738],[766,785,925,835]]};
 const cache=new Map(),sources=new Map(),frames=new Map();
 const imagePaths={ru:'assets/menu/background-ru.webp',intl:'assets/menu/background-international.webp',comic:'assets/alternate/menu/background-ru.jpg'};
 function load(key){
  if(!sources.has(key))sources.set(key,new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Menu source: '+key));im.src=imagePaths[key];}).catch(e=>{sources.delete(key);throw e;}));
  const pending=sources.get(key);pending.then(()=>{if(sources.get(key)===pending)sources.delete(key);},()=>{});return pending;
 }
 function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
 function rect(im,layout,r){return [Math.floor(r[0]*im.width/layout.w),Math.floor(r[1]*im.height/layout.h),Math.ceil(r[2]*im.width/layout.w),Math.ceil(r[3]*im.height/layout.h)];}
 function makeSource(im){const c=canvas(im.naturalWidth,im.naturalHeight);c.getContext('2d').drawImage(im,0,0);return c;}
 function encode(c,mime='image/png'){return new Promise((resolve,reject)=>{c.toBlob(blob=>{c.width=c.height=1;if(blob)resolve(URL.createObjectURL(blob));else reject(Error('Menu encode failed'));},mime,.94);});}
 // The central plate lettering is removed only within the measured label area.
 // Sample the intact enamel above and below each label; keep the metal trim untouched.
 function removeLabel(c,layout,r){
  const [x0,y0,x1,y1]=rect(c,layout,r),w=x1-x0,h=y1-y0,pad=Math.max(2,Math.round(c.height/layout.h*3));
  const ctx=c.getContext('2d'),d=ctx.getImageData(x0,y0-pad,w,h+2*pad),a=d.data,src=new Uint8ClampedArray(a);
  for(let y=pad;y<h+pad;y++)for(let x=0;x<w;x++){
   const t=(y-pad+.5)/h, f=Math.min(1,(x+1)/pad,(w-x)/pad,(y-pad+1)/pad,(h+pad-y)/pad);
   for(let k=0;k<3;k++){
    const i=4*(y*w+x)+k,u=4*((pad-1)*w+x)+k,v=4*((pad+h)*w+x)+k;
    a[i]=Math.round(src[i]*(1-f)+f*(src[u]*(1-t)+src[v]*t));
   }
  }
  ctx.putImageData(d,x0,y0-pad);
 }
 // Reconstruct the scene underneath each removed plate from the neighbouring
 // atmospheric pixels; the plate itself lives on its own independent transparent image.
 function erasePlate(c,layout,r){
  let [x0,y0,x1,y1]=rect(c,layout,r);
  const pad=Math.max(5,Math.round(c.width/layout.w*5)),sample=Math.max(3,Math.round(c.width/layout.w*3));
  x0-=pad;y0-=pad;x1+=pad;y1+=pad;
  const w=x1-x0,h=y1-y0,ctx=c.getContext('2d');
  const d=ctx.getImageData(x0-sample,y0,w+2*sample,h),a=d.data,stride=w+2*sample;
  for(let y=0;y<h;y++){
   const left=[0,0,0],right=[0,0,0];
   for(let s=0;s<sample;s++)for(let k=0;k<3;k++){left[k]+=a[4*(y*stride+s)+k]/sample;right[k]+=a[4*(y*stride+sample+w+s)+k]/sample;}
   for(let x=0;x<w;x++){
    const t=(x+.5)/w,f=Math.min(1,(x+1)/pad,(w-x)/pad,(y+1)/pad,(h-y)/pad);
    for(let k=0;k<3;k++){const i=4*(y*stride+x+sample)+k;a[i]=Math.round(a[i]*(1-f)+f*(left[k]*(1-t)+right[k]*t));}
   }
  }
  ctx.putImageData(d,x0-sample,y0);
 }
 function extract(c,layout,r){
  const [x0,y0,x1,y1]=rect(c,layout,r),w=x1-x0,h=y1-y0,out=canvas(w,h),ctx=out.getContext('2d');
  // Clip along the pointed, faceted silhouette, leaving the ornamental
  // side tips and the narrow metal bevel visible, with transparent corners.
  const shape=[[0,.5],[.035,.39],[.071,.24],[.117,.012],[.882,.012],[.929,.24],[.965,.39],[1,.5],[.965,.61],[.929,.76],[.882,.988],[.117,.988],[.071,.76],[.035,.61]];
  ctx.beginPath();shape.forEach(([x,y],i)=>i?ctx.lineTo(x*w,y*h):ctx.moveTo(x*w,y*h));ctx.closePath();ctx.clip();
  ctx.drawImage(c,x0,y0,w,h,0,0,w,h);
  return encode(out);
 }
 async function getFrames(type){
  if(!frames.has(type))frames.set(type,(async()=>{
   const layout=type==='comic'?comic:original,c=makeSource(await load(type==='comic'?'comic':'intl'));
   if(layout.labels)layout.labels.forEach(r=>removeLabel(c,layout,r));
   try{const urls=[];for(const r of layout.rects)urls.push(await extract(c,layout,r));return urls;}finally{c.width=c.height=0;}
  })().catch(e=>{frames.delete(type);throw e;}));
  return frames.get(type);
 }
 async function build(key,type,backgroundKey){
  const layout=backgroundKey==='comic'?comic:original;
  const buttons=await getFrames(type),im=await load(backgroundKey),c=makeSource(im);try{layout.rects.forEach(r=>erasePlate(c,layout,r));return {background:await encode(c,'image/webp'),buttons,layout};}finally{c.width=c.height=0;}
 }
 let current='';
 function localizeStory(lang){const button=document.getElementById('storyLaunch'),label=({ru:'Структура сюжета',en:'Story structure',es:'Estructura de la trama'})[lang]||'Структура сюжета';if(button&&button.textContent!==label)button.textContent=label;}
 function apply(pack,lang,custom,onReady){
  localizeStory(lang);
  // User-uploaded backgrounds are not edited or replaced.
  if(custom){current='';stage.removeAttribute('data-menu-frames');return 'custom';}
  const type=pack==='alternative'?'comic':'original',backgroundKey=type==='comic'&&lang==='ru'?'comic':lang==='ru'?'ru':'intl',key=type+':'+backgroundKey;
  if(current!==key){current=key;stage.removeAttribute('data-menu-frames');}
  let entry=cache.get(key);
  if(!entry){
   entry={state:'pending'};cache.set(key,entry);
   build(key,type,backgroundKey).then(result=>{entry.state='ready';entry.result=result;if(current===key)onReady();}).catch(error=>{console.warn('Algar separate menu frames:',error);entry.state='failed';if(current===key)onReady();});
  }
  if(entry.state!=='ready')return entry.state;
  if(stage.getAttribute('data-menu-frames')!==key){
   const {background,buttons,layout}=entry.result;
   stage.style.setProperty('--algar-menu-bg','url("'+background+'")');
   stage.style.setProperty('--algar-menu-extra','url("'+buttons[1]+'")');
   const [ex0,ey0,ex1,ey1]=layout.rects[1];
   stage.style.setProperty('--algar-menu-standard-width',((ex1-ex0)/layout.w*100)+'%');
   stage.style.setProperty('--algar-menu-standard-height',((ey1-ey0)/layout.h*100)+'%');
   ids.forEach((id,i)=>{
    const b=document.getElementById(id),[x0,y0,x1,y1]=layout.rects[i];
    b.style.setProperty('--menu-art','url("'+buttons[i]+'")');
    b.style.setProperty('--menu-left',(x0/layout.w*100)+'%');b.style.setProperty('--menu-top',(y0/layout.h*100)+'%');
    b.style.setProperty('--menu-width',((x1-x0)/layout.w*100)+'%');b.style.setProperty('--menu-height',((y1-y0)/layout.h*100)+'%');
   });
   stage.setAttribute('data-menu-frames',key);
  }
  return 'ready';
 }
 window.algarMenuArt={apply};
})();
