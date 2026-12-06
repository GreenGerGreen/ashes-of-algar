/* Keep the original serif letters. Render ASCII digit runs in a real lining face.
   New documents, dialogue text and counters are covered when their content changes. */
(()=>{
 'use strict';
 const rx=/[0-9]+/g,has=s=>/[0-9]/.test(s),svgNS='http://www.w3.org/2000/svg';
 function split(node){const p=node.parentElement,s=node.nodeValue;if(!p||!has(s)||p.closest('.algar-digit,.algar-svg-digit,script,style,textarea,option,pre,code,[contenteditable="true"]'))return;
  const svg=p.namespaceURI===svgNS;if(svg&&!p.closest('text,textPath,tspan'))return;
  const frag=document.createDocumentFragment();let from=0;for(const m of s.matchAll(rx)){if(m.index>from)frag.append(document.createTextNode(s.slice(from,m.index)));const el=svg?document.createElementNS(svgNS,'tspan'):document.createElement('algar-digit');el.setAttribute('class',svg?'algar-svg-digit':'algar-digit');el.textContent=m[0];frag.append(el);from=m.index+m[0].length;}if(from<s.length)frag.append(document.createTextNode(s.slice(from)));node.replaceWith(frag);
 }
 function scan(n){if(n.nodeType===3){split(n);return;}if(n.nodeType!==1&&n.nodeType!==9&&n.nodeType!==11)return;const walk=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);const nodes=[];while(walk.nextNode())nodes.push(walk.currentNode);for(const t of nodes)split(t);}
 function boot(){scan(document.body);const obs=new MutationObserver(records=>{for(const r of records){if(r.type==='characterData'){split(r.target);continue;}for(const n of r.addedNodes)scan(n);}});obs.observe(document.body,{subtree:true,childList:true,characterData:true});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
 // The archive uses a canvas for all printed document text. Scope the mixed-font
 // renderer to this iframe, and preserve the original baseline and alignment.
 if(!document.getElementById('archive')||!window.CanvasRenderingContext2D)return;
 const proto=CanvasRenderingContext2D.prototype,measure=proto.measureText,fill=proto.fillText;
 const digitFont=f=>f.replace(/(\d+(?:\.\d+)?px)\s+.+$/,'$1 "Times New Roman", Arial, sans-serif');
 function runs(ctx,s){const base=ctx.font,out=[];let x=0;try{for(const part of s.match(/[0-9]+|[^0-9]+/g)||[]){ctx.font=has(part)?digitFont(base):base;const width=measure.call(ctx,part).width;out.push({part,font:ctx.font,x,width});x+=width;}}finally{ctx.font=base;}return {out,width:x};}
 proto.measureText=function(value){const s=String(value);if(!has(s))return measure.call(this,s);const native=measure.call(this,s),width=runs(this,s).width;return new Proxy(native,{get(t,k){return k==='width'?width:Reflect.get(t,k,t);}});};
 proto.fillText=function(value,x,y,maxWidth){const s=String(value);if(!has(s))return arguments.length>3?fill.call(this,s,x,y,maxWidth):fill.call(this,s,x,y);const {out,width}=runs(this,s);if(!width)return;const align=this.textAlign,dir=this.direction==='rtl'?'rtl':'ltr',right=align==='right'||align==='end'&&dir==='ltr'||align==='start'&&dir==='rtl';const scale=Number.isFinite(maxWidth)&&maxWidth>0?Math.min(1,maxWidth/width):1;const shift=align==='center'?-width/2:right?-width:0;this.save();try{this.translate(x,y);this.scale(scale,1);this.textAlign='left';for(const r of out){this.font=r.font;fill.call(this,r.part,shift+r.x,0);}}finally{this.restore();}};
})();
