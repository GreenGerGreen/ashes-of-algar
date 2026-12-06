(()=>{'use strict';
const {lang,tr}=window.archiveLocale;
const W=1648,H=928,S=2;
const $=id=>document.getElementById(id);
const scene=$('scene'),ctx=scene.getContext('2d'),vision=$('visionBase'),vctx=vision.getContext('2d',{alpha:false});
const sharp=document.createElement('canvas');
sharp.width=W*S; sharp.height=H*S;
let g=sharp.getContext('2d',{willReadFrequently:true});
const still=document.createElement('canvas');still.width=W;still.height=H;const stillCtx=still.getContext('2d');
const soft=document.createElement('canvas');soft.width=620;soft.height=349;const softCtx=soft.getContext('2d',{willReadFrequently:true});
let baseDirty=true,lastLens=null;
const art={};

// Coordinates from the author's marked 648 × 364 reference. The artwork is one immutable layer.
const K=W/648, KY=H/364;
const slots=[
 // x, y, angle, available width, type, optional fixed document kind
 [60.6,86.6,-12,40,'folder'],[253.7,60,1,39,'folder'],[367.5,40.8,-12,40,'folder'],[575.8,99.7,8,42,'folder'],[332.2,108.8,-8,40,'folder'],[447.8,134,-5,42,'folder'],[205.9,153.8,-11,38,'folder'],[60.1,157,-9,42,'folder'],[316.1,205.6,-2,46,'folder'],[76.9,227.2,-14,44,'folder'],[424.6,248.5,1,42,'folder'],[260.5,315.2,-4,45,'folder'],
 [158.8,63.5,-11,34,'hidden','crystals'],[302.4,76.5,-4,36,'hidden','devices'],[536.7,58.3,4,36,'hidden','crystals'],[402,111.6,-1,28,'hidden','people'],[250.1,126.2,-6,32,'hidden','permits'],[305,177.6,-12,38,'hidden','crystals'],[433.5,216,-13,36,'hidden','devices'],[218.6,222.1,-13,29,'hidden','crystals'],
 [296.3,18.9,-9,58,'envelope','crystals'],[563.7,160.1,-11,47,'envelope','devices'],[110.7,289.4,-20,47,'envelope','crystals'],[546.3,304.1,-13,47,'envelope','devices'],
 [145.7,108.6,-9,48,'visible','crystals'],[478.5,39.6,5,59,'visible','devices'],[514.8,201,12,56,'visible','crystals'],[186.8,250.7,-13,51,'visible','permits']
];
const slotDefs=slots.map(([x,y,a,w,type,kind])=>({x:x*K,y:y*KY,a,w:w*K,h:22*KY,type,kind,full:type==='visible'}));
const pool=[tr('Арвин Талер'),tr('Невира Холст'),tr('Тален Ривар'),tr('Острина Дейр'),tr('Валис Норвен'),tr('Серина Корвел'),tr('Лорен Кайст'),tr('Мирена Вестор'),tr('Фарен Солвер'),tr('Элвира Нейст'),tr('Дален Тиррос'),tr('Ренна Вальт'),tr('Истар Левен'),tr('Верена Сарвель'),tr('Кайлар Торм'),tr('Эврен Дорвал'),tr('Малена Кердис'),tr('Ровен Селтис'),tr('Нарис Вейл'),tr('Терис Фаллен'),tr('Салвена Ордал'),tr('Мерик Кальвен'),tr('Калир Венн'),tr('Дэрина Ларвес'),tr('Сарвен Ольт'),tr('Тевира Ренс'),tr('Эрлан Моррис'),tr('Ариена Норрис'),tr('Феллар Тарвен'),tr('Велин Доркас'),tr('Эйра Торвел'),tr('Рован Селтис'),tr('Илвен Раст'),tr('Мелара Сорн'),tr('Варен Кальт'),tr('Ливена Рейст'),tr('Тарен Фолвис'),tr('Норин Далест'),tr('Давен Вейр'),tr('Керина Алвис'),tr('Гален Ровест'),tr('Лея Тарвис'),tr('Элвар Нест'),tr('Марион Дорн'),tr('Савир Релст'),tr('Кайра Норст'),tr('Рианель Корсис'),tr('Тарис Вейн'),tr('Элмарис Росвен'),tr('Риванна Мейрвен'),tr('Велсина Браск')];
const types=[tr('Линкор'),tr('Вокалан'),tr('Инфокор'),tr('Велкор'),tr('Астелан'),tr('Резонар'),tr('Нексор'),tr('Орикон'),tr('Эхорон')];
const pageKinds=['devices','people','crystals','permits'];
const titles={
  devices:[tr('ТЕХНИЧЕСКИЙ ПАСПОРТ'),tr('магического устройства'),tr('МУ-')],
  people:[tr('ЛИЧНОЕ ДЕЛО'),tr('Регистрационная карточка лица'),tr('Л-')],
  crystals:[tr('СВИДЕТЕЛЬСТВО'),tr('о регистрации магического кристалла'),tr('РК-')],
  permits:[tr('РАЗРЕШЕНИЕ'),tr('на магическую деятельность'),tr('РМ-')],
  letter:[tr('СЛУЖЕБНОЕ ПИСЬМО'),tr('архивная сопроводительная записка'),tr('АР-')]
};

let records=[],target=null,targetSource=null,task=null,selected=-1,current=-1,page=0,mode='desk',pixels=null,frame=0,toastTimer=0,ready=false,completed=false,clearSight=false;
let lens={x:W*.52,y:H*.53};
let flipping=null; const leafCache=new Map();
const TX=254,TY=45,TW=1140,TH=800;const turnCanvas=$('turnLayer');turnCanvas.width=TW;turnCanvas.height=TH;const turnCtx=turnCanvas.getContext('2d');
const turnSample=document.createElement('canvas');turnSample.width=240;turnSample.height=160;const turnSampleCtx=turnSample.getContext('2d',{willReadFrequently:true});
const FW=1250,FH=FW*977/1610,FX=(W-FW)/2,FY=93,PW=470,PH=624,RIGHT=W/2+29,LEFT=W/2-29-PW,PY=FY+57;
let pointer=null,grabX=0,grabY=0,downX=0,downY=0,startedOnGlass=false,dragged=false,deskLens=null;

function load(key,url){return new Promise((resolve,reject)=>{const im=new Image(); im.onload=()=>{art[key]=im; resolve();}; im.onerror=()=>reject(new Error(url)); im.src=url;});}
function shuffle(a){a=a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]];} return a;}
function randInt(min,max){return Math.floor(Math.random()*(max-min+1))+min;}
function number(used){let n; do n=String(randInt(1000,9999)); while(used.has(n)); used.add(n); return n;}
function fitText(s,x,y,size,max,color,align='center',font='Georgia'){g.font=font.startsWith('bold ')?`bold ${size}px ${font.slice(5)}`:`${size}px ${font}`; const z=Math.min(size,size*max/Math.max(1,g.measureText(s).width)); g.font=font.startsWith('bold ')?`bold ${z}px ${font.slice(5)}`:`${z}px ${font}`; g.textAlign=align; g.textBaseline='middle'; g.fillStyle=color; g.fillText(s,x,y);}
function text(s,x,y,size,color='#302016',font='Georgia',align='left'){g.font=font.startsWith('bold ')?`bold ${size}px ${font.slice(5)}`:`${size}px ${font}`; g.textAlign=align; g.textBaseline='middle'; g.fillStyle=color; g.fillText(s,x,y);}
function line(x1,y1,x2,y2,color,width=1){g.strokeStyle=color; g.lineWidth=width; g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke();}
function drawPaperTexture(img,x,y,w,h){ if(img) g.drawImage(img,0,0,img.width,img.height,x,y,w,h); else {g.fillStyle='#cfb087'; g.fillRect(x,y,w,h);} }

function createPerson(name,used,idx){
  return {
    name,
    id:number(used),
    personal:number(used),
    permit:number(used),
    device:number(used),
    type:types[idx%types.length],
    paper:5+(idx%5),
    category:[tr('Гражданское лицо'),tr('Лицензированный мастер'),tr('Временный допуск'),tr('Складской куратор')][idx%4],
    dept:[tr('Алгар'),tr('ККМН-2'),tr('Алгар · мастерские'),tr('ККМН-2 · приёмная')][idx%4],
    deviceName:[tr('Кристальный фонарь'),tr('Резонатор'),tr('Эхостат'),tr('Генорезонатор'),tr('Архивный сканер')][idx%5],
    permitKind:[tr('Материалы'),tr('Служебный доступ'),tr('Личный допуск'),tr('Архивное разрешение')][idx%4]
  };
}

function createFolderRecord(slot,p){const papers=shuffle([5,6,7,8,9]);return {slot,type:'folder',name:p.name,person:p,pages:pageKinds.map((kind,i)=>({r:p,kind,paper:papers[i]}))};}
function createDocRecord(slot,p){return {slot,type:slot.type,name:p.name,person:p,entry:{r:p,kind:slot.kind,paper:randInt(5,9)}};}
function createEnvelopeRecord(slot,p){return {slot,type:'envelope',name:p.name,person:p,entry:{r:p,kind:'letter',subject:slot.kind,paper:randInt(5,9)}};}

// Select the type first; each of the five types has the same chance.
const taskTypes={
 'crystal-folder':{field:'id',prefix:tr('РК-'),title:tr('Регистрационный номер'),prompt:tr('Укажите номер кристалла владельца: '),objective:tr('Найти свидетельство о регистрации кристалла. Владелец: '),instruction:tr('Запомнить регистрационный номер.')},
 'personal-folder':{field:'personal',prefix:tr('Л-'),title:tr('Номер личного дела'),prompt:tr('Укажите номер личного дела: '),objective:tr('Найти личное дело. Имя: '),instruction:tr('Запомнить номер личного дела.')},
 'letter-crystal':{field:'id',prefix:tr('РК-'),title:tr('Номер кристалла в извещении'),prompt:tr('Укажите номер кристалла из извещения для: '),objective:tr('Найти извещение ОРиЛМ о перерегистрации кристалла. Адресат: '),instruction:tr('Запомнить номер кристалла из письма.')},
 'technical-device':{field:'device',prefix:tr('МУ-'),title:tr('Технический номер магического устройства'),prompt:tr('Укажите технический номер магического устройства владельца: '),objective:tr('Найти технический паспорт магического устройства. Владелец: '),instruction:tr('Запомнить технический номер устройства.')},
 'magic-permit':{field:'permit',prefix:tr('РМ-'),title:tr('Номер разрешения на магическую деятельность'),prompt:tr('Укажите номер разрешения на магическую деятельность: '),objective:tr('Найти разрешение на магическую деятельность. Владелец: '),instruction:tr('Запомнить номер разрешения.')}
};
function makeTask(kind,source){
 const person=source.person,t=taskTypes[kind];
 return {kind,source,person,prefix:t.prefix,digits:person[t.field],title:t.title,label:tr('Введите только четыре цифры после ')+t.prefix,prompt:t.prompt+person.name+'.',objective:t.objective+person.name+'. '+t.instruction};
}
function buildTaskPool(){
 const tasks=[];
 for(const r of records){
   if(r.type==='envelope'){
     if(r.entry.subject==='crystals')tasks.push(makeTask('letter-crystal',r));
     continue;
   }
   const kinds=r.type==='folder'?r.pages.map(p=>p.kind):[r.entry.kind];
   if(kinds.includes('crystals'))tasks.push(makeTask('crystal-folder',r));
   if(kinds.includes('people'))tasks.push(makeTask('personal-folder',r));
   if(kinds.includes('devices'))tasks.push(makeTask('technical-device',r));
   if(kinds.includes('permits'))tasks.push(makeTask('magic-permit',r));
 }
 return tasks;
}
function chooseTask(){
 const all=buildTaskPool(),available=Object.keys(taskTypes).filter(k=>all.some(t=>t.kind===k));
 const kind=available[randInt(0,available.length-1)],candidates=all.filter(t=>t.kind===kind);
 return candidates[randInt(0,candidates.length-1)];
}
function applyTaskText(){
  if(!task) return;
  $('objective').textContent=task.objective;
  $('verifyTitle').textContent=task.title;
  $('verifyPrompt').textContent=task.prompt;
  $('verifyLabel').textContent=task.label;
  $('codePrefix').textContent=task.prefix;
}
function newRound(){
  flipping=null;leafCache.clear();
  scene.style.visibility='visible';vision.style.visibility='visible';$('lighting').hidden=false;
  const names=shuffle(pool), used=new Set();
  records=slotDefs.map((slot,idx)=>{ const p=createPerson(names[idx],used,idx); return slot.type==='folder'?createFolderRecord(slot,p):slot.type==='envelope'?createEnvelopeRecord(slot,p):createDocRecord(slot,p); });
  task=chooseTask(); targetSource=task.source; target=task.person;
  selected=-1; current=-1; page=0; mode='desk'; completed=false; clearSight=false;
  lens={x:W*.51,y:H*.52};
  $('archive').classList.remove('clear-sight'); $('clearSight').setAttribute('aria-pressed','false'); $('clearSight').textContent=tr('Прозреть');
  $('verification').hidden=true; $('controls').hidden=false; $('code').value=''; resetVerification();
  $('restart').hidden=true; $('finish').hidden=true;
  applyTaskText();
  updateUI(); rebuild();
}

// Only ink is added to the existing painted slips; no rectangular overlays, no extra clips.
function drawName(record){const {x,y,w,a}=record.slot;g.save();g.translate(x,y);g.rotate(a*Math.PI/180);g.globalCompositeOperation='multiply';g.globalAlpha=.88;
 const prefix=record.type==='envelope'?tr('Для: '):'';fitText(prefix+record.name,0,0,record.type==='envelope'?11.8:12.6,w-5,'#40281a','center',record.type==='envelope'?'Georgia':'Georgia');g.restore();}
function codeOf(r,kind){return (kind==='crystals'?tr('РК-')+r.id:kind==='devices'?tr('МУ-')+r.device:kind==='people'?tr('Л-')+r.personal:tr('РМ-')+r.permit);}
function drawVisible(record){const {x,y,w,a}=record.slot,r=record.person,kind=record.entry.kind;g.save();g.translate(x,y);g.rotate(a*Math.PI/180);g.globalCompositeOperation='multiply';g.globalAlpha=.89;
 const sub={crystals:[tr('о регистрации'),tr('магического кристалла')],devices:[tr('магического'),tr('устройства')],people:[tr('Регистрационная'),tr('карточка лица')],permits:[tr('на магическую'),tr('деятельность')]}[kind];
 fitText(r.name,0,0,13,w,'#41281b');fitText(titles[kind][0],0,18,11,w,'#523826');
 sub.forEach((v,i)=>fitText(v,0,31+i*12,10.5,w,'#523826'));
 fitText((lang==='ru'?'№ ':lang==='es'?'N.º ':'No. ')+codeOf(r,kind),0,59,14,w,'#422819');
 const rows=looseRows(record.entry).slice(1);rows.forEach(([label,value],i)=>{fitText(label+': '+value,0,75+i*12,9.3,w,'#523826');});g.restore();}
function looseRows(entry){
  const r=entry.r, kind=entry.kind;
  if(kind==='crystals') return [[tr('Владелец'),r.name],[tr('Вид'),r.type],[tr('Происхождение'),tr('Синтетический')],[tr('Назначение'),tr('Личное')],[tr('Статус'),tr('Действителен')]];
  if(kind==='people') return [[tr('ФИО'),r.name],[tr('Категория'),r.category],[tr('Прикрепление'),r.dept],[tr('Допуск'),'II'],[tr('Статус'),tr('Действует')]];
  if(kind==='permits') return [[tr('Владелец'),r.name],[tr('Вид разрешения'),r.permitKind],[tr('Допуск'),'II'],[tr('Назначение'),tr('Магматериалы')],[tr('Статус'),tr('Действует')]];
  if(kind==='devices') return [[tr('Владелец'),r.name],[tr('Устройство'),r.deviceName],[tr('Допуск'),'II'],[tr('Назначение'),tr('Служебное')],[tr('Статус'),tr('Действует')]];
  return [[tr('Кому'),r.name],[tr('Отдел'),tr('ОРиЛМ')],[tr('Ссылка'),tr('кристалл № РК-')+r.id],[tr('Статус'),tr('передать в архив')],[tr('Пометка'),tr('личное дело')]];
}

function drawDesk(){g.drawImage(art.desk,0,0,W,H);records.forEach(r=>r.type==='visible'?drawVisible(r):drawName(r));}
function currentEntry(){ const rec=records[current]; if(!rec) return null; if(rec.type==='folder') return rec.pages[page]; return rec.entry; }

function entryRows(entry){ return looseRows(entry); }

// A clean leather spread uses the original painted right cover on both sides.
function drawEmptyFolder(){
 const im=art.folder,mid=im.width/2,edge=mid-24;
 g.save();g.shadowColor='#080504dc';g.shadowBlur=24;g.shadowOffsetY=12;
 g.drawImage(im,edge,0,im.width-edge,im.height,FX+FW*edge/im.width,FY,FW*(im.width-edge)/im.width,FH);
 g.translate(FX+FW,FY);g.scale(-1,1);
 g.drawImage(im,mid+24,0,im.width-mid-24,im.height,FW*(mid+24)/im.width,0,FW*(im.width-mid-24)/im.width,FH);
 g.restore();
}
// A leaf owns one texture for both faces. Back coordinates are kept in front-space
// so projection and the final mirrored resting position are exactly the same.
function paperSize(entry){const im=art['paper'+(entry.paper??entry.r.paper)];return {w:675.8*im.width/im.height,h:675.8};}
function leaf(entry,back=false){
 const paper=entry.paper??entry.r.paper,key=entry.r.name+'|'+entry.kind+'|'+paper+'|'+back;
 if(leafCache.has(key))return leafCache.get(key);
 const {w,h}=paperSize(entry),c=document.createElement('canvas');c.height=1380;c.width=Math.round(c.height*w/h);
 const old=g;g=c.getContext('2d');const scale=c.height/h;g.setTransform(scale,0,0,scale,c.width/2,c.height/2);
 if(back)drawPaperTexture(art['paper'+paper],-w/2,-h/2,w,h);else drawDocument(entry,false,true);
 g=old;leafCache.set(key,c);return c;
}
function leafBox(entry){const {w,h}=paperSize(entry);const width=PH*w/h;return {w:width,h:PH,right:RIGHT+(PW-width)/2,left:W-RIGHT-(PW+width)/2};}
function layLeaf(entry,back,x,y){const box=leafBox(entry),xx=x+(PW-box.w)/2;g.save();g.shadowColor='#160b07a0';g.shadowBlur=6;g.shadowOffsetY=3;
 if(back){g.translate(xx+box.w,y);g.scale(-1,1);g.drawImage(leaf(entry,true),0,0,box.w,box.h);}else g.drawImage(leaf(entry,false),xx,y,box.w,box.h);g.restore();}
function drawFolderSpread(rec){
 drawEmptyFolder();
 const leftCount=flipping?Math.min(flipping.from,flipping.to):page;
 const rightPage=flipping?Math.max(flipping.from,flipping.to):page;
 // Only real remaining documents on the right, and the turned backs on the left.
 for(let i=0;i<leftCount;i++)layLeaf(rec.pages[i],true,LEFT-(leftCount-1-i)*3,PY+(leftCount-1-i)*3);
 for(let i=rec.pages.length-1;i>=rightPage;i--)layLeaf(rec.pages[i],false,RIGHT+(i-rightPage)*4,PY+(i-rightPage)*4);
}
function drawInspect(){
 const rec=records[current],entry=currentEntry();
 drawDesk();g.fillStyle='rgba(18,12,10,.64)';g.fillRect(0,0,W,H);
 if(rec.type==='folder'){drawFolderSpread(rec);return;}
 g.save();g.translate(W/2,H/2+8);g.rotate(-.018);drawDocument(entry,rec.type==='envelope');g.restore();
}
// Registry v0.77: same native paper aspect, curator row, right-aligned contained signature and circular stamp.
const curator={crystals:tr('Тарен Вейл · Инспектор'),devices:tr('Марек Солвин · Куратор'),people:tr('Элиса Ворн · Регистратор'),permits:tr('Освальд Ренн · Старший куратор')};
const stampCodes={crystals:1784,devices:2457,people:3612,permits:4986};
function contain(im,x,y,w,h,right=false){const z=Math.min(w/im.width,h/im.height),iw=im.width*z,ih=im.height*z;g.drawImage(im,x+(right?w-iw:(w-iw)/2),y+(h-ih)/2,iw,ih);}
function seal(kind,x,y,size){const im=art['stamp'+kind];if(!im)return;g.save();g.translate(x+size/2,y+size/2);g.rotate(-10*Math.PI/180);g.globalCompositeOperation='multiply';g.globalAlpha=.94;contain(im,-size/2,-size/2,size,size);const label=({ru:'ККМН',en:'RCMO',es:'CRSM'}[lang]||'ККМН')+'-2 · '+stampCodes[kind];g.globalAlpha=.83;g.fillStyle='#583346';g.font=`bold ${size*25/480}px Georgia`;g.textAlign='center';g.textBaseline='middle';const rad=size*201/480;const widths=Array.from(label,ch=>g.measureText(ch).width+size*1.7/480);let angle=Math.PI/2+widths.reduce((a,b)=>a+b,0)/(2*rad);Array.from(label).forEach((ch,i)=>{angle-=widths[i]/(2*rad);g.save();g.translate(rad*Math.cos(angle),rad*Math.sin(angle));g.rotate(angle-Math.PI/2);g.fillText(ch,0,0);g.restore();angle-=widths[i]/(2*rad)});g.restore();}
function footer(kind,w,h){const im=art['sig'+kind];if(im){g.save();g.globalCompositeOperation='multiply';g.globalAlpha=.88;contain(im,w*.36,568,w*.40,51,true);g.restore();}text((curator[kind]||tr('Куратор'))+tr(' ККМН-2'),w*.08,519.93+7,13.08,'#4b3325');seal(kind,w*.92-122.08,h-25.07-122.08,122.08);}
function drawDocument(entry,isLetter,onLeaf=false){
 const r=entry.r,kind=entry.kind,{w:pw,h:ph}=paperSize(entry),paperId=entry.paper??r.paper,img=art['paper'+paperId];g.save();
 if(!onLeaf){g.scale(690/ph,690/ph);g.shadowColor='#000d';g.shadowBlur=22;g.shadowOffsetY=9;}
 g.translate(-pw/2,-ph/2);drawPaperTexture(img,0,0,pw,ph);g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetY=0;
 if(isLetter){
  for(const y of [ph/3,ph*2/3]){let fold=g.createLinearGradient(0,y-9,0,y+9);fold.addColorStop(0,'#4e2d1000');fold.addColorStop(.43,'#55351428');fold.addColorStop(.49,'#6b452f65');fold.addColorStop(.54,'#fff0c274');fold.addColorStop(1,'#fff0c200');g.fillStyle=fold;g.fillRect(12,y-9,pw-24,18);}
  const orn=art['orn'+paperId];if(orn)g.drawImage(orn,0,0,pw,ph);
  fitText(tr('ОТДЕЛ РЕГИСТРАЦИИ И ЛИЦЕНЗИРОВАНИЯ МАГИИ'),pw/2,108,12,pw*.86,'#60422b');fitText(tr('ИЗВЕЩЕНИЕ'),pw/2,150,30,pw*.86,'#432a1c');fitText(tr('Для: ')+r.name,pw/2,192,22,pw*.86,'#4b3122');
  const crystal=entry.subject==='crystals',code=codeOf(r,entry.subject),lines=[tr('Уведомляем Вас о необходимости'),crystal?tr('пройти повторную регистрацию'):tr('пройти очередную техническую проверку'),crystal?tr('магического кристалла:'):tr('магического устройства:'),(lang==='ru'?'№ ':lang==='es'?'N.º ':'No. ')+code,tr('Просим обратиться в ОРиЛМ'),tr('для обновления регистрационных данных.')];
  lines.forEach((v,i)=>fitText(v,pw*.08,250+i*38,i===3?26:19,pw*.84,'#422b1d','left'));fitText(tr('С уважением, ОРиЛМ · ККМН-2'),pw*.08,525,16,pw*.84,'#62432e','left');
  seal(crystal?'crystals':'devices',pw*.92-122.08,ph-25.07-122.08,122.08);
 }else{
  const orn=art['orn'+paperId];if(orn)g.drawImage(orn,0,0,pw,ph);
  fitText(tr('КОРОЛЕВСКИЙ КОМИТЕТ МАГИЧЕСКОГО НАДЗОРА'),pw/2,ph*.13+5,9.5,pw*.84,'#63442e');
  fitText(titles[kind][0],pw/2,129,kind==='devices'?23.98:26,pw*.84,'#432a1c');fitText(titles[kind][1],pw/2,163,18.53,pw*.84,'#493122');
  text((lang==='ru'?'№ ':lang==='es'?'N.º ':'No. ')+codeOf(r,kind),pw/2,197,22.89,'#392417','bold Georgia','center');line(pw*.08,216,pw*.92,216,'#89643e88');
  const rows=entryRows(entry),left=pw*.09,right=pw*.91,span=right-left,split=left+span*.39;
  rows.forEach(([a,v],i)=>{const yy=252.88+(i+.5)*248.52/5;fitText(a+':',left,yy,16.35,span*.37,'#61432e','left');fitText(v,split,yy,17.44,span*.61,'#352318','left','bold Georgia');line(left,252.88+(i+1)*248.52/5,right,252.88+(i+1)*248.52/5,'#946d4752');});
  footer(kind,pw,ph);
 }g.restore();
}
// Cache the defocused still scene once. Sliding-window box passes approximate optical blur without CSS recompositing on each drag.
function blurStill(){const ww=soft.width,hh=soft.height;softCtx.drawImage(still,0,0,ww,hh);const im=softCtx.getImageData(0,0,ww,hh),a=im.data,b=new Uint8ClampedArray(a.length);function pass(src,dst,horizontal){const outer=horizontal?hh:ww,inner=horizontal?ww:hh,step=horizontal?4:ww*4,r=3;for(let j=0;j<outer;j++){const base=horizontal?j*ww*4:j*4;for(let c=0;c<3;c++){let sum=0;for(let k=-r;k<=r;k++)sum+=src[base+Math.max(0,k)*step+c];for(let i=0;i<inner;i++){dst[base+i*step+c]=sum/(2*r+1);sum+=src[base+Math.min(inner-1,i+r+1)*step+c]-src[base+Math.max(0,i-r)*step+c];}}}for(let i=3;i<dst.length;i+=4)dst[i]=255;}for(let k=0;k<3;k++){pass(a,b,true);pass(b,a,false);}softCtx.putImageData(im,0,0);}
function rebuild(){
  g.setTransform(S,0,0,S,0,0);g.clearRect(0,0,W,H);
  if(mode==='desk')drawDesk();else drawInspect();
  if(!flipping)pixels=g.getImageData(0,0,W*S,H*S).data;
  stillCtx.drawImage(sharp,0,0,W,H);blurStill();baseDirty=true;
  requestDraw();
}

const LW=400,LH=158,RX=205,RY=81,lensCanvas=document.createElement('canvas'); lensCanvas.width=LW; lensCanvas.height=LH;
const lc=lensCanvas.getContext('2d'), lensImg=lc.createImageData(LW,LH), ld=lensImg.data;
const dxs=new Float32Array(LW*LH), dys=new Float32Array(LW*LH), fringe=new Float32Array(LW*LH);
for(let y=0;y<LH;y++) for(let x=0;x<LW;x++){
  const i=y*LW+x, xx=(x+.5-LW/2)*2*RX/LW, yy=(y+.5-LH/2)*2*RY/LH, rad=(xx/RX)**2+(yy/RY)**2, k=.225+.13*rad;
  dxs[i]=xx*k+.013*yy; dys[i]=yy*k-.012*xx; fringe[i]=Math.max(0,rad-.48)*1.6;
}
const vertices=[[0.996,-0.1453],[0.798,-0.402],[0.6226,-0.9932],[0.4857,-0.9223],[0.2811,-0.6588],[0.0565,-0.5135],[-0.0844,-0.5068],[-0.3156,-0.4223],[-0.6532,0.1723],[-0.9987,0.8345],[-0.7794,0.8818],[-0.6173,0.8142],[-0.4645,0.9493],[-0.3037,0.8615],[-0.1934,0.9899],[0.0179,0.9392],[0.1787,0.7838],[0.3754,0.6892],[0.5203,0.5507],[0.6505,0.4696],[0.8179,0.1149]];
function shardPath(scale=1){ ctx.beginPath(); vertices.forEach(([x,y],i)=>{const xx=lens.x+x*RX*scale, yy=lens.y+y*RY*scale; i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);}); ctx.closePath(); }

// A loose sheet rolls over the centre of the folder. Each narrow strip has
// its own projected angle, height and lighting, so the paper bends in flight.
function paintTurn(now){
 const f=flipping;if(!f)return null;
 const raw=Math.min(1,Math.max(0,(now-f.start)/f.duration));
 if(raw>=1){page=f.to;flipping=null;turnCanvas.hidden=true;turnCtx.clearRect(TX,TY,TW,TH);updateUI();rebuild();return null;}
 const t0=raw*raw*(3-2*raw),p=f.to>f.from?t0:1-t0;
 const entry=records[current].pages[Math.min(f.from,f.to)],box=leafBox(entry),width=box.w,front=leaf(entry,false),back=leaf(entry,true),c=turnCtx;
 const baseAngle=Math.PI*p,curve=Math.sin(baseAngle),hinge=box.right+(box.left+width-box.right)*p;
 c.setTransform(1,0,0,1,-TX,-TY);c.clearRect(TX,TY,TW,TH);
 // The lifted page casts a soft shadow on the paper beneath it.
 c.save();c.globalAlpha=.16*curve;const shadowLeft=Math.min(hinge,hinge+width*Math.cos(baseAngle))-18,shadowWidth=Math.max(36,Math.abs(width*Math.cos(baseAngle))+36);const shade=c.createLinearGradient(shadowLeft,0,shadowLeft+shadowWidth,0);shade.addColorStop(0,'#160c0700');shade.addColorStop(.14,'#160c07');shade.addColorStop(.86,'#160c07');shade.addColorStop(1,'#160c0700');c.fillStyle=shade;c.fillRect(shadowLeft,PY+10,shadowWidth,PH-4);c.restore();
 const strips=32;
 function point(u){const angle=baseAngle+.28*curve*Math.sin(u*Math.PI);const z=u*width*Math.sin(angle);return {x:hinge+u*width*Math.cos(angle),y:PY-z*.12,scale:1+z*.00013,z};}
 const parts=[];for(let i=0;i<strips;i++){const a=point(i/strips),b=point((i+1)/strips);parts.push({i,a,b,z:(a.z+b.z)/2});}
 parts.sort((a,b)=>a.z-b.z);
 for(const {i,a,b} of parts){const dx=b.x-a.x;if(Math.abs(dx)<.1)continue;const face=dx>0?front:back,hh=PH*(a.scale+b.scale)/2,yy=(a.y+b.y)/2-(hh-PH)/2;
  c.save();c.translate(a.x,yy);c.scale(dx<0?-1:1,1);const dw=Math.abs(dx)+.45,sw=face.width/strips;
  c.drawImage(face,i*sw,0,sw,face.height,0,0,dw,hh);
  c.restore();
 }
 return turnCanvas;
}
function render(){
  frame=0; if(!pixels||mode==='verify') return;
  const animated=flipping?paintTurn(performance.now()):null;
  // CSS blur on a separate background canvas works in Safari as well as Chromium.
  // The lens is a transparent foreground canvas; its live sample is never blurred.
  vctx.imageSmoothingEnabled=true;vctx.imageSmoothingQuality='high';
  turnCanvas.hidden=!animated;
  if(baseDirty){vctx.drawImage(clearSight?still:soft,0,0,W,H);if(!clearSight){vctx.fillStyle='rgba(22,12,10,.10)';vctx.fillRect(0,0,W,H);}baseDirty=false;}
  if(lastLens){ctx.clearRect(lastLens.x-RX-30,lastLens.y-RY-30,RX*2+60,RY*2+60);lastLens=null;}ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  if(flipping)requestDraw();
  if(clearSight)return;
  lastLens={...lens};
  ctx.save(); shardPath(); ctx.shadowColor='#060404cc'; ctx.shadowBlur=16; ctx.shadowOffsetY=5; ctx.fillStyle='#171113'; ctx.fill(); ctx.restore();
  const ox=animated?Math.max(0,Math.min(W-240,Math.floor(lens.x)-120)):0,oy=animated?Math.max(0,Math.min(H-160,Math.floor(lens.y)-80)):0;
  // Read just the magnified patch, with the moving sheet over the cached sharp spread.
  if(animated){turnSampleCtx.drawImage(still,ox,oy,240,160,0,0,240,160);turnSampleCtx.drawImage(turnCanvas,TX-ox,TY-oy);}
  const sample=animated?turnSampleCtx.getImageData(0,0,240,160).data:pixels,ss=animated?1:S,sw=animated?240:W*S,maxx=sw-1,maxy=(animated?160:H*S)-1;
  for(let i=0;i<dxs.length;i++){
    const px=Math.max(0,Math.min(maxx-1,(lens.x+dxs[i]-ox)*ss)), py=Math.max(0,Math.min(maxy-1,(lens.y+dys[i]-oy)*ss));
    const ix=px|0, iy=py|0, fx=px-ix, fy=py-iy, p=(iy*sw+ix)*4, q=p+4, z=p+sw*4, u=z+4, j=i*4;
    for(let c=0;c<3;c++){ const a=sample[p+c]*(1-fx)+sample[q+c]*fx, v=sample[z+c]*(1-fx)+sample[u+c]*fx; ld[j+c]=a*(1-fy)+v*fy; }
    if(fringe[i]>.4){ const shift=Math.min(maxx-ix,Math.floor(fringe[i]*ss)); ld[j]=sample[p+shift*4]; ld[j+2]=sample[p-Math.min(ix,shift)*4+2]; }
    ld[j+3]=255;
  }
  lc.putImageData(lensImg,0,0);
  ctx.save(); shardPath(); ctx.clip(); ctx.drawImage(lensCanvas,lens.x-RX,lens.y-RY,RX*2,RY*2); const shine=ctx.createLinearGradient(lens.x-RX,lens.y-RY,lens.x+RX,lens.y+RY); shine.addColorStop(0,'rgba(255,235,200,.20)'); shine.addColorStop(.24,'rgba(220,245,248,.04)'); shine.addColorStop(.65,'rgba(187,218,237,.015)'); shine.addColorStop(1,'rgba(248,221,167,.13)'); ctx.fillStyle=shine; ctx.fillRect(lens.x-RX,lens.y-RY,RX*2,RY*2); ctx.restore();
  ctx.save(); shardPath(); ctx.clip(); ctx.drawImage(art.shard,lens.x-RX,lens.y-RY,RX*2,RY*2); ctx.restore(); shardPath(); ctx.strokeStyle='#f8e2c4a0'; ctx.lineWidth=1.2; ctx.stroke();
}
function requestDraw(){ if(!frame) frame=requestAnimationFrame(render); }

function pick(x,y){let best=-1,dist=Infinity;records.forEach((r,i)=>{const a=r.slot;if(r.type==='visible')return;const rad=-a.a*Math.PI/180,dx=x-a.x,dy=y-a.y,xx=dx*Math.cos(rad)-dy*Math.sin(rad),yy=dx*Math.sin(rad)+dy*Math.cos(rad);const d=(xx/(a.w*.55))**2+(yy/(a.h*.42))**2;if(Math.abs(xx)<=a.w*.55&&Math.abs(yy)<=a.h*.42&&d<dist){best=i;dist=d;}});return best;}
function selectedRecord(){ return selected>=0?records[selected]:null; }
function actionConfig(rec){if(!rec||rec.type==='visible')return null;return {text:{folder:tr('Открыть папку'),hidden:tr('Осмотреть бланк'),envelope:tr('Изучить конверт')}[rec.type]};}
function lensSource(x,y){const xx=x-lens.x,yy=y-lens.y,rad=(xx/RX)**2+(yy/RY)**2,k=.225+.13*rad;return [lens.x+xx*k+.013*yy,lens.y+yy*k-.012*xx];}
function positionAction(){
 const wrap=$('actionWrap');if(!wrap.classList.contains('shown'))return;
 const img=$('actionArt'),scale=W/Math.max(1,$('archive').clientWidth);
 const half=wrap.offsetWidth*scale/2, extension=img.offsetWidth*scale/3;
 const extraY=Math.max(0,(img.offsetHeight-wrap.offsetHeight)*scale/2), margin=W*.012;
 const center=Math.max(half+extension+margin,Math.min(W-half-margin,lens.x));
 const gap=(clearSight?20:RY+14)+extraY;
 let top=lens.y-gap;const below=top-wrap.offsetHeight*scale-extraY<100;
 if(below)top=Math.min(H-wrap.offsetHeight*scale-extraY-margin,lens.y+gap);
 wrap.style.left=(100*center/W)+'%';wrap.style.top=(100*top/H)+'%';wrap.classList.toggle('below',below);
}
function showAction(act,rec){const wrap=$('actionWrap'),btn=$('openFolder');
 if(!act){wrap.classList.remove('shown');btn.disabled=true;wrap.setAttribute('aria-hidden','true');return;}
 btn.disabled=false;btn.textContent=act.text;wrap.setAttribute('aria-hidden','false');
 if(btn.dataset.type!==rec.type){btn.dataset.type=rec.type;$('actionArt').src='preview-'+rec.type+'101.webp';}
 wrap.classList.add('shown');positionAction();
}
function selectAtLens(){ if(mode!=='desk') return; const next=pick(lens.x,lens.y);if(next!==selected){selected=next;updateUI();}else positionAction(); requestDraw(); }
function move(x,y){ lens.x=Math.max(0,Math.min(W,x)); lens.y=Math.max(0,Math.min(H,y)); if(mode==='desk') selectAtLens(); else requestDraw(); }

function updateUI(){
  $('clearSight').hidden=mode==='verify';$('deskActions').hidden=mode==='verify';$('leave').hidden=mode==='verify';$('exit').disabled=true;
  if(task) $('objective').textContent=task.objective;
  const inspecting=mode==='inspect';
  const rec=selectedRecord();
  $('backDesk').hidden=!inspecting;$('backDesk').textContent=inspecting&&records[current]?.type==='folder'?tr('Закрыть папку'):tr('‹ К столу');$('backDesk').disabled=!!flipping;$('leave').disabled=!!flipping;
  const many=inspecting && records[current] && records[current].type==='folder' && records[current].pages.length>1;
  $('prevPage').hidden=!many; $('nextPage').hidden=!many; $('pageLabel').hidden=!many;
  $('pageLabel').textContent=many?`${page+1}/${records[current].pages.length}`:'';
  $('prevPage').disabled=!!flipping||!many||page===0; $('nextPage').disabled=!!flipping||!many||page>=records[current].pages.length-1;
  const act=!inspecting&&mode==='desk'?actionConfig(rec):null;
  showAction(act,rec);

}
function openEntry(i=selected){ if(mode!=='desk'||i<0||records[i].type==='visible') return; leafCache.clear();deskLens={...lens};current=i; page=0; mode='inspect'; lens={x:records[i].type==='folder'?W*.70:W*.5,y:H*.38}; $('hint').hidden=true; updateUI(); rebuild(); }
function toDesk(){ if(flipping)return;leafCache.clear();scene.style.visibility='visible';vision.style.visibility='visible';$('lighting').hidden=false; mode='desk'; current=-1; page=0;if(deskLens)lens={...deskLens}; selected=pick(lens.x,lens.y); updateUI(); rebuild(); }
function turn(delta){if(flipping||mode!=='inspect')return;const rec=records[current];if(!rec||rec.type!=='folder')return;const n=page+delta;if(n<0||n>=rec.pages.length)return;flipping={from:page,to:n,start:Infinity,duration:matchMedia('(prefers-reduced-motion: reduce)').matches?1:760};updateUI();rebuild();flipping.start=performance.now();requestDraw();}
function hint(s){ clearTimeout(toastTimer); $('hint').textContent=s; $('hint').hidden=false; toastTimer=setTimeout(()=>$('hint').hidden=true,5200); }

// A central crest flash splits into two outward moving rail bursts.
let verdictRAF=0;
const verdictMotion=matchMedia('(prefers-reduced-motion: reduce)');
function stopVerdictFX(){if(verdictRAF)cancelAnimationFrame(verdictRAF);verdictRAF=0;const c=$('verdictTop');if(c){const ctx=c.getContext('2d');ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,c.width,c.height);ctx.restore();}}
function startVerdictFX(ok){
 stopVerdictFX();if(verdictMotion.matches)return;
 const tau=Math.PI*2,color=ok?[193,240,153]:[242,136,102];
 const ratio=Math.min(2,window.devicePixelRatio||1);
 const canvas=$('verdictTop'),rail=canvas.parentElement;
 const r=canvas.getBoundingClientRect(),line=rail.getBoundingClientRect();
 if(r.width<=0||r.height<=0||line.width<=0)return;
 const unit=line.width/208;
 canvas.width=Math.max(1,Math.round(r.width*ratio));canvas.height=Math.max(1,Math.round(r.height*ratio));
 const ctx=canvas.getContext('2d'),w=r.width/unit,h=r.height/unit;ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
 const y=(line.top-r.top+line.height*15.5/32)/unit;
 const cx=(line.left+line.width*.5-r.left)/unit;
 const leftEnd=(line.left-r.left)/unit,rightEnd=(line.right-r.left)/unit;
 function light(ctx,x,y,radius,alpha,color,angle=null){
   if(alpha<.012)return;
   const c=color.join(',');
   ctx.save();ctx.translate(x,y);ctx.globalAlpha=alpha;
   const rr=radius*(angle===null?4.7:6.6);
   const g=ctx.createRadialGradient(0,0,0,0,0,rr);
   g.addColorStop(0,'rgba(255,255,244,1)');g.addColorStop(.12,`rgba(${c},.96)`);g.addColorStop(.32,`rgba(${c},.32)`);g.addColorStop(1,`rgba(${c},0)`);
   ctx.fillStyle=g;ctx.fillRect(-rr,-rr,rr*2,rr*2);
   if(angle!==null){ctx.rotate(angle);ctx.save();ctx.scale(1,.27);const a=radius*5.2;const beam=ctx.createRadialGradient(0,0,0,0,0,a);beam.addColorStop(0,'rgba(255,255,245,.94)');beam.addColorStop(.19,'rgba(255,248,213,.79)');beam.addColorStop(.48,`rgba(${c},.24)`);beam.addColorStop(1,`rgba(${c},0)`);ctx.fillStyle=beam;ctx.fillRect(-a,-a,a*2,a*2);ctx.restore();}
   ctx.fillStyle='#fffbea';ctx.globalAlpha=alpha*.94;ctx.beginPath();ctx.ellipse(0,0,radius*.60,radius*.43,0,0,tau);ctx.fill();ctx.restore();
 }
 const start=performance.now();
 function trail(x1,x2,fade){
   if(Math.abs(x2-x1)<.05)return;
   for(let k=1;k<=22;k++){
     const v=k/22,alpha=fade*Math.pow(v,2.35)*.82;
     const xa=x1+(x2-x1)*((k-1)/22),xb=x1+(x2-x1)*v;
     ctx.lineCap='round';ctx.strokeStyle=`rgba(${color.join(',')},${alpha*.23})`;ctx.lineWidth=2.9*v;ctx.beginPath();ctx.moveTo(xa,y);ctx.lineTo(xb,y);ctx.stroke();
     ctx.strokeStyle=`rgba(255,242,192,${alpha})`;ctx.lineWidth=.22+.82*v;ctx.stroke();
   }
 }
 function draw(now){
   verdictRAF=0;if($('finalState').hidden||document.hidden||verdictMotion.matches)return;
   const sec=(now-start)/2000;ctx.clearRect(0,0,w,h);
   const period=.98,burst=.62,t=Math.max(0,sec)%period;
   if(t<burst){
     // A compact, unstable discharge at the emblem launches two rail impulses.
     const q=Math.max(0,(t-.025)/(burst-.025));
     const flash=Math.pow(Math.max(0,1-t/.135),2);
     if(flash>.012){
       const strength=1.5; // exactly half the v0.97 central glow scale
       const jitter=.92+.08*Math.sin(t*84);
       light(ctx,cx,y,strength*(1.15+1.55*flash),flash*jitter,color,null);
       light(ctx,cx,y,strength*(.9+1.0*flash),flash*.85,color,0);
       ctx.save();ctx.globalCompositeOperation='lighter';
       const phase=t/.135;
       // Irregular short lightning filaments, tethered to the same central origin.
       for(let j=0;j<7;j++){
         const a=j*tau/7+.29*Math.sin(j*4.8+phase*6);
         const len=(3.5+5*Math.sin(j*2.7+1)**2)*(0.72+.35*phase);
         ctx.beginPath();ctx.moveTo(cx,y);
         for(let k=1;k<=4;k++){
           const f=k/4, bend=Math.sin(j*5.2+k*2.4+phase*7)*1.5*f;
           ctx.lineTo(cx+Math.cos(a)*len*f-Math.sin(a)*bend,y+Math.sin(a)*len*f+Math.cos(a)*bend);
         }
         ctx.strokeStyle=`rgba(${color.join(',')},${flash*.48})`;ctx.lineWidth=1.45;ctx.stroke();
         ctx.strokeStyle=`rgba(255,249,224,${flash*.8})`;ctx.lineWidth=.38;ctx.stroke();
       }
       // A little elliptical shock front expanding out of the flash.
       ctx.beginPath();ctx.ellipse(cx,y,2+phase*11,1+phase*4,0,0,tau);
       ctx.strokeStyle=`rgba(${color.join(',')},${flash*.45})`;ctx.lineWidth=.6;ctx.stroke();ctx.restore();
     }
     const travel=v=>1-Math.pow(1-Math.max(0,Math.min(1,v)),1.48);
     const fade=Math.pow(1-q,1.2);
     for(const end of [leftEnd,rightEnd]){
       const at=v=>cx+(end-cx)*travel(v);
       const x=at(q),tail=at(q-.21);
       if(fade>.012 && t>=.025){
         trail(tail,x,fade);light(ctx,x,y,.75+.48*fade,fade,color,end<cx?Math.PI:0);
         // Short secondary sparks follow the same horizontal rail, not a separate origin.
         for(let j=1;j<=4;j++){
           const v=q-j*.052;if(v<0)continue;
           const f=fade*(.56-j*.09);light(ctx,at(v),y,.27+(4-j)*.08,f,color,end<cx?Math.PI:0);
         }
       }
     }
   }
   verdictRAF=requestAnimationFrame(draw);
 }
 draw(start);
}

function resetVerification(){ stopVerdictFX(); $('verification').classList.remove('verdict-visible'); $('result').textContent=''; $('result').className=''; $('result').hidden=true; $('finalState').hidden=true; $('resultBanner').dataset.state=''; $('resultBannerMain').textContent=''; $('resultBannerSub').textContent=''; $('codeForm').hidden=false; $('returnDesk').hidden=false; $('abandonTask').hidden=false; $('continueBtn').dataset.outcome=''; $('submitCode').textContent=tr('Подтвердить код'); }
function showVerdict(ok){ $('codeForm').hidden=true; $('returnDesk').hidden=true; $('abandonTask').hidden=true; $('finalState').hidden=false; $('resultBanner').dataset.state=ok?'success':'error'; $('resultBannerMain').textContent=ok?tr('УСПЕХ'):tr('НЕ ВЕРНО'); $('resultBannerSub').textContent=ok?tr('Код документа принят'):tr('Номер не совпал'); $('continueBtn').dataset.outcome=ok?'success':'error'; $('submitCode').textContent=ok?tr('Код документа принят'):tr('Номер не совпал'); $('verification').classList.add('verdict-visible'); $('continueBtn').focus({preventScroll:true}); startVerdictFX(ok); }
function verify(){if(flipping)return; mode='verify';$('deskActions').hidden=true;$('leave').hidden=true;showAction(null,null); $('clearSight').hidden=true; scene.style.visibility='hidden';vision.style.visibility='hidden';$('lighting').hidden=true; $('controls').hidden=true; $('hint').hidden=true; $('verification').hidden=false; $('code').value=''; resetVerification(); applyTaskText(); $('code').focus(); }
function close(){ stopVerdictFX(); if(window.parent!==window) window.parent.postMessage('algar-archive-close-v1',location.origin); else location.href='../../index.html'; }
function position(e){ const r=scene.getBoundingClientRect(); return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]; }
function insideShard(x,y){ let px=(x-lens.x)/RX, py=(y-lens.y)/RY, hit=false; for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){ const [a,b]=vertices[i], [c,d]=vertices[j]; if((b>py)!==(d>py)&&px<(c-a)*(py-b)/(d-b)+a) hit=!hit; } return hit; }

function grabRegion(x,y){return Math.abs(x-lens.x)<=RX+24&&Math.abs(y-lens.y)<=RY+24;}
scene.addEventListener('pointerdown',e=>{if(!ready||mode==='verify'||pointer!==null)return;pointer=e.pointerId;const [x,y]=position(e);downX=x;downY=y;dragged=false;startedOnGlass=!clearSight&&grabRegion(x,y);grabX=x-lens.x;grabY=y-lens.y; if(clearSight)move(x,y);scene.setPointerCapture(e.pointerId);scene.focus({preventScroll:true});});
scene.addEventListener('pointermove',e=>{if(!ready||mode==='verify')return;const [x,y]=position(e);if(pointer===e.pointerId){if(Math.hypot(x-downX,y-downY)>12)dragged=true;if(dragged||clearSight)move(clearSight?x:x-grabX,clearSight?y:y-grabY);}else if(clearSight&&pointer===null&&e.pointerType==='mouse')move(x,y);});
scene.addEventListener('pointerup',e=>{if(pointer!==e.pointerId)return;const [x,y]=position(e),tap=!dragged&&Math.hypot(x-downX,y-downY)<12;let hit=-1;if(tap){if(clearSight){move(x,y);if(mode==='desk')hit=pick(x,y);}else if(startedOnGlass){if(mode==='desk'&&insideShard(x,y))hit=pick(...lensSource(x,y));}else move(x,y);}else move(clearSight?x:x-grabX,clearSight?y:y-grabY);pointer=null;if(scene.hasPointerCapture(e.pointerId))scene.releasePointerCapture(e.pointerId);if(hit>=0)openEntry(hit);});
scene.addEventListener('pointercancel',()=>pointer=null); scene.addEventListener('lostpointercapture',()=>pointer=null);
scene.addEventListener('keydown',e=>{ if(!ready||mode==='verify') return; const d=e.shiftKey?40:12, steps={ArrowLeft:[-d,0],ArrowRight:[d,0],ArrowUp:[0,-d],ArrowDown:[0,d]}; if(steps[e.key]){ e.preventDefault(); move(lens.x+steps[e.key][0],lens.y+steps[e.key][1]); } else if(e.key==='Enter'){ e.preventDefault(); const rec=selectedRecord(); if(mode==='desk'&&rec) openEntry(selected); } else if(e.key==='Escape'&&mode==='inspect') toDesk(); });

$('clearSight').onclick=()=>{ if(!ready||mode==='verify') return; clearSight=!clearSight;baseDirty=true; $('archive').classList.toggle('clear-sight',clearSight); $('clearSight').setAttribute('aria-pressed',String(clearSight)); $('clearSight').textContent=clearSight?tr('Вернуть размытие'):tr('Прозреть'); $('hint').hidden=true;positionAction();requestDraw(); };
$('openFolder').onclick=()=>openEntry(); $('backDesk').onclick=toDesk; $('prevPage').onclick=()=>turn(-1); $('nextPage').onclick=()=>turn(1); $('leave').onclick=verify; $('deskMenu').onclick=close; $('abandonTask').onclick=close; $('finish').onclick=close; $('restart').onclick=newRound; $('returnDesk').onclick=()=>{ $('verification').hidden=true; $('controls').hidden=false; resetVerification(); toDesk(); }; $('continueBtn').onclick=()=>{ const ok=$('continueBtn').dataset.outcome==='success'; if(ok){ close(); } else { resetVerification(); $('code').value=''; $('code').focus(); } };
$('help').onclick=()=>{clearTimeout(toastTimer);$('hint').hidden=true;if(!$('helpDialog').open){$('helpDialog').showModal();$('helpClose').focus();}};
$('helpClose').onclick=()=>$('helpDialog').close();
$('helpDialog').addEventListener('close',()=>{$('help').focus({preventScroll:true});});
$('code').addEventListener('input',()=>{ $('code').value=$('code').value.replace(/\D/g,'').slice(0,4); });
function syncVerdictFX(){if($('finalState').hidden||document.hidden||verdictMotion.matches){stopVerdictFX();return;}startVerdictFX($('resultBanner').dataset.state==='success');}
document.addEventListener('visibilitychange',syncVerdictFX);
if(verdictMotion.addEventListener)verdictMotion.addEventListener('change',syncVerdictFX);
window.addEventListener('resize',()=>{if(!$('finalState').hidden&&!document.hidden)syncVerdictFX();});
$('verification').addEventListener('keydown',e=>{if(!$('finalState').hidden&&['Enter',' ','Escape'].includes(e.key)){e.preventDefault();if(!e.repeat)$('continueBtn').click();}});
$('codeForm').onsubmit=e=>{ e.preventDefault(); if(completed||mode!=='verify') return; const answer=(task&&task.digits)||target.id; if($('code').value===answer){ completed=true; showVerdict(true); } else { showVerdict(false); } };

(async()=>{ try{
  await Promise.all([
    load('desk','desk83.webp'), load('shard','shard79.png'),load('folder','open-folder85.webp'),
    ...Array.from({length:5},(_,i)=>load('paper'+(i+5),`../../assets/registry/paper71/paper-0${i+5}.webp`)),
    ...Array.from({length:5},(_,i)=>load('orn'+(i+5),`../../assets/registry/paper71/ornament-0${i+5}.svg`).catch(()=>{})),
    ...['people','crystals','permits','devices'].flatMap(k=>[
      load('sig'+k,`../../assets/registry/design/ink76-${k==='devices'?'artifacts':k}.png`).catch(()=>{}),
      load('stamp'+k,`../../assets/registry/stamps77/${k==='devices'?'artifacts':k}.png`).catch(()=>{})
    ])
  ]);
  ready=true; $('clearSight').disabled=false; newRound(); $('loading').hidden=true; hint(tr('Возьмите осколок за край и отыщите нужное дело среди папок, бланков и конвертов.'));
 } catch(err){ $('loading').textContent=tr('Не удалось загрузить ресурсы архива.'); console.error(err); }})();
})();
