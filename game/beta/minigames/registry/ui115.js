(() => {
  "use strict";
  function hidePermitImage(){
    if(typeof queue==='undefined' || typeof current==='undefined') return;
    const d = Array.isArray(queue) ? queue[current] : null;
    const emblem = document.getElementById('paperEmblem');
    if(!emblem || !d) return;
    if(d.kind === 'permits'){
      emblem.hidden = true;
      emblem.replaceChildren();
    }
  }
  const hook = () => {
    if(typeof selectDoc === 'function' && !selectDoc.__ui115Wrapped){
      const base = selectDoc;
      const wrapped = function(...args){
        const result = base.apply(this,args);
        hidePermitImage();
        return result;
      };
      wrapped.__ui115Wrapped = true;
      selectDoc = wrapped;
      hidePermitImage();
    }
  };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook, {once:true});
  else hook();
})();
