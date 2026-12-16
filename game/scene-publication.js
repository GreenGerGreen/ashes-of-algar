/* MAIN: apply the immutable approved BETA snapshot. No editor or publishing controls. */
(()=>{
'use strict';
const menu=document.querySelector('#stage nav');
if(menu)menu.inert=true;
try{
 const p=window.algarMainLocalizedProject?.()||window.algarMainSnapshot;
 const nav=window.algarSceneNavigator;
 if(!p||!nav?.validProject(p))throw Error('Missing or invalid MAIN snapshot');
 nav.applyPublished(p);
 window.algarBetaBackgrounds?.refresh();
}catch(e){
 console.error('MAIN snapshot failed:',e);
 const warning=document.createElement('p');warning.id='main-release-warning';warning.setAttribute('role','alert');warning.style.cssText='position:absolute;bottom:5%;left:5%;right:5%;z-index:30001;color:#fff;background:#411;padding:.5em;text-align:center';warning.textContent='Не удалось загрузить данные основной версии. Обновите страницу.';document.getElementById('stage')?.append(warning);
}finally{document.body.removeAttribute('data-release-loading');if(menu)menu.inert=false;}
})();
