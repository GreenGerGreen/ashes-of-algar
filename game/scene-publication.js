/* BETA publishing: browser-local drafts; explicit owner-authorized atomic Git commit. */
(()=>{
'use strict';
const REPO='GreenGerGreen/ashes-of-algar',BRANCH='main',PREFIX='game/published/',MANIFEST=PREFIX+'manifest.json',BASE='algar.main.publication.base.v1',FMT='algar-beta-publication-v1';
const EDIT='algar.main.sceneEditor.v2',NAV='algar.main.navigator.v1',COLORS='algar.main.dialogueColors';
const nav=()=>window.algarSceneNavigator, backgrounds=()=>window.algarBetaBackgrounds;
const rawBase='https://raw.githubusercontent.com/'+REPO+'/',apiBase='https://api.github.com/repos/'+REPO;
const MAX=150*1024*1024;let token='',running=false,lastCommit='';
const textBytes=s=>new TextEncoder().encode(s);
function bytes64(bytes){let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(s);}
async function digest(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');}
function base(){return localStorage.getItem(BASE)||'';}
function cleanPath(path,kind){return typeof path==='string'&&(kind==='project'?/^game\/published\/project-[a-f0-9]{64}\.json$/:/^game\/published\/art\/[a-f0-9]{64}\.(jpg|png|webp)$/).test(path);}
function checkManifest(m){if(!m||m.format!==FMT||typeof m.revision!=='string'||!/^[-a-f0-9]{36}$/.test(m.revision)||!cleanPath(m.project,'project')||!Array.isArray(m.backgrounds)||m.backgrounds.length>1000)throw Error('Неверный манифест публикации');const keys=new Set();for(const x of m.backgrounds){if(!x||typeof x.key!=='string'||x.key.length>1000||! /^(native:|custom:)/.test(x.key)||keys.has(x.key)||!cleanPath(x.path,'art')||!Number.isFinite(x.width)||!Number.isFinite(x.height))throw Error('Некорректная запись фона');keys.add(x.key);}return m;}
async function request(path,method='GET',body,allow404=false){if(!token)throw Error('Введите токен GitHub');const res=await fetch(apiBase+path,{method,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',redirect:'error'});if(allow404&&res.status===404)return null;if(!res.ok)throw Error('GitHub: HTTP '+res.status+' — '+({401:'токен недействителен',403:'проверьте права Contents или лимит API',404:'репозиторий недоступен',409:'конфликт коммитов',422:'конфликт или ограничения ветки'}[res.status]||'запрос отклонён'));return res.json();}
async function remoteManifest(head){const obj=await request('/contents/'+MANIFEST+'?ref='+encodeURIComponent(head),'GET',undefined,true);if(!obj)return null;if(obj.encoding!=='base64'||typeof obj.content!=='string')throw Error('Не удалось прочитать манифест GitHub');return checkManifest(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(obj.content.replace(/\s/g,'')),c=>c.charCodeAt(0)))));}
async function publicManifest(){const response=await fetch('published/manifest.json',{cache:'no-store'});if(response.status===404)return null;if(!response.ok)throw Error('Не удалось получить проект из GitHub: '+response.status);return checkManifest(await response.json());}
async function getBytes(path,ref=BRANCH){const res=await fetch(path.replace(/^game\//,''),{cache:'no-cache'});if(!res.ok)throw Error('Не удалось загрузить '+path.split('/').pop());const bytes=new Uint8Array(await res.arrayBuffer());const expected=path.match(/([a-f0-9]{64})\./)?.[1];if(!expected||await digest(bytes)!==expected)throw Error('Контрольная сумма файла не совпадает');return bytes;}
async function loadFiles(m,progress){const p=JSON.parse(new TextDecoder().decode(await getBytes(m.project)));if(!nav().validProject(p))throw Error('Неверные данные конструктора');const records=[];let total=0;for(let i=0;i<m.backgrounds.length;i++){const x=m.backgrounds[i];progress('Получение фонов '+(i+1)+' / '+m.backgrounds.length);const bytes=await getBytes(x.path);total+=bytes.length;if(total>MAX)throw Error('Слишком большой проект для этого браузера');const ext=x.path.split('.').pop(),blob=new Blob([bytes],{type:ext==='jpg'?'image/jpeg':'image/'+ext});const dimensions=await backgrounds().inspect(blob);records.push({key:x.key,name:String(x.name||'Фон').slice(0,200),blob,...dimensions});}return {p,records};}
function localValues(){return [EDIT,NAV,COLORS,BASE,'algar.main.characterLibrary.v1'].map(k=>[k,localStorage.getItem(k)]);}
function hasLocalProjectValue(k,v){if(v===null)return false;if(k!=='algar.main.characterLibrary.v1')return true;try{const p=JSON.parse(v),entries=Object.entries(p.characters||{});return entries.some(([id,r])=>id!=='irel'||r.name||(r.poses||[]).length||Object.keys(r.labels||{}).length||Object.keys(r.calibration||{}).length||Object.keys(r.reference||{}).length);}catch{return true;}}
function restoreValues(values){for(const [k,v] of values){if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}}
async function apply(m,loaded){const old=localValues(),oldProject=nav().project(),oldRecords=await backgrounds().listRecords();try{localStorage.setItem(EDIT,JSON.stringify(loaded.p.editor));localStorage.setItem(NAV,JSON.stringify(loaded.p.navigator));if(loaded.p.colors==null)localStorage.removeItem(COLORS);else localStorage.setItem(COLORS,loaded.p.colors);await backgrounds().replaceRecords(loaded.records);nav().applyPublished(loaded.p);localStorage.setItem(BASE,m.revision);await markSynced(nav().project(),await backgrounds().listRecords());}catch(err){try{restoreValues(old);await backgrounds().replaceRecords(oldRecords);nav().applyPublished(oldProject);restoreValues(old);}catch{}throw err;}}
// Compare snapshots by content, not by property insertion order.
function canonical(value){if(Array.isArray(value))return value.map(canonical);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));return value;}
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const pair=(...parts)=>JSON.stringify(parts);
function projectInventory(p={}){
 const dialogues=new Map(),interactions=new Map(),scenes=new Map(),links=new Map(),sheets=new Map(),characters=new Map(),other=new Map();
 for(const [id,v] of Object.entries(p.navigator?.catalog||{}))scenes.set(id,{catalog:v});
 for(const [id,v] of Object.entries(p.editor||{})){
  const elements=v.elements||{},extra=v.extra||{};
  for(const [key,e] of Object.entries(elements)){
   if(!e||e.deleted||e.permanent)continue;
   const named=/^(dialogue-|native-edit\||script:guard-)/.test(key),native=key.startsWith('native-edit|');
   // Group records supersede their retained individual legacy slots.
   const parts=native?key.split('|'):null;
   const shadowed=parts?.[2]!=='all'&&parts?.length===3&&!!elements['native-edit|'+parts[1]+'|all'];
   if(Array.isArray(e.lines)&&!shadowed){
    const fields=Object.fromEntries(Object.entries(e).filter(([k])=>k==='lines'||k.startsWith('dialogue')||k.startsWith('guard')||k.startsWith('mood')||k.startsWith('quarrel')));
    dialogues.set(pair(id,key),fields);
   }
   if(named||id.startsWith('@')||id==='story:guard')continue;
   if(e.kind||e.dialogueRef||Object.hasOwn(extra,key)||/^(way:|look:|floor:|control:|witness-|p-door-next$|p-switch$|p-chair$)/.test(key)){
    const fields=Object.fromEntries(Object.entries(e).filter(([k])=>k!=='lines'&&(!k.startsWith('dialogue')||k==='dialogueRef')));
    interactions.set(pair(id,key),{...fields,...(extra[key]?{extra:extra[key]}:{})});
   }else if(!['elements','extra','light','transition'].includes(key))other.set(pair(id,key),e);
  }
  for(const [key,e] of Object.entries(extra))if(!elements[key]?.deleted&&!elements[key]?.permanent&&!interactions.has(pair(id,key)))interactions.set(pair(id,key),{extra:e});
  const settings=Object.fromEntries(Object.entries(v).filter(([k])=>!['elements','extra'].includes(k)));
  if(!id.startsWith('@')&&id!=='story:guard'){if(Object.values(settings).some(x=>x!=null&&(typeof x!=='object'||Object.keys(x).length)))scenes.set(id,{...scenes.get(id),settings});}
  else if(Object.values(settings).some(x=>x!=null&&(typeof x!=='object'||Object.keys(x).length)))other.set(pair(id,'settings'),settings);
 }
 for(const [i,s] of (p.navigator?.sheets||[]).entries()){
  const {links:edges,...rest}=s;
  sheets.set(String(i),rest);
  for(const l of edges||[])links.set(pair(i,l.from,l.to),l);
 }
 for(const [id,v] of Object.entries(p.characterLibrary?.characters||{}))characters.set(id,v);
 for(const k of ['colors','graphicsPacks'])if(p[k]!=null)other.set(k,p[k]);
 if(p.navigator?.sceneTrash)other.set('sceneTrash',p.navigator.sceneTrash);
 return {dialogues,interactions,scenes,links,sheets,characters,other};
}
function diffMap(oldMap,newMap){const r={added:0,changed:0,removed:0};for(const [k,v] of newMap){if(!oldMap.has(k))r.added++;else if(!same(oldMap.get(k),v))r.changed++;}for(const k of oldMap.keys())if(!newMap.has(k))r.removed++;return r;}
function changeReport(previous,snapshot,oldImages,newImages){
 const old=projectInventory(previous),next=projectInventory(snapshot),report={};
 for(const k of Object.keys(next))report[k]=diffMap(old[k],next[k]);
 report.images=diffMap(new Map(oldImages.map(x=>[x.key,x])),new Map(newImages.map(x=>[x.key,x])));
 return report;
}
function reportText(report,uploaded){
 const fmt=(label,r)=>label+': '+r.added+' нов. · '+r.changed+' изм. · '+r.removed+' удал.';
 return [fmt('Диалоги',report.dialogues),fmt('Кнопки взаимодействия',report.interactions),fmt('Изображения фонов',report.images),'Файлов изображений передано: '+uploaded,fmt('Сцены / настройки сцен',report.scenes),fmt('Связи сцен',report.links),fmt('Листы навигатора',report.sheets),fmt('Персонажи',report.characters),fmt('Прочие настройки',report.other)].join('\n');
}
async function publish(progress){
 const snapshot=nav().project();if(!nav().validProject(snapshot))throw Error('Некорректный локальный проект');
 const records=await backgrounds().listRecords(),size=records.reduce((a,x)=>a+x.blob.size,0);if(size>MAX)throw Error('Суммарный размер фонов превышает 150 МиБ');
 progress('Сравнение с опубликованным проектом…');
 const head=(await request('/git/ref/heads/'+BRANCH)).object.sha,commit=await request('/git/commits/'+head),remote=await remoteManifest(head);
 if((remote?.revision||'')!==base())throw Error('Конфликт версий: в GitHub другая редакция. Экспортируйте черновик, затем загрузите опубликованный проект.');
 const previous=remote?JSON.parse(new TextDecoder().decode(await getBytes(remote.project,head))):{};
 if(remote&&!nav().validProject(previous))throw Error('Не удалось проверить предыдущую редакцию');
 const manifest={format:FMT,revision:crypto.randomUUID(),date:new Date().toISOString(),project:'',backgrounds:[]};
 const projectBytes=textBytes(JSON.stringify(snapshot));if(projectBytes.length>15*1024*1024)throw Error('Настройки проекта превышают 15 МиБ');
 const projectChanged=!remote||!same(previous,snapshot);
 manifest.project=projectChanged?PREFIX+'project-'+await digest(projectBytes)+'.json':remote.project;
 const pending=new Map(),oldImages=remote?.backgrounds||[],oldPaths=new Set(oldImages.map(x=>x.path));
 for(const x of records){
  const bytes=new Uint8Array(await x.blob.arrayBuffer()),ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[x.blob.type];if(!ext)throw Error('Неподдерживаемый тип изображения');
  const path=PREFIX+'art/'+await digest(bytes)+'.'+ext;
  manifest.backgrounds.push({key:x.key,name:x.name,width:x.width,height:x.height,path});
  if(!oldPaths.has(path)&&!pending.has(path))pending.set(path,bytes);
 }
 const report=changeReport(previous,snapshot,oldImages,manifest.backgrounds);
 if(remote&&!projectChanged&&!Object.values(report.images).some(Boolean)){await markSynced(snapshot,records);return {unchanged:true,report,uploaded:0};}
 // Reuse previously published files, including files no longer referenced by the last manifest.
 for(const path of [...pending.keys()])if(await request('/contents/'+path+'?ref='+encodeURIComponent(head),'GET',undefined,true))pending.delete(path);
 if(!confirm('Опубликовать изменения в BETA?\n\n'+reportText(report,pending.size)+'\n\nMAIN останется без изменений.'))return null;
 const tree=[],uploaded=new Set();async function blob(path,bytes){if(uploaded.has(path))return;const x=await request('/git/blobs','POST',{encoding:'base64',content:bytes64(bytes)});tree.push({path,mode:'100644',type:'blob',sha:x.sha});uploaded.add(path);}
 progress('Публикация изменений…');
 if(projectChanged)await blob(manifest.project,projectBytes);
 for(const [path,bytes] of pending)await blob(path,bytes);
 await blob(MANIFEST,textBytes(JSON.stringify(manifest,null,2)));
 const t=await request('/git/trees','POST',{base_tree:commit.tree.sha,tree}),c=await request('/git/commits','POST',{message:'BETA studio publication '+manifest.revision,tree:t.sha,parents:[head]});
 await request('/git/refs/heads/'+BRANCH,'PATCH',{sha:c.sha,force:false});localStorage.setItem(BASE,manifest.revision);lastCommit=c.sha;await markSynced(snapshot,records);
 return {sha:c.sha,report,uploaded:pending.size};
}
// The browser/OS password manager may autofill the credential. Never persist it in project storage.
let checkedAccount='',checkedToken='';
function forgetConnection(){token='';checkedAccount='';checkedToken='';}
async function checkConnection(){
 const candidate=token;if(!candidate)throw Error('Введите сохранённый токен GitHub');
 const response=await fetch('https://api.github.com/user',{headers:{Authorization:'Bearer '+candidate,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},cache:'no-store',redirect:'error'});
 if(!response.ok)throw Error(response.status===401?'Токен недействителен или истёк':'GitHub: HTTP '+response.status);
 const account=await response.json();if(typeof account.login!=='string')throw Error('GitHub не вернул имя аккаунта');
 if(account.login.toLowerCase()!==REPO.split('/')[0].toLowerCase())throw Error('Войдите под аккаунтом '+REPO.split('/')[0]);
 await request('/git/ref/heads/'+BRANCH);
 if(token!==candidate)throw Error('Токен изменился. Повторите проверку.');
 checkedAccount=account.login;checkedToken=candidate;
 return account.login;
}
function open(panel){
 if(running)return;panel=document.getElementById('stage');if(!panel)return;document.getElementById('ae-publication')?.remove();
 const box=document.createElement('section');box.id='ae-publication';box.style.cssText='position:absolute;inset:7% 15% 5%;z-index:31000;box-shadow:0 0 0 100vmax #0009;background:#211b16;color:#f4d8a4;border:1px solid #b98b52;padding:12px;overflow:auto;display:flex;flex-direction:column;gap:8px;touch-action:pan-y';panel.append(box);
 const el=(tag,t,parent=box)=>{const a=document.createElement(tag);if(t)a.textContent=t;parent.append(a);return a;};
 el('strong','Студия Алгара · GitHub');el('p',REPO+' · только game/published/');
 const connection=el('p');connection.setAttribute('role','status');
 const form=el('form');form.method='post';form.autocomplete='on';form.style.cssText='display:flex;flex-direction:column;gap:6px';
 const userLabel=el('label','Аккаунт GitHub',form);userLabel.htmlFor='ae-github-user';
 const username=el('input',null,form);username.id='ae-github-user';username.name='username';username.type='text';username.autocomplete='username';username.autocapitalize='none';username.spellcheck=false;username.value=REPO.split('/')[0];
 const passwordLabel=el('label','Токен GitHub (из приложения «Пароли»)',form);passwordLabel.htmlFor='ae-github-token';
 const input=el('input',null,form);input.id='ae-github-token';input.name='password';input.type='password';input.autocomplete='current-password';input.autocapitalize='none';input.spellcheck=false;input.placeholder='Автозаполнение или вставить токен';input.value=token;
 const show=el('button','Показать токен',form);show.type='button';show.onclick=()=>{const reveal=input.type==='password';input.type=reveal?'text':'password';show.textContent=reveal?'Скрыть токен':'Показать токен';};
 const check=el('button','Проверить подключение',form);check.type='submit';
 const renderConnection=()=>{const ok=!!token&&token===checkedToken&&!!checkedAccount;connection.textContent=ok?'✓ '+checkedAccount+' · токен принят GitHub, репозиторий доступен':token?'Токен введён · не проверен':'Не подключено · выберите токен из «Паролей»';connection.style.color=ok?'#a9e3a1':'#f4d8a4';};
 function readToken(){const next=input.value.trim();if(next!==token){checkedToken='';checkedAccount='';token=next;}renderConnection();}
 input.addEventListener('input',readToken);input.addEventListener('change',readToken);input.addEventListener('blur',readToken);renderConnection();
 el('p','Токен можно сохранить один раз в приложении «Пароли» для сайта greengergreen.github.io (имя пользователя GreenGerGreen). Затем выбирайте его в Safari через автозаполнение. Сама игра токен не сохраняет.');
 const link=el('a','Создать новый токен (только если старый истёк)');link.href='https://github.com/settings/personal-access-tokens/new';link.target='_blank';link.rel='noopener noreferrer';link.style.color='#f4d8a4';
 el('p','Права токена: только ashes-of-algar, Contents → Read and write. Проверка подключения не изменяет репозиторий. Право записи подтверждается при публикации.');
 const status=el('p','Редакция: '+(base()||'ещё не загружена'));status.setAttribute('role','status');status.style.cssText='white-space:pre-line;line-height:1.55;overflow-wrap:anywhere';const progress=t=>{status.textContent=t;};
 const controls=[check,show];const btn=(label,fn)=>{const x=el('button',label);x.type='button';x.onclick=fn;controls.push(x);return x;};
 async function run(fn,needsToken=false){if(running)return;if(needsToken){readToken();if(!token){progress('Выберите токен из «Паролей» или вставьте его');input.focus();return;}}running=true;controls.forEach(b=>b.disabled=true);input.readOnly=true;username.readOnly=true;try{await fn();}catch(e){if(needsToken&&/401|недействителен|истёк/.test(e.message)){checkedToken='';checkedAccount='';}progress('Ошибка: '+e.message);}finally{running=false;controls.forEach(b=>b.disabled=false);input.readOnly=false;username.readOnly=false;renderConnection();}}
 form.addEventListener('submit',ev=>{ev.preventDefault();ev.stopPropagation();run(async()=>{checkedToken='';checkedAccount='';renderConnection();progress('Проверяю подключение…');await checkConnection();progress('Подключение проверено. Можно публиковать.');},true);});
 btn('Опубликовать в BETA',()=>run(async()=>{if(token!==checkedToken){progress('Проверяю подключение…');await checkConnection();renderConnection();}const result=await publish(progress);progress(!result?'Публикация отменена':(result.unchanged?'Изменений нет · ничего не передано':'✓ Коммит создан: '+result.sha.slice(0,8))+'\n\n'+reportText(result.report,result.uploaded));},true));
 btn('Загрузить проект из GitHub',()=>run(async()=>{const m=await publicManifest();if(!m){progress('Пока нет опубликованного проекта');return;}if(!confirm('Заменить локальный проект и фоны опубликованной редакцией? Сначала сохраните резервную копию.'))return;progress('Загрузка проекта…');const loaded=await loadFiles(m,progress);await apply(m,loaded);progress('Проект загружен: '+m.revision.slice(0,8));}));
 btn('История публикаций',()=>window.open('https://github.com/'+REPO+'/commits/'+BRANCH+'/'+MANIFEST,'_blank','noopener,noreferrer'));
 btn('Отключиться',()=>{forgetConnection();input.value='';input.type='password';show.textContent='Показать токен';renderConnection();progress('Токен удалён из памяти игры. Запись в «Паролях» остаётся.');});
 btn('Закрыть',()=>{input.value='';box.remove();});
}
const SYNC='algar.main.publication.savedDigest.v1';let checking=false;
async function syncDigest(project,records){const images=[];for(const x of records)images.push([x.key,x.name,x.width,x.height,await digest(new Uint8Array(await x.blob.arrayBuffer()))]);images.sort((a,b)=>String(a[0]).localeCompare(String(b[0])));return digest(textBytes(JSON.stringify([project,images])));}
async function markSynced(project,records){try{localStorage.setItem(SYNC,await syncDigest(project,records));}catch(e){console.warn('Sync status:',e);}}
async function updateSyncStatus(){const node=document.getElementById('ae-sync-status');if(!node||!node.getClientRects().length||checking)return;checking=true;try{const saved=localStorage.getItem(SYNC);const ok=!!saved&&saved===await syncDigest(nav().project(),await backgrounds().listRecords());node.textContent=ok?'✓ Данные синхронизированы':'● Синхронизировать с GitHub';node.disabled=false;node.style.opacity=ok?'.45':'1';node.style.pointerEvents='auto';node.style.background=ok?'transparent':'#81521d';node.style.borderColor=ok?'transparent':'#e5bd79';node.style.cursor='pointer';}catch{node.textContent='● Проверить синхронизацию';node.disabled=false;node.style.opacity='1';node.style.pointerEvents='auto';node.style.background='#81521d';node.style.borderColor='#e5bd79';}finally{checking=false;}}
// MAIN does not expose publication or synchronization controls.
async function loadMainRelease(){
 const menu=document.querySelector('#stage nav');
 if(menu)menu.inert=true;
 try{
  await backgrounds().ready;
  const m=await publicManifest();
  if(!m)throw Error('Missing MAIN manifest');
  const loaded=await loadFiles(m,()=>{});
  await apply(m,loaded);
 }catch(e){console.error('MAIN publication failed:',e);const warning=document.createElement('p');warning.id='main-release-warning';warning.setAttribute('role','alert');warning.style.cssText='position:absolute;bottom:5%;left:5%;right:5%;z-index:30001;color:#fff;background:#411;padding:.5em;text-align:center';warning.textContent='Не удалось загрузить данные основной версии. Обновите страницу.';document.getElementById('stage')?.append(warning);}
 finally{document.body.removeAttribute('data-release-loading');if(menu)menu.inert=false;}
}
window.algarMainReleaseReady=loadMainRelease();
})();
