'use strict';
const root=new URL(self.registration.scope),pref=new URL('graphics-preference',root).href,cacheName='algar-beta-graphics-preference-v1';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
let manifest;
async function replacements(){if(!manifest)manifest=fetch(new URL('graphics-manifest.json',root),{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>({}));return manifest;}
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==root.origin||!u.pathname.startsWith(root.pathname+'assets/')||!(/\\.(png|webp|jpe?g|avif|svg|gif)$/i.test(u.pathname)))return;
e.respondWith((async()=>{try{const cache=await caches.open(cacheName),saved=await cache.match(pref);if(saved&&await saved.text()==='stylized'){const map=await replacements(),key=u.pathname.slice(root.pathname.length),target=map[key];if(typeof target==='string'&&target.startsWith('assets-stylized/')&&!target.includes('..')){const alt=await fetch(new URL(target,root));if(alt.ok&&(alt.headers.get('content-type')||'').startsWith('image/'))return alt;}}}catch{}return fetch(r);})());});