
(()=>{const launch=document.getElementById('registryLaunch'),frame=document.getElementById('registryFrame'),stageEl=document.getElementById('stage');

function localize(){launch.textContent=({ru:'Проверка реестра',en:'Registry check',es:'Revisión del registro'})[document.documentElement.lang]||'Проверка реестра';}
localize();document.getElementById('language').addEventListener('change',localize);
function openRegistry(){if(!frame.hidden||prologueActive)return;stageEl.inert=true;frame.hidden=false;frame.src='minigames/registry/index.html';frame.focus();}
function closeRegistry(){if(frame.hidden)return;frame.hidden=true;frame.removeAttribute('srcdoc');frame.src='about:blank';stageEl.inert=false;launch.focus({preventScroll:true});}
launch.addEventListener('click',openRegistry);window.addEventListener('message',e=>{if(e.source===frame.contentWindow&&e.origin===location.origin&&e.data==='algar-registry-close-v1')closeRegistry();});
})();
