(()=>{
 'use strict';
 const rx=/А(?:\u0301)?лан(?:а|у|ом|е)?(?![А-ЯЁа-яё])/gu;
 function split(node){
  const p=node.parentElement;if(!p||p.closest('.algar-stress-name,script,style,textarea,input,option,pre,code,[contenteditable="true"],svg,canvas'))return;
  const value=node.nodeValue,matches=[...value.matchAll(rx)];if(!matches.length)return;
  const frag=document.createDocumentFragment();let from=0;
  for(const m of matches){if(m.index>from)frag.append(document.createTextNode(value.slice(from,m.index)));const word=document.createElement('span');word.className='algar-stress-name';const first=document.createElement('span');first.className='algar-stress-a';first.textContent='А';word.append(first,document.createTextNode(m[0].replace(/^А(?:\u0301)?/u,'')));frag.append(word);from=m.index+m[0].length;}
  if(from<value.length)frag.append(document.createTextNode(value.slice(from)));node.replaceWith(frag);
 }
 function scan(n){if(n.nodeType===3){split(n);return;}if(![1,9,11].includes(n.nodeType))return;const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT),nodes=[];while(w.nextNode())nodes.push(w.currentNode);for(const t of nodes)split(t);}
 function start(){const stage=document.getElementById('stage');if(!stage)return;scan(stage);new MutationObserver(records=>{for(const r of records){if(r.type==='characterData'){split(r.target);continue;}for(const n of r.addedNodes)scan(n);}}).observe(stage,{subtree:true,childList:true,characterData:true});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
