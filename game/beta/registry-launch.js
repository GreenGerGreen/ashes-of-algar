(()=>{const launch=document.getElementById('registryLaunch'),frame=document.getElementById('registryFrame'),stageEl=document.getElementById('stage');
function localize(){launch.textContent=({ru:'Проверка реестра',en:'Registry check',es:'Revisión del registro'})[document.documentElement.lang]||'Проверка реестра';}
localize();document.getElementById('language').addEventListener('change',localize);
function openRegistry(){if(!frame.hidden||prologueActive)return;stageEl.inert=true;frame.hidden=false;const url=new URL('minigames/registry/index.html',document.baseURI);url.searchParams.set('v',(document.getElementById('version').textContent.match(/\d+(?:\.\d+)+/)||['0.78'])[0]);url.searchParams.set('graphics',window.algarBetaBackgrounds?.activePack?.()==='alternative'?'alternative':'original');url.searchParams.set('open',Date.now().toString(36));frame.src=url.href;frame.focus();}
function closeRegistry(){if(frame.hidden)return;frame.hidden=true;frame.removeAttribute('srcdoc');frame.src='about:blank';stageEl.inert=false;launch.focus({preventScroll:true});}
launch.addEventListener('click',openRegistry);window.addEventListener('message',e=>{if(e.source===frame.contentWindow&&e.origin===location.origin&&e.data==='algar-registry-close-v1')closeRegistry();});
})();
