(() => {
  'use strict';
  const paper=document.querySelector('.paper'), surface=document.getElementById('paperSurface');
  if(!paper||!surface)return;
  const count=9;
  const urlFor=i=>new URL('../../assets/registry/paper65/paper-'+String(i+1).padStart(2,'0')+'.webp?v=066',document.baseURI).href;
  const urls=Array.from({length:count},(_,i)=>urlFor(i));
  const preloaded=urls.map(src=>{const img=new Image();img.src=src;return img;});
  // 1/3 crumpled, 2/7 folded, 4/8 stained, 5/9 relatively smooth, 6 bent.
  const groups=[0,1,0,2,3,4,1,2,3];
  function shuffleCopy(values){const a=values.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  function choosePapers(n){
    const values=Array.from({length:count},(_,i)=>i), pool=[];
    while(pool.length<n)pool.push(...shuffleCopy(values).slice(0,n-pool.length));
    // Randomized backtracking. Exclude neighboring lookalikes, including last-to-first.
    function order(remaining,chosen){
      if(!remaining.length)return chosen;
      const last=chosen.at(-1),first=chosen[0];
      for(const value of shuffleCopy([...new Set(remaining)])){
        if(last!==undefined&&groups[value]===groups[last])continue;
        if(remaining.length===1&&first!==undefined&&groups[value]===groups[first])continue;
        const next=remaining.slice();next.splice(next.indexOf(value),1);
        const result=order(next,[...chosen,value]);if(result)return result;
      }
      return null;
    }
    if(n<=10){const ordered=order(pool,[]);if(ordered)return ordered;}
    // Fallback for nonstandard future package sizes: identical adjacent sheets forbidden.
    const output=[];let remaining=pool.slice();while(remaining.length){let i=remaining.findIndex(v=>v!==output.at(-1));if(i<0){const v=remaining[0];const j=output.findIndex((x,k)=>x!==v&&(k===0||output[k-1]!==v));if(j>=0){output.splice(j,0,v);remaining.shift();continue;}i=0;}output.push(remaining.splice(i,1)[0]);}return output;
  }
  let previousQueue=null, assigned=[];
  function render(){
    if(typeof queue==='undefined'||typeof current==='undefined'||!Array.isArray(queue)||!queue.length)return;
    if(previousQueue!==queue){previousQueue=queue;assigned=choosePapers(queue.length);}
    const index=assigned[current];if(index===undefined)return;
    if(surface.src!==urls[index])surface.src=urls[index];
    paper.dataset.paperVariant=String(index+1);
  }
  // Existing registry.js exposes a classic-script function used by navigation and setup.
  // Wrap it after its initialization, without changing queue data or assessment.
  if(typeof selectDoc==='function'){
    const original=selectDoc;
    selectDoc=function(...args){const result=original.apply(this,args);render();return result;};
  }
  // Also cover any future navigation that updates the DOM without calling selectDoc.
  const id=document.getElementById('paperId'),nav=document.getElementById('docNav');
  if(id)new MutationObserver(render).observe(id,{childList:true,characterData:true,subtree:true});
  if(nav)new MutationObserver(render).observe(nav,{childList:true});
  render();
})();
