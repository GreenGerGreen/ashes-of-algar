(()=>{'use strict';
const toggle=document.getElementById('graphicsStyle'),label=document.getElementById('graphicsStyleLabel'),hint=document.getElementById('graphicsStyleHint'),language=document.getElementById('language');
const key='algar.beta.graphicsStyle', cacheName='algar-beta-graphics-preference-v1', preference=new URL('graphics-preference',location.href).href;
const words={ru:['Новая графика','Экспериментальный стиль. Пока нет новых изображений, используется оригинал.','Переключение недоступно в этом браузере.'],en:['New graphics','Experimental style. Original art is used until replacements are available.','Switching is unavailable in this browser.'],es:['Gráficos nuevos','Estilo experimental. Se usan los originales hasta que haya sustitutos.','El cambio no está disponible en este navegador.']};
let unavailable=false;
function refresh(){const w=words[language.value]||words.ru;label.textContent=w[0];hint.textContent=w[unavailable?2:1];}
language.addEventListener('change',refresh);refresh();
function fail(e){console.warn('Graphics style',e);unavailable=true;toggle.disabled=true;refresh();}
(async()=>{if(!('serviceWorker' in navigator)||!('caches' in window))throw Error('Unsupported');
const cache=await caches.open(cacheName);const saved=await cache.match(preference);toggle.checked=saved?(await saved.text())==='stylized':false;
await navigator.serviceWorker.register('graphics-worker.js?v=176',{scope:'./'});await navigator.serviceWorker.ready;
if(!navigator.serviceWorker.controller){await new Promise(resolve=>{if(navigator.serviceWorker.controller)return resolve();navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true});});}
toggle.disabled=false;refresh();
toggle.addEventListener('change',async()=>{toggle.disabled=true;try{const mode=toggle.checked?'stylized':'classic';await cache.put(preference,new Response(mode));try{localStorage.setItem(key,mode)}catch{}location.reload();}catch(e){toggle.checked=!toggle.checked;fail(e);}});
})().catch(fail);
})();