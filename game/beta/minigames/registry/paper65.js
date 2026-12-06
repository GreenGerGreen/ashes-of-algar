(() => {
  'use strict';
  const paper=document.querySelector('.paper'), id=document.getElementById('paperId'), nav=document.getElementById('docNav');
  if(!paper||!id||!nav)return;
  const count=9, urls=Array.from({length:count},(_,i)=>'../../assets/registry/paper65/paper-'+String(i+1).padStart(2,'0')+'.webp');
  for(const src of urls){const img=new Image();img.src=src;}
  let previousQueue=null, assigned=[];
  function permutation(){const values=Array.from({length:count},(_,i)=>i);for(let i=values.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[values[i],values[j]]=[values[j],values[i]];}return values;}
  function render(){
    // queue/current are the existing registry.js state. Appearance has no role in assessment.
    if(typeof queue==='undefined'||typeof current==='undefined'||!Array.isArray(queue)||!queue.length)return;
    if(previousQueue!==queue){previousQueue=queue;assigned=[];while(assigned.length<queue.length){const next=permutation();if(assigned.length&&assigned.at(-1)===next[0]){[next[0],next[1]]=[next[1],next[0]];}assigned.push(...next);}assigned.length=queue.length;}
    const index=assigned[current];if(index===undefined)return;
    const val='url("'+urls[index]+'")';if(paper.style.getPropertyValue('--paper65')!==val)paper.style.setProperty('--paper65',val);
  }
  new MutationObserver(render).observe(id,{childList:true,characterData:true,subtree:true});
  new MutationObserver(render).observe(nav,{childList:true});
  render();
})();
