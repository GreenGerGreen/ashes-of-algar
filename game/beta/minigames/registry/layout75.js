(() => {
'use strict';
const nav=document.getElementById('docNav'),send=document.getElementById('submitBatch'),hit=document.getElementById('sendHintHit'),toast=document.getElementById('miniToast');
let timer;
function decorate(){for(const b of nav.querySelectorAll('button'))if(!b.querySelector('.doc-rim-echo')){const rim=document.createElement('span');rim.className='doc-rim-echo';rim.setAttribute('aria-hidden','true');b.append(rim)}}
function sync(){hit.hidden=!send.disabled;if(!send.disabled){clearTimeout(timer);toast.hidden=true;toast.classList.remove('show')}}
function hint(){if(!send.disabled)return;clearTimeout(timer);toast.textContent='Пока нельзя отправить, сначала нужно сверить всю папку документов с реестром';toast.hidden=false;toast.classList.remove('show');void toast.offsetWidth;toast.classList.add('show');timer=setTimeout(()=>{toast.hidden=true;toast.classList.remove('show')},3400)}
hit.addEventListener('click',hint);new MutationObserver(sync).observe(send,{attributes:true,attributeFilter:['disabled']});new MutationObserver(decorate).observe(nav,{childList:true});decorate();sync();
})();