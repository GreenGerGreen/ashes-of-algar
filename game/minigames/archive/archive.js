(()=>{'use strict';
const W=1648,H=928,S=2;
const $=id=>document.getElementById(id);
const scene=$('scene'),ctx=scene.getContext('2d',{alpha:false});
const sharp=document.createElement('canvas'),blurred=document.createElement('canvas'),tiny=document.createElement('canvas');
sharp.width=W*S; sharp.height=H*S; blurred.width=W; blurred.height=H; tiny.width=W/2; tiny.height=H/2;
const g=sharp.getContext('2d',{willReadFrequently:true}), b=blurred.getContext('2d'), t=tiny.getContext('2d');
const art={};

const slotDefs=[
  {x:184,y:235,w:118,h:42,a:-10,type:'folder'},
  {x:368,y:325,w:112,h:40,a:-8,type:'document',loose:true,full:true,side:'left'},
  {x:602,y:212,w:116,h:38,a:-15,type:'document',loose:true,side:'top'},
  {x:934,y:207,w:120,h:42,a:-15,type:'folder'},
  {x:1160,y:136,w:116,h:40,a:1,type:'document',loose:true,full:true,side:'right'},
  {x:1469,y:264,w:118,h:42,a:-8,type:'folder'},
  {x:1270,y:312,w:126,h:46,a:13,type:'envelope',loose:true,side:'right'},
  {x:381,y:456,w:123,h:44,a:-15,type:'folder'},
  {x:672,y:424,w:126,h:44,a:-18,type:'document',loose:true,side:'top'},
  {x:888,y:392,w:118,h:42,a:-13,type:'folder'},
  {x:1279,y:499,w:126,h:46,a:12,type:'document',loose:true,full:true,side:'bottom'},
  {x:829,y:564,w:120,h:44,a:-17,type:'document',loose:true,side:'right'},
  {x:613,y:646,w:126,h:44,a:-17,type:'folder'},
  {x:283,y:720,w:126,h:44,a:-21,type:'folder'},
  {x:1191,y:711,w:124,h:44,a:-6,type:'document',loose:true,side:'left'},
  {x:894,y:803,w:122,h:44,a:11,type:'folder'},
  {x:1417,y:706,w:132,h:54,a:-20,type:'envelope',loose:true,full:true,side:'right'},
  {x:1524,y:410,w:122,h:52,a:20,type:'envelope',loose:true,side:'left'},
  {x:102,y:534,w:118,h:42,a:-10,type:'folder'},
  {x:247,y:833,w:130,h:50,a:-11,type:'envelope',loose:true,full:true,side:'bottom'},
  {x:1090,y:558,w:116,h:42,a:9,type:'document',loose:true,full:true,side:'top'},
  {x:710,y:113,w:124,h:50,a:6,type:'envelope',loose:true,side:'top'}
];

const pool=['Арвин Талер','Невира Холст','Тален Ривар','Острина Дейр','Валис Норвен','Серина Корвел','Лорен Кайст','Мирена Вестор','Фарен Солвер','Элвира Нейст','Дален Тиррос','Ренна Вальт','Истар Левен','Верена Сарвель','Кайлар Торм','Эврен Дорвал','Малена Кердис','Ровен Селтис','Нарис Вейл','Терис Фаллен','Салвена Ордал','Мерик Кальвен','Калир Венн','Дэрина Ларвес','Сарвен Ольт','Тевира Ренс','Эрлан Моррис','Ариена Норрис','Феллар Тарвен','Велин Доркас','Эйра Торвел','Рован Селтис','Илвен Раст','Мелара Сорн','Варен Кальт','Ливена Рейст','Тарен Фолвис','Норин Далест','Давен Вейр','Керина Алвис','Гален Ровест','Лея Тарвис','Элвар Нест','Марион Дорн','Савир Релст','Кайра Норст','Рианель Корсис','Тарис Вейн','Элмарис Росвен','Риванна Мейрвен','Велсина Браск'];
const types=['Линкор','Вокалан','Инфокор','Велкор','Астелан','Резонар','Нексор','Орикон','Эхорон'];
const pageKinds=['devices','people','crystals','permits'];
const titles={
  devices:['ТЕХНИЧЕСКИЙ ПАСПОРТ','магического устройства','МУ-'],
  people:['ЛИЧНОЕ ДЕЛО','Регистрационная карточка лица','Л-'],
  crystals:['СВИДЕТЕЛЬСТВО','о регистрации магического кристалла','РК-'],
  permits:['РАЗРЕШЕНИЕ','на магическое использование','РМ-'],
  letter:['СЛУЖЕБНОЕ ПИСЬМО','архивная сопроводительная записка','АР-']
};

let records=[],target=null,selected=-1,current=-1,page=0,mode='desk',pixels=null,frame=0,toastTimer=0,ready=false,completed=false,clearSight=false;
let lens={x:W*.52,y:H*.53};
let pointer=null,grabX=0,grabY=0,downX=0,downY=0;

function load(key,url){return new Promise((resolve,reject)=>{const im=new Image(); im.onload=()=>{art[key]=im; resolve();}; im.onerror=()=>reject(new Error(url)); im.src=url;});}
function shuffle(a){a=a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]];} return a;}
function randInt(min,max){return Math.floor(Math.random()*(max-min+1))+min;}
function number(used){let n; do n=String(randInt(1000,9999)); while(used.has(n)); used.add(n); return n;}
function fitText(s,x,y,size,max,color,align='center',font='Georgia'){g.font=`${size}px ${font}`; const z=Math.min(size,size*max/Math.max(1,g.measureText(s).width)); g.font=`${z}px ${font}`; g.textAlign=align; g.textBaseline='middle'; g.fillStyle=color; g.fillText(s,x,y);}
function text(s,x,y,size,color='#302016',font='Georgia',align='left'){g.font=`${size}px ${font}`; g.textAlign=align; g.textBaseline='middle'; g.fillStyle=color; g.fillText(s,x,y);}
function line(x1,y1,x2,y2,color,width=1){g.strokeStyle=color; g.lineWidth=width; g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke();}
function drawPaperTexture(img,x,y,w,h){ if(img) g.drawImage(img,0,0,img.width,img.height,x,y,w,h); else {g.fillStyle='#cfb087'; g.fillRect(x,y,w,h);} }

function createPerson(name,used,idx){
  return {
    name,
    id:number(used),
    personal:number(used),
    permit:number(used),
    device:number(used),
    type:types[randInt(0,types.length-1)],
    paper:5+(idx%5),
    category:['Гражданское лицо','Лицензированный мастер','Временный допуск','Складской куратор'][idx%4],
    dept:['Алгар','ККМН-2','Алгар · мастерские','ККМН-2 · приёмная'][idx%4],
    deviceName:['Кристальный фонарь','Резонатор','Эхостат','Генорезонатор','Архивный сканер'][idx%5],
    permitKind:['Материалы','Служебный доступ','Личный допуск','Архивное разрешение'][idx%4]
  };
}

function createFolderRecord(slot,p){ return {slot,type:'folder',name:p.name,person:p,pages:pageKinds.map(kind=>({r:p,kind}))}; }
function createDocRecord(slot,p){ const kinds=['crystals','people','devices','permits']; return {slot,type:'document',name:p.name,person:p,entry:{r:p,kind:kinds[randInt(0,kinds.length-1)]}}; }
function createEnvelopeRecord(slot,p){ return {slot,type:'envelope',name:p.name,person:p,entry:{r:p,kind:'letter'}}; }

function newRound(){
  scene.style.visibility='visible';
  const names=shuffle(pool), used=new Set();
  records=slotDefs.map((slot,idx)=>{ const p=createPerson(names[idx],used,idx); return slot.type==='folder'?createFolderRecord(slot,p):slot.type==='document'?createDocRecord(slot,p):createEnvelopeRecord(slot,p); });
  target=records[randInt(0,records.length-1)].person;
  selected=-1; current=-1; page=0; mode='desk'; completed=false; clearSight=false;
  lens={x:W*.51,y:H*.52};
  $('archive').classList.remove('clear-sight'); $('clearSight').setAttribute('aria-pressed','false'); $('clearSight').textContent='Прозреть';
  $('verification').hidden=true; $('controls').hidden=false; $('code').value=''; $('result').textContent=''; $('result').className='';
  $('restart').hidden=true; $('finish').hidden=true; $('codeForm').hidden=false; $('returnDesk').hidden=false;
  updateUI(); rebuild();
}

function shortLabel(name){ const [a,b='']=name.split(' '); return `${a} ${b ? b[0]+'.' : ''}`.trim(); }

function drawFolderNote(record){
  const {x,y,w,h,a}=record.slot;
  const name=shortLabel(record.name).split(' ');
  g.save(); g.translate(x,y-4); g.rotate(a*Math.PI/180);
  const nw=w+12, nh=h+8;
  g.shadowColor='#120a08a8'; g.shadowBlur=4; g.shadowOffsetY=3;
  g.fillStyle='#d6c39f';
  g.beginPath(); g.moveTo(-nw/2+2,-nh/2+1); g.lineTo(nw/2-3,-nh/2); g.lineTo(nw/2,nh/2-1); g.lineTo(-nw/2,nh/2); g.closePath(); g.fill();
  g.shadowColor='transparent'; g.globalAlpha=.20; g.fillStyle='#9f6f45'; g.fillRect(-nw/2,-nh/2,nw,nh); g.globalAlpha=1;
  g.strokeStyle='#7d5938'; g.lineWidth=.65; g.strokeRect(-nw/2,-nh/2,nw,nh);
  if(name.length>1){ fitText(name[0],0,-5,11.8,nw-14,'#3b271b'); fitText(name[1],0,7,12.5,nw-14,'#3b271b'); } else fitText(record.name,0,1,12.5,nw-14,'#3b271b');
  const cx=(Math.sin(x*.01)>0?1:-1)*nw*.24, cy=-nh/2-5;
  g.save(); g.translate(cx,cy); g.rotate((Math.cos(y*.01))*0.17); g.lineCap='round'; g.lineJoin='round';
  g.beginPath(); g.moveTo(2,16); g.lineTo(2,3); g.quadraticCurveTo(2,-3,-3,-3); g.quadraticCurveTo(-8,-3,-8,3); g.lineTo(-8,17); g.quadraticCurveTo(-8,22,-3,22); g.quadraticCurveTo(1,22,1,16); g.lineTo(1,5);
  g.strokeStyle='#21160d'; g.lineWidth=2.7; g.stroke(); g.strokeStyle='#b9a17c'; g.lineWidth=1.25; g.stroke();
  g.restore(); g.restore();
}

function looseRows(entry){
  const r=entry.r, kind=entry.kind;
  if(kind==='crystals') return [['Владелец',r.name],['Вид',r.type],['Происхождение','Синтетический'],['Назначение','Личное'],['Статус','Действителен']];
  if(kind==='people') return [['ФИО',r.name],['Категория',r.category],['Прикрепление',r.dept],['Допуск','II'],['Статус','Действует']];
  if(kind==='permits') return [['Владелец',r.name],['Вид разрешения',r.permitKind],['Допуск','II'],['Назначение','Магматериалы'],['Статус','Действует']];
  if(kind==='devices') return [['Владелец',r.name],['Устройство',r.deviceName],['Допуск','II'],['Назначение','Служебное'],['Статус','Действует']];
  return [['Кому',r.name],['Отдел','ОРиЛМ'],['Ссылка','кристалл № РК-'+r.id],['Статус','передать в архив'],['Пометка','личное дело']];
}

function drawLooseDocument(record){
  const {x,y,w,h,a,side='right',full=false}=record.slot;
  const entry=record.entry, r=entry.r, img=art['paper'+r.paper], pw=w*1.78, ph=h*3.48;
  g.save(); g.translate(x,y+(full?8:18)); g.rotate(a*Math.PI/180);
  g.shadowColor='#100906b8'; g.shadowBlur=8; g.shadowOffsetY=3;
  if(full){
    drawPaperTexture(img,-pw/2,-ph/2,pw,ph); g.shadowColor='transparent';
    g.globalCompositeOperation='multiply'; g.fillStyle='rgba(117,73,35,.10)'; g.fillRect(-pw/2,-ph/2,pw,ph); g.globalCompositeOperation='source-over';
    const orn=art['orn'+r.paper]; if(orn) g.drawImage(orn,-pw/2,-ph/2,pw,ph);
    fitText(titles[entry.kind][0],0,-ph*.27,8.8,pw*.82,'#5c4030');
    fitText(r.name,0,-ph*.12,9,pw*.78,'#3d281c');
    line(-pw*.32,-ph*.03,pw*.32,-ph*.03,'#7e5f4280',.8);
    const code = entry.kind==='crystals'?r.id:entry.kind==='people'?r.personal:entry.kind==='permits'?r.permit:entry.kind==='devices'?r.device:'AR-'+r.id;
    fitText('№ '+(entry.kind==='letter'?'АР-':titles[entry.kind][2])+code,0,ph*.08,8.5,pw*.80,'#4d3325');
    for(let i=0;i<3;i++) line(-pw*.35,ph*.19+i*ph*.10,pw*.35,ph*.19+i*ph*.10,'#7a593d55',.7);
  } else {
    g.save();
    const visible=side==='left'||side==='right'?pw*.45:ph*.31;
    if(side==='right') g.rect(pw*.04,-ph/2,visible,ph);
    else if(side==='left') g.rect(-pw*.49,-ph/2,visible,ph);
    else if(side==='top') g.rect(-pw/2,-ph*.52,pw,visible);
    else g.rect(-pw/2,ph*.13,pw,visible);
    g.clip();
    let ox=0,oy=0; if(side==='right') ox=-pw*.22; else if(side==='left') ox=pw*.22; else if(side==='top') oy=ph*.22; else oy=-ph*.22;
    drawPaperTexture(img,-pw/2+ox,-ph/2+oy,pw,ph);
    const orn=art['orn'+r.paper]; if(orn) g.drawImage(orn,-pw/2+ox,-ph/2+oy,pw,ph);
    g.globalCompositeOperation='multiply'; g.fillStyle='rgba(117,73,35,.12)'; g.fillRect(-pw/2,-ph/2,pw,ph); g.globalCompositeOperation='source-over';
    if(side==='top'||side==='bottom'){
      fitText(r.name,0,(side==='top'?-ph*.39:ph*.25)+oy,8.6,pw*.73,'#3d281c');
      line(-pw*.28,(side==='top'?-ph*.30:ph*.33)+oy,pw*.28,(side==='top'?-ph*.30:ph*.33)+oy,'#7e5f4280',.75);
    } else {
      fitText(shortLabel(r.name),(side==='right'?pw*.20:-pw*.20)+ox,-ph*.11,8.6,pw*.45,'#3d281c');
      line((side==='right'?pw*.08:-pw*.35)+ox,-ph*.02,(side==='right'?pw*.35:-pw*.08)+ox,-ph*.02,'#7e5f4280',.75);
    }
    g.restore(); g.shadowColor='transparent';
  }
  g.restore();
}

function drawEnvelope(record){
  const {x,y,w,h,a,side='right',full=false}=record.slot;
  const r=record.person; const ew=w*1.78, eh=h*1.24;
  g.save(); g.translate(x,y+(full?8:18)); g.rotate(a*Math.PI/180);
  g.shadowColor='#100906b8'; g.shadowBlur=8; g.shadowOffsetY=3;
  const drawMain=(ox=0,oy=0)=>{
    g.fillStyle='#cbb292'; g.beginPath(); g.moveTo(-ew/2+6+ox,-eh/2+3+oy); g.lineTo(ew/2-4+ox,-eh/2+1+oy); g.lineTo(ew/2+ox,eh/2-2+oy); g.lineTo(-ew/2+ox,eh/2+oy); g.closePath(); g.fill();
    g.strokeStyle='#7b5a3f'; g.lineWidth=1; g.stroke();
    g.beginPath(); g.moveTo(-ew/2+10+ox,-eh/2+6+oy); g.lineTo(0+ox,eh/2-8+oy); g.lineTo(ew/2-8+ox,-eh/2+6+oy); g.strokeStyle='#8c6848'; g.lineWidth=1; g.stroke();
    g.globalAlpha=.22; g.fillStyle='#91653e'; g.fillRect(-ew/2+ox,-eh/2+oy,ew,eh); g.globalAlpha=1;
    const labelW=ew*.46,labelH=eh*.34, lx=full?0:(side==='right'?ew*.18:side==='left'?-ew*.18:0), ly=full?0:(side==='top'?-eh*.07:side==='bottom'?eh*.07:0);
    g.fillStyle='#d8c4a3'; g.fillRect(lx-labelW/2+ox,ly-labelH/2+oy,labelW,labelH); g.strokeStyle='#866447'; g.lineWidth=.9; g.strokeRect(lx-labelW/2+ox,ly-labelH/2+oy,labelW,labelH);
    fitText(shortLabel(r.name),lx+ox,ly+oy,8.8,labelW-10,'#3d281c');
    g.save(); g.translate(lx+labelW*.40+ox,ly-labelH*.55+oy); g.rotate(.08); g.lineCap='round'; g.lineJoin='round';
    g.beginPath(); g.moveTo(1,12); g.lineTo(1,2); g.quadraticCurveTo(1,-2,-3,-2); g.quadraticCurveTo(-7,-2,-7,2); g.lineTo(-7,12); g.quadraticCurveTo(-7,16,-3,16); g.quadraticCurveTo(1,16,1,12); g.lineTo(1,5);
    g.strokeStyle='#21160d'; g.lineWidth=2.4; g.stroke(); g.strokeStyle='#b8a07c'; g.lineWidth=1.1; g.stroke(); g.restore();
    const sx=full?0:ew*.12, sy=eh*.2; g.fillStyle='#7b2f28'; g.beginPath(); g.arc(sx+ox,sy+oy,8.5,0,Math.PI*2); g.fill(); g.strokeStyle='#d5ac68'; g.lineWidth=.7; g.stroke();
  };
  if(full){ drawMain(); }
  else {
    g.save();
    const visible=side==='left'||side==='right'?ew*.47:eh*.66;
    if(side==='right') g.rect(ew*.04,-eh/2,visible,eh); else if(side==='left') g.rect(-ew*.50,-eh/2,visible,eh); else if(side==='top') g.rect(-ew/2,-eh*.50,ew,visible); else g.rect(-ew/2,0,ew,visible);
    g.clip(); let ox=0,oy=0; if(side==='right') ox=-ew*.20; else if(side==='left') ox=ew*.20; else if(side==='top') oy=eh*.18; else oy=-eh*.12; drawMain(ox,oy); g.restore();
  }
  g.shadowColor='transparent'; g.restore();
}

function drawDesk(){
  g.drawImage(art.desk,0,0,W,H);
  records.forEach(r=>{ if(r.slot.loose && !r.slot.full && r.type==='document') drawLooseDocument(r); });
  records.forEach(r=>{ if(r.slot.loose && !r.slot.full && r.type==='envelope') drawEnvelope(r); });
  records.forEach(r=>{ if(r.type==='folder') drawFolderNote(r); });
  records.forEach(r=>{ if(r.slot.loose && r.slot.full && r.type==='document') drawLooseDocument(r); });
  records.forEach(r=>{ if(r.slot.loose && r.slot.full && r.type==='envelope') drawEnvelope(r); });
}

function currentEntry(){ const rec=records[current]; if(!rec) return null; if(rec.type==='folder') return rec.pages[page]; return rec.entry; }

function entryRows(entry){ return looseRows(entry); }

function drawInspect(){
  const rec=records[current], entry=currentEntry(), r=entry.r, kind=entry.kind;
  g.drawImage(art.desk,0,0,W,H); g.fillStyle='rgba(18,12,10,.64)'; g.fillRect(0,0,W,H);
  g.save(); g.translate(W/2,H/2+8); g.rotate(-.018);
  const pw=520, ph=690, img=art['paper'+r.paper];
  g.shadowColor='#000d'; g.shadowBlur=22; g.shadowOffsetY=9;
  if(rec.type==='envelope'){
    g.fillStyle='#cbb292'; g.fillRect(-pw/2,-ph/2,pw,ph); g.strokeStyle='#7b5a3f'; g.lineWidth=1; g.strokeRect(-pw/2,-ph/2,pw,ph);
    g.beginPath(); g.moveTo(-pw/2+35,-ph/2+72); g.lineTo(0,ph*.02); g.lineTo(pw/2-35,-ph/2+72); g.strokeStyle='#8c6848'; g.lineWidth=2; g.stroke();
    g.fillStyle='rgba(125,46,39,.85)'; g.beginPath(); g.arc(144,202,38,0,Math.PI*2); g.fill(); g.strokeStyle='#d5ac68'; g.lineWidth=1.5; g.stroke();
    fitText('АРХИВНОЕ ПИСЬМО',0,-210,30,450,'#432a1c');
    fitText('с личной пометкой',0,-175,20,450,'#493122');
    text('Получатель: '+r.name,-205,-92,18,'#4b3122');
    line(-215,-62,215,-62,'#89643e88');
    const lines=[`В деле фигурирует магический кристалл.`,`Регистрационный номер: РК-${r.id}.`,`Проверить личное дело и допуски владельца.`,`Отдел: ОРиЛМ · архивный стол.`];
    lines.forEach((s,i)=>text(s,-205,-18+i*50,22,'#3c281c','Georgia','left'));
    text('Приложение: архивная выдержка',-205,208,17,'#62432e');
  } else {
    drawPaperTexture(img,-pw/2,-ph/2,pw,ph); g.shadowColor='transparent';
    const orn=art['orn'+r.paper]; if(orn) g.drawImage(orn,-pw/2,-ph/2,pw,ph);
    fitText('КОРОЛЕВСКИЙ КОМИТЕТ МАГИЧЕСКОГО НАДЗОРА',0,-237,13,456,'#63442e');
    fitText(titles[kind][0],0,-194,30,450,'#432a1c'); fitText(titles[kind][1],0,-158,20,450,'#493122');
    const code = kind==='crystals'?r.id:kind==='people'?r.personal:kind==='permits'?r.permit:r.device;
    text('№ '+titles[kind][2]+code,0,-119,27,'#392417','Georgia','center');
    line(-215,-93,215,-93,'#89643e88');
    const rows=entryRows(entry);
    rows.forEach(([a,v],i)=>{const yy=-49+i*49; text(a+':',-212,yy,17,'#61432e'); fitText(v,-35,yy,19,248,'#352318','left'); line(-212,yy+22,215,yy+22,'#946d4752');});
    text(kind==='crystals'?'Инспектор ККМН-2':kind==='people'?'Регистратор ККМН-2':kind==='permits'?'Куратор ККМН-2':'Техник ККМН-2',-210,207,16,'#62432e');
    const sigKey=art['sig'+kind]?kind:(kind==='devices'&&art.sigpermits?'permits':'people');
    if(art['sig'+sigKey]){ g.globalCompositeOperation='multiply'; g.globalAlpha=.82; g.drawImage(art['sig'+sigKey],-185,226,150,45); g.globalCompositeOperation='source-over'; g.globalAlpha=1; }
    const stampKey=art['stamp'+kind]?kind:(kind==='devices'&&art.stamppermits?'permits':'people');
    if(art['stamp'+stampKey]){ g.save(); g.globalCompositeOperation='multiply'; g.globalAlpha=.78; g.translate(165,246); g.rotate(-.14); g.drawImage(art['stamp'+stampKey],-58,-58,116,116); g.restore(); }
  }
  g.restore();
}

function boxBlur(src,dst,w,h,r,horizontal){
  const stride=w*4;
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    let tr=0,tg=0,tb=0,ta=0,c=0;
    for(let k=-r;k<=r;k++){
      const xx=horizontal?x+k:x, yy=horizontal?y:y+k;
      if(xx<0||yy<0||xx>=w||yy>=h) continue;
      const i=yy*stride+xx*4; tr+=src[i]; tg+=src[i+1]; tb+=src[i+2]; ta+=src[i+3]; c++;
    }
    const o=y*stride+x*4; dst[o]=tr/c; dst[o+1]=tg/c; dst[o+2]=tb/c; dst[o+3]=ta/c;
  }
}

function rebuild(){
  g.setTransform(S,0,0,S,0,0); g.clearRect(0,0,W,H);
  if(mode==='desk') drawDesk(); else drawInspect();
  pixels=g.getImageData(0,0,W*S,H*S).data;
  t.imageSmoothingEnabled=true; t.imageSmoothingQuality='high'; t.drawImage(sharp,0,0,tiny.width,tiny.height);
  const image=t.getImageData(0,0,tiny.width,tiny.height),data=image.data,tmp=new Uint8ClampedArray(data.length),ww=tiny.width,hh=tiny.height;
  for(let pass=0;pass<4;pass++){ boxBlur(data,tmp,ww,hh,2,true); boxBlur(tmp,data,ww,hh,2,false); }
  t.putImageData(image,0,0); b.imageSmoothingEnabled=true; b.imageSmoothingQuality='high'; b.drawImage(tiny,0,0,W,H); b.fillStyle='rgba(22,12,10,.12)'; b.fillRect(0,0,W,H);
  requestDraw();
}

const LW=480,LH=189,RX=205,RY=81,lensCanvas=document.createElement('canvas'); lensCanvas.width=LW; lensCanvas.height=LH;
const lc=lensCanvas.getContext('2d'), lensImg=lc.createImageData(LW,LH), ld=lensImg.data;
const dxs=new Float32Array(LW*LH), dys=new Float32Array(LW*LH), fringe=new Float32Array(LW*LH);
for(let y=0;y<LH;y++) for(let x=0;x<LW;x++){
  const i=y*LW+x, xx=(x+.5-LW/2)*2*RX/LW, yy=(y+.5-LH/2)*2*RY/LH, rad=(xx/RX)**2+(yy/RY)**2, k=.225+.13*rad;
  dxs[i]=xx*k+.013*yy; dys[i]=yy*k-.012*xx; fringe[i]=Math.max(0,rad-.48)*1.6;
}
const vertices=[[0.996,-0.1453],[0.798,-0.402],[0.6226,-0.9932],[0.4857,-0.9223],[0.2811,-0.6588],[0.0565,-0.5135],[-0.0844,-0.5068],[-0.3156,-0.4223],[-0.6532,0.1723],[-0.9987,0.8345],[-0.7794,0.8818],[-0.6173,0.8142],[-0.4645,0.9493],[-0.3037,0.8615],[-0.1934,0.9899],[0.0179,0.9392],[0.1787,0.7838],[0.3754,0.6892],[0.5203,0.5507],[0.6505,0.4696],[0.8179,0.1149]];
function shardPath(scale=1){ ctx.beginPath(); vertices.forEach(([x,y],i)=>{const xx=lens.x+x*RX*scale, yy=lens.y+y*RY*scale; i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);}); ctx.closePath(); }

function render(){
  frame=0; if(!pixels||mode==='verify') return;
  ctx.imageSmoothingEnabled=true; ctx.imageSmoothingQuality='high'; ctx.drawImage(clearSight?sharp:blurred,0,0,W,H);
  if(clearSight) return;
  ctx.save(); shardPath(); ctx.shadowColor='#060404cc'; ctx.shadowBlur=16; ctx.shadowOffsetY=5; ctx.fillStyle='#171113'; ctx.fill(); ctx.restore();
  const maxx=W*S-1, maxy=H*S-1, sw=W*S;
  for(let i=0;i<dxs.length;i++){
    const px=Math.max(0,Math.min(maxx-1,(lens.x+dxs[i])*S)), py=Math.max(0,Math.min(maxy-1,(lens.y+dys[i])*S));
    const ix=px|0, iy=py|0, fx=px-ix, fy=py-iy, p=(iy*sw+ix)*4, q=p+4, z=p+sw*4, u=z+4, j=i*4;
    for(let c=0;c<3;c++){ const a=pixels[p+c]*(1-fx)+pixels[q+c]*fx, v=pixels[z+c]*(1-fx)+pixels[u+c]*fx; ld[j+c]=a*(1-fy)+v*fy; }
    if(fringe[i]>.4){ const shift=Math.min(maxx-ix,Math.floor(fringe[i]*S)); ld[j]=pixels[p+shift*4]; ld[j+2]=pixels[p-Math.min(ix,shift)*4+2]; }
    ld[j+3]=255;
  }
  lc.putImageData(lensImg,0,0);
  ctx.save(); shardPath(); ctx.clip(); ctx.drawImage(lensCanvas,lens.x-RX,lens.y-RY,RX*2,RY*2); const shine=ctx.createLinearGradient(lens.x-RX,lens.y-RY,lens.x+RX,lens.y+RY); shine.addColorStop(0,'rgba(255,235,200,.20)'); shine.addColorStop(.24,'rgba(220,245,248,.04)'); shine.addColorStop(.65,'rgba(187,218,237,.015)'); shine.addColorStop(1,'rgba(248,221,167,.13)'); ctx.fillStyle=shine; ctx.fillRect(lens.x-RX,lens.y-RY,RX*2,RY*2); ctx.restore();
  ctx.save(); shardPath(); ctx.clip(); ctx.drawImage(art.shard,lens.x-RX,lens.y-RY,RX*2,RY*2); ctx.restore(); shardPath(); ctx.strokeStyle='#f8e2c4a0'; ctx.lineWidth=1.2; ctx.stroke();
}
function requestDraw(){ if(!frame) frame=requestAnimationFrame(render); }

function pick(x,y){
  let best=-1, dist=Infinity;
  records.forEach((r,i)=>{
    const {x:cx,y:cy,w,h,full=false}=r.slot;
    const dyAdd = r.slot.loose ? (full?8:18) : 0;
    const sx = r.type==='envelope' ? 1.0 : (r.type==='document' ? (full?1.05:.92) : .85);
    const sy = r.type==='envelope' ? (full?1.4:1.15) : (r.type==='document' ? (full?2.6:1.95) : 1.7);
    const d=((x-cx)/(w*sx))**2 + ((y-cy-dyAdd)/(h*sy))**2;
    if(d<dist && d<1.7){ dist=d; best=i; }
  });
  return best;
}
function selectedRecord(){ return selected>=0?records[selected]:null; }
function actionConfig(rec){
  if(!rec) return null;
  if(rec.type==='folder') return {icon:'🗂', text:'Открыть папку'};
  if(rec.type==='document') return {icon:'📄', text:'Осмотреть бланк'};
  return {icon:'✉', text:'Изучить конверт'};
}
function selectAtLens(){ if(mode!=='desk') return; selected=pick(lens.x,lens.y); updateUI(); requestDraw(); }
function move(x,y){ lens.x=Math.max(0,Math.min(W,x)); lens.y=Math.max(0,Math.min(H,y)); if(mode==='desk') selectAtLens(); else requestDraw(); }

function updateUI(){
  $('clearSight').hidden=mode==='verify';
  $('objective').textContent='Найти дело: '+target.name+' · запомнить номер кристалла';
  const inspecting=mode==='inspect';
  const rec=selectedRecord();
  $('backDesk').hidden=!inspecting;
  const many=inspecting && records[current] && records[current].type==='folder' && records[current].pages.length>1;
  $('prevPage').hidden=!many; $('nextPage').hidden=!many; $('pageLabel').hidden=!many;
  $('pageLabel').textContent=many?`Лист ${page+1} / ${records[current].pages.length}`:'';
  $('prevPage').disabled=!many||page===0; $('nextPage').disabled=!many||page>=records[current].pages.length-1;
  if(inspecting){ $('openFolder').hidden=true; }
  else if(rec && !(rec.slot.loose && rec.slot.full)){ const act=actionConfig(rec); $('openFolder').hidden=false; $('openFolder').disabled=false; $('openFolder').innerHTML=`<span class="ico">${act.icon}</span><span>${act.text}</span>`; }
  else { $('openFolder').hidden=true; }
}
function openEntry(i=selected){ if(mode!=='desk'||i<0) return; current=i; page=0; mode='inspect'; lens={x:W*.5,y:H*.38}; $('hint').hidden=true; updateUI(); rebuild(); }
function toDesk(){ scene.style.visibility='visible'; mode='desk'; current=-1; page=0; updateUI(); rebuild(); }
function turn(delta){ if(mode!=='inspect') return; const rec=records[current]; if(!rec||rec.type!=='folder') return; const n=page+delta; if(n<0||n>=rec.pages.length) return; page=n; updateUI(); rebuild(); }
function hint(s){ clearTimeout(toastTimer); $('hint').textContent=s; $('hint').hidden=false; toastTimer=setTimeout(()=>$('hint').hidden=true,5200); }
function verify(){ mode='verify'; $('clearSight').hidden=true; scene.style.visibility='hidden'; $('controls').hidden=true; $('hint').hidden=true; $('verifyPrompt').textContent='Вы покинули архив. Укажите номер кристалла владельца: '+target.name+'.'; $('verification').hidden=false; $('code').value=''; $('result').textContent=''; $('code').focus(); }
function close(){ if(window.parent!==window) window.parent.postMessage('algar-archive-close-v1',location.origin); else location.href='../../index.html'; }
function position(e){ const r=scene.getBoundingClientRect(); return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]; }
function insideShard(x,y){ let px=(x-lens.x)/RX, py=(y-lens.y)/RY, hit=false; for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){ const [a,b]=vertices[i], [c,d]=vertices[j]; if((b>py)!==(d>py)&&px<(c-a)*(py-b)/(d-b)+a) hit=!hit; } return hit; }

scene.addEventListener('pointerdown',e=>{ if(!ready||mode==='verify'||pointer!==null) return; pointer=e.pointerId; const [x,y]=position(e); downX=x; downY=y; if(!clearSight&&insideShard(x,y)){ grabX=x-lens.x; grabY=y-lens.y; } else { grabX=grabY=0; move(x,y); } scene.setPointerCapture(e.pointerId); scene.focus({preventScroll:true}); });
scene.addEventListener('pointermove',e=>{ if(!ready||mode==='verify') return; const [x,y]=position(e); if(pointer===e.pointerId) move(x-grabX,y-grabY); else if(clearSight&&pointer===null&&e.pointerType==='mouse') move(x,y); });
scene.addEventListener('pointerup',e=>{ if(pointer!==e.pointerId) return; const [x,y]=position(e); move(x-grabX,y-grabY); const dx=x-downX, dy=y-downY; const tap=Math.hypot(dx,dy)<16; const rec=selectedRecord(); pointer=null; if(scene.hasPointerCapture(e.pointerId)) scene.releasePointerCapture(e.pointerId); if(tap && mode==='desk' && rec && rec.slot.loose && rec.slot.full) openEntry(selected); });
scene.addEventListener('pointercancel',()=>pointer=null); scene.addEventListener('lostpointercapture',()=>pointer=null);
scene.addEventListener('keydown',e=>{ if(!ready||mode==='verify') return; const d=e.shiftKey?40:12, steps={ArrowLeft:[-d,0],ArrowRight:[d,0],ArrowUp:[0,-d],ArrowDown:[0,d]}; if(steps[e.key]){ e.preventDefault(); move(lens.x+steps[e.key][0],lens.y+steps[e.key][1]); } else if(e.key==='Enter'){ e.preventDefault(); const rec=selectedRecord(); if(mode==='desk'&&rec) openEntry(selected); } else if(e.key==='Escape'&&mode==='inspect') toDesk(); });

$('clearSight').onclick=()=>{ if(!ready||mode==='verify') return; clearSight=!clearSight; $('archive').classList.toggle('clear-sight',clearSight); $('clearSight').setAttribute('aria-pressed',String(clearSight)); $('clearSight').textContent=clearSight?'Вернуть размытие':'Прозреть'; $('hint').hidden=true; requestDraw(); };
$('openFolder').onclick=()=>openEntry(); $('backDesk').onclick=toDesk; $('prevPage').onclick=()=>turn(-1); $('nextPage').onclick=()=>turn(1); $('leave').onclick=verify; $('exit').onclick=close; $('finish').onclick=close; $('restart').onclick=newRound; $('returnDesk').onclick=()=>{ $('verification').hidden=true; $('controls').hidden=false; toDesk(); };
$('help').onclick=()=>hint('Осматривайте архив через осколок. Папки открываются кнопкой «Открыть папку», торчащие бланки — кнопкой «Осмотреть бланк», конверты — кнопкой «Изучить конверт». Полностью видимые бланки и конверты можно открыть нажатием прямо на столе. В папке лежат четыре документа одного человека. Запомните четыре цифры номера РК.');
$('code').addEventListener('input',()=>{ $('code').value=$('code').value.replace(/\D/g,'').slice(0,4); });
$('codeForm').onsubmit=e=>{ e.preventDefault(); if(completed||mode!=='verify') return; if($('code').value===target.id){ completed=true; $('result').textContent='Номер совпадает. Задание выполнено.'; $('result').className='success'; $('codeForm').hidden=true; $('returnDesk').hidden=true; $('restart').hidden=false; $('finish').hidden=false; } else { $('result').textContent='Номер не совпадает. Проверьте ещё раз.'; $('result').className=''; $('code').select(); } };

(async()=>{ try{
  await Promise.all([
    load('desk','desk.webp'), load('shard','shard79.png'),
    ...Array.from({length:5},(_,i)=>load('paper'+(i+5),`../../assets/registry/paper71/paper-0${i+5}.webp`)),
    ...Array.from({length:5},(_,i)=>load('orn'+(i+5),`../../assets/registry/paper71/ornament-0${i+5}.svg`).catch(()=>{})),
    ...['people','crystals','permits','devices'].flatMap(k=>[
      load('sig'+k,`../../assets/registry/design/ink76-${k}.png`).catch(()=>{}),
      load('stamp'+k,`../../assets/registry/stamps77/${k}.png`).catch(()=>{})
    ])
  ]);
  ready=true; $('clearSight').disabled=false; newRound(); $('loading').hidden=true; hint('Возьмите осколок за край и отыщите нужное дело среди папок, бланков и конвертов.');
 } catch(err){ $('loading').textContent='Не удалось загрузить ресурсы архива.'; console.error(err); }})();
})();
