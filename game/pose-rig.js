/* Experimental two-bone weighted skin, using a single existing transparent sprite.
   The pelvis/feet remain fixed; torso and neck joints drive horizontal shear in strips.
   No extra image files, timers while hidden, or permanent canvas pool. */
(()=>{'use strict';
const rigs=new WeakMap(),reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
function boneOffset(y,t,w,h=w*1.875){
 const trunk=smooth((.67-y)/.26),neck=smooth((.28-y)/.16);
 const hipAngle=.012*Math.sin(t*1.25)+.004*Math.sin(t*2.7+.8);
 const neckAngle=.018*Math.sin(t*1.9+1.1);
 return (y-.67)*h*Math.sin(hipAngle)*trunk+(y-.28)*h*Math.sin(neckAngle)*neck;
}
function boneLift(y,t,h){return -h*.0035*Math.sin(t*1.4)*smooth((.67-y)/.37);}
function stop(img){const r=rigs.get(img);if(!r)return;cancelAnimationFrame(r.raf);img.removeEventListener('load',r.load);document.removeEventListener('visibilitychange',r.visibility);r.canvas.remove();r.canvas.width=0;r.canvas.height=0;img.style.opacity=r.opacity;rigs.delete(img);}
function set(img,enabled){
 if(!enabled||reduced.matches){stop(img);return;}
 if(rigs.has(img))return;
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
 const r={canvas,ctx,raf:0,last:0,opacity:img.style.opacity,load:null,visibility:null};rigs.set(img,r);
 const configure=()=>{if(!img.complete||!img.naturalWidth)return false;const ratio=Math.min(1,768/img.naturalWidth,1280/img.naturalHeight);canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));return true;};
 const frame=t=>{
  if(rigs.get(img)!==r)return;
  if(!img.isConnected||img.closest('[hidden]')){stop(img);return;}
  if(document.hidden){r.raf=0;return;}
  r.raf=requestAnimationFrame(frame);
  if(reduced.matches||!img.complete||!img.naturalWidth){canvas.style.visibility='hidden';img.style.opacity=r.opacity;return;}
  if(t-r.last<66)return;r.last=t;
  if(!canvas.isConnected){canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;transform-origin:center;pointer-events:none;';img.after(canvas);}
  const w=canvas.width,h=canvas.height;if(!w||!h||!configureOnce())return;
  canvas.style.transform=img.style.transform;canvas.style.visibility='visible';
  const cw=canvas.width,ch=canvas.height,iw=img.naturalWidth,ih=img.naturalHeight,time=t/1000;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cw,ch);const n=20;
  try{for(let i=0;i<n;i++){const y0=Math.floor(i*ch/n),y1=Math.floor((i+1)*ch/n),dy=y1-y0;if(!dy)continue;const a=boneOffset(y0/ch,time,cw,ch),b=boneOffset(y1/ch,time,cw,ch),sh=(b-a)/dy,l0=boneLift(y0/ch,time,ch),l1=boneLift(y1/ch,time,ch),sy=1+(l1-l0)/dy;ctx.setTransform(1,0,sh,sy,a-sh*y0,l0+(1-sy)*y0);ctx.drawImage(img,0,y0*ih/ch,iw,dy*ih/ch,0,y0,cw,dy);}ctx.setTransform(1,0,0,1,0,0);img.style.opacity='0';}catch{stop(img);}
 };
 let configured=false;
 function configureOnce(){if(!configured)configured=configure();return configured;}
 r.load=()=>{configured=configure();if(!r.raf&&!document.hidden)r.raf=requestAnimationFrame(frame);};
 r.visibility=()=>{if(!document.hidden&&!r.raf)r.raf=requestAnimationFrame(frame);};
 img.addEventListener('load',r.load);document.addEventListener('visibilitychange',r.visibility);configured=configure();r.raf=requestAnimationFrame(frame);
}
window.algarPoseRig={set,boneOffset,boneLift};
})();
