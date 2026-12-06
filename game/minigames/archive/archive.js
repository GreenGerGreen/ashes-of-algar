(()=>{'use strict';
const W=1648,H=928,S=2;
const $=id=>document.getElementById(id);
const scene=$('scene'),ctx=scene.getContext('2d',{alpha:false});
const sharp=document.createElement('canvas'),blurred=document.createElement('canvas'),tiny=document.createElement('canvas');
sharp.width=W*S; sharp.height=H*S; blurred.width=W; blurred.height=H; tiny.width=W/2; tiny.height=H/2;
let g=sharp.getContext('2d',{willReadFrequently:true}); const b=blurred.getContext('2d'), t=tiny.getContext('2d');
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
let flipping=null; const leafCache=new Map();
const turnCanvas=document.createElement('canvas');turnCanvas.width=W;turnCanvas.height=H;const turnCtx=turnCanvas.getContext('2d',{willReadFrequently:true});
const FW=1250,FH=FW*977/1610,FX=(W-FW)/2,FY=93,PW=470,PH=624,RIGHT=W/2+29,LEFT=W/2-29-PW,PY=FY+57;
let pointer=null,grabX=0,grabY=0,downX=0,downY=0,startedOnGlass=false,dragged=false,deskLens=null;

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
    id:String(4100+idx*17),
    personal:String(5200+idx*17),
    permit:String(6300+idx*17),
    device:String(7400+idx*17),
    type:types[idx%types.length],
    paper:5+(idx%5),
    category:['Гражданское лицо','Лицензированный мастер','Временный допуск','Складской куратор'][idx%4],
    dept:['Алгар','ККМН-2','Алгар · мастерские','ККМН-2 · приёмная'][idx%4],
    deviceName:['Кристальный фонарь','Резонатор','Эхостат','Генорезонатор','Архивный сканер'][idx%5],
    permitKind:['Материалы','Служебный доступ','Личный допуск','Архивное разрешение'][idx%4]
  };
}

function createFolderRecord(slot,p){return {slot,type:'folder',name:p.name,person:p,pages:pageKinds.map(kind=>({r:p,kind}))};}
function createDocRecord(slot,p){return {slot,type:slot.type,name:p.name,person:p,entry:{r:p,kind:slot.kind}};}
function createEnvelopeRecord(slot,p){return {slot,type:'envelope',name:p.name,person:p,entry:{r:p,kind:'letter',subject:slot.kind}};}
function newRound(){
  flipping=null;leafCache.clear();
  scene.style.visibility='visible';
  const names=shuffle(pool), used=new Set();
  records=slotDefs.map((slot,idx)=>{ const p=createPerson(names[idx],used,idx); return slot.type==='folder'?createFolderRecord(slot,p):slot.type==='envelope'?createEnvelopeRecord(slot,p):createDocRecord(slot,p); });
  const candidates=records.filter(r=>r.type==='folder'||r.slot.kind==='crystals'); target=candidates[randInt(0,candidates.length-1)].person;
  selected=-1; current=-1; page=0; mode='desk'; completed=false; clearSight=false;
  lens={x:W*.51,y:H*.52};
  $('archive').classList.remove('clear-sight'); $('clearSight').setAttribute('aria-pressed','false'); $('clearSight').textContent='Прозреть';
  $('verification').hidden=true; $('controls').hidden=false; $('code').value=''; $('result').textContent=''; $('result').className='';
  $('restart').hidden=true; $('finish').hidden=true; $('codeForm').hidden=false; $('returnDesk').hidden=false;
  updateUI(); rebuild();
}

// Only ink is added to the existing painted slips; no rectangular overlays, no extra clips.
function drawName(record){const {x,y,w,a}=record.slot;g.save();g.translate(x,y);g.rotate(a*Math.PI/180);g.globalCompositeOperation='multiply';g.globalAlpha=.88;
 const prefix=record.type==='envelope'?'Для: ':'';fitText(prefix+record.name,0,0,record.type==='envelope'?11.8:12.6,w-5,'#40281a','center',record.type==='envelope'?'Georgia':'Georgia');g.restore();}
function codeOf(r,kind){return (kind==='crystals'?'РК-'+r.id:kind==='devices'?'МУ-'+r.device:kind==='people'?'Л-'+r.personal:'РМ-'+r.permit);}
function drawVisible(record){const {x,y,w,a}=record.slot,r=record.person,kind=record.entry.kind;g.save();g.translate(x,y);g.rotate(a*Math.PI/180);g.globalCompositeOperation='multiply';g.globalAlpha=.89;
 fitText(r.name,0,0,13,w,'#41281b');fitText(titles[kind][0],0,18,11,w,'#523826');fitText('№ '+codeOf(r,kind),0,36,14,w,'#422819');
 const rows=looseRows(record.entry).slice(1);rows.forEach(([label,value],i)=>{fitText(label+': '+value,0,57+i*16,9.3,w,'#523826');});g.restore();}
function looseRows(entry){
  const r=entry.r, kind=entry.kind;
  if(kind==='crystals') return [['Владелец',r.name],['Вид',r.type],['Происхождение','Синтетический'],['Назначение','Личное'],['Статус','Действителен']];
  if(kind==='people') return [['ФИО',r.name],['Категория',r.category],['Прикрепление',r.dept],['Допуск','II'],['Статус','Действует']];
  if(kind==='permits') return [['Владелец',r.name],['Вид разрешения',r.permitKind],['Допуск','II'],['Назначение','Магматериалы'],['Статус','Действует']];
  if(kind==='devices') return [['Владелец',r.name],['Устройство',r.deviceName],['Допуск','II'],['Назначение','Служебное'],['Статус','Действует']];
  return [['Кому',r.name],['Отдел','ОРиЛМ'],['Ссылка','кристалл № РК-'+r.id],['Статус','передать в архив'],['Пометка','личное дело']];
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
function leaf(entry,back=false){
 const key=entry.r.name+'|'+entry.kind+'|'+back;
 if(leafCache.has(key))return leafCache.get(key);
 const c=document.createElement('canvas');c.width=1040;c.height=1380;const old=g;g=c.getContext('2d');g.setTransform(2,0,0,2,520,690);
 if(back)drawPaperTexture(art['paper'+entry.r.paper],-260,-345,520,690);else drawDocument(entry,false);
 g=old;leafCache.set(key,c);return c;
}
function layLeaf(entry,back,x,y){g.save();g.shadowColor='#160b07a0';g.shadowBlur=6;g.shadowOffsetY=3;g.drawImage(leaf(entry,back),x,y,PW,PH);g.restore();}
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
function drawDocument(entry,isLetter){
 const r=entry.r,kind=entry.kind;g.save();
  const pw=520, ph=690, img=art['paper'+r.paper];
  g.shadowColor='#000d'; g.shadowBlur=22; g.shadowOffsetY=9;
  if(isLetter){
    const paper=art['paper'+r.paper];drawPaperTexture(paper,-pw/2,-ph/2,pw,ph);g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetY=0;
    // Two horizontal fold marks on the unfolded letter, not envelope flaps.
    for(const y of [-ph/6,ph/6]){let fold=g.createLinearGradient(0,y-9,0,y+9);fold.addColorStop(0,'#4e2d1000');fold.addColorStop(.43,'#55351428');fold.addColorStop(.49,'#6b452f65');fold.addColorStop(.54,'#fff0c274');fold.addColorStop(1,'#fff0c200');g.fillStyle=fold;g.fillRect(-pw/2+12,y-9,pw-24,18);}
    const orn=art['orn'+r.paper];if(orn)g.drawImage(orn,-pw/2,-ph/2,pw,ph);
    fitText('ОТДЕЛ РЕГИСТРАЦИИ И ЛИЦЕНЗИРОВАНИЯ МАГИИ',0,-232,13,440,'#60422b');
    fitText('ИЗВЕЩЕНИЕ',0,-185,33,440,'#432a1c');
    fitText('Для: '+r.name,0,-140,23,440,'#4b3122');
    const crystal=entry.subject==='crystals';const code=codeOf(r,entry.subject);
    const lines=['Уведомляем Вас о необходимости',crystal?'пройти повторную регистрацию':'пройти очередную техническую проверку',crystal?'магического кристалла:':'магического устройства:', '№ '+code,'Просим обратиться в ОРиЛМ','для обновления регистрационных данных.'];
    lines.forEach((v,i)=>fitText(v,-205,-70+i*43,i===3?27:21,410,'#422b1d','left'));
    text('С уважением, ОРиЛМ · ККМН-2',-205,233,17,'#62432e');
    const k=crystal?'crystals':'devices';if(art['stamp'+k]){g.save();g.globalCompositeOperation='multiply';g.globalAlpha=.68;g.drawImage(art['stamp'+k],120,205,97,97);g.restore();}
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

// A loose sheet rolls over the centre of the folder. Each narrow strip has
// its own projected angle, height and lighting, so the paper bends in flight.
function paintTurn(now){
 const f=flipping;if(!f)return null;
 const raw=Math.min(1,Math.max(0,(now-f.start)/f.duration));
 if(raw>=1){page=f.to;flipping=null;updateUI();rebuild();return null;}
 const t0=raw*raw*(3-2*raw),p=f.to>f.from?t0:1-t0;
 const baseAngle=Math.PI*p,curve=Math.sin(baseAngle),hinge=RIGHT+(LEFT+PW-RIGHT)*p;
 const entry=records[current].pages[Math.min(f.from,f.to)],front=leaf(entry,false),back=leaf(entry,true),c=turnCtx;
 c.setTransform(1,0,0,1,0,0);c.drawImage(sharp,0,0,W,H);
 // The lifted page casts a soft shadow on the paper beneath it.
 c.save();c.globalAlpha=.20*curve;c.fillStyle='#160c07';c.shadowColor='#000';c.shadowBlur=30*curve+2;
 c.fillRect(Math.min(hinge,hinge+PW*Math.cos(baseAngle)),PY+13,Math.max(4,Math.abs(PW*Math.cos(baseAngle))),PH-10);c.restore();
 const strips=56;
 function point(u){const angle=baseAngle+.48*curve*Math.sin(u*Math.PI);const z=u*PW*Math.sin(angle);return {x:hinge+u*PW*Math.cos(angle),y:PY-z*.19,scale:1+z*.00024,z};}
 const parts=[];for(let i=0;i<strips;i++){const a=point(i/strips),b=point((i+1)/strips);parts.push({i,a,b,z:(a.z+b.z)/2});}
 parts.sort((a,b)=>a.z-b.z);
 for(const {i,a,b} of parts){const dx=b.x-a.x;if(Math.abs(dx)<.1)continue;const face=dx>0?front:back,hh=PH*(a.scale+b.scale)/2,yy=(a.y+b.y)/2-(hh-PH)/2;
  c.save();c.translate(a.x,yy);c.scale(dx<0?-1:1,1);const dw=Math.abs(dx)+.7,sw=face.width/strips;
  c.drawImage(face,i*sw,0,sw,face.height,0,0,dw,hh);
  c.fillStyle=`rgba(61,32,14,${curve*(.07+.12*Math.abs(Math.sin(baseAngle+i/strips)))})`;c.fillRect(0,0,dw,hh);c.restore();
 }
 return turnCanvas;
}
function render(){
  frame=0; if(!pixels||mode==='verify') return;
  const animated=flipping?paintTurn(performance.now()):null;
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  if(animated){if(clearSight)ctx.drawImage(animated,0,0,W,H);else if('filter' in ctx){ctx.save();ctx.filter='blur(8px)';ctx.drawImage(animated,0,0,W,H);ctx.restore();ctx.fillStyle='rgba(22,12,10,.12)';ctx.fillRect(0,0,W,H);}else{t.drawImage(animated,0,0,tiny.width,tiny.height);ctx.drawImage(tiny,0,0,W,H);}}
  else ctx.drawImage(clearSight?sharp:blurred,0,0,W,H);
  if(flipping)requestDraw();
  if(clearSight) return;
  ctx.save(); shardPath(); ctx.shadowColor='#060404cc'; ctx.shadowBlur=16; ctx.shadowOffsetY=5; ctx.fillStyle='#171113'; ctx.fill(); ctx.restore();
  const ox=animated?Math.max(0,Math.min(W-240,Math.floor(lens.x)-120)):0,oy=animated?Math.max(0,Math.min(H-160,Math.floor(lens.y)-80)):0;
  const sample=animated?turnCtx.getImageData(ox,oy,240,160).data:pixels,ss=animated?1:S,sw=animated?240:W*S,maxx=sw-1,maxy=(animated?160:H*S)-1;
  for(let i=0;i<dxs.length;i++){
    const px=Math.max(0,Math.min(maxx-1,(lens.x+dxs[i]-ox)*ss)), py=Math.max(0,Math.min(maxy-1,(lens.y+dys[i]-oy)*ss));
    const ix=px|0, iy=py|0, fx=px-ix, fy=py-iy, p=(iy*sw+ix)*4, q=p+4, z=p+sw*4, u=z+4, j=i*4;
    for(let c=0;c<3;c++){ const a=pixels[p+c]*(1-fx)+pixels[q+c]*fx, v=pixels[z+c]*(1-fx)+pixels[u+c]*fx; ld[j+c]=a*(1-fy)+v*fy; }
    if(fringe[i]>.4){ const shift=Math.min(maxx-ix,Math.floor(fringe[i]*ss)); ld[j]=sample[p+shift*4]; ld[j+2]=sample[p-Math.min(ix,shift)*4+2]; }
    ld[j+3]=255;
  }
  lc.putImageData(lensImg,0,0);
  ctx.save(); shardPath(); ctx.clip(); ctx.drawImage(lensCanvas,lens.x-RX,lens.y-RY,RX*2,RY*2); const shine=ctx.createLinearGradient(lens.x-RX,lens.y-RY,lens.x+RX,lens.y+RY); shine.addColorStop(0,'rgba(255,235,200,.20)'); shine.addColorStop(.24,'rgba(220,245,248,.04)'); shine.addColorStop(.65,'rgba(187,218,237,.015)'); shine.addColorStop(1,'rgba(248,221,167,.13)'); ctx.fillStyle=shine; ctx.fillRect(lens.x-RX,lens.y-RY,RX*2,RY*2); ctx.restore();
  ctx.save(); shardPath(); ctx.clip(); ctx.drawImage(art.shard,lens.x-RX,lens.y-RY,RX*2,RY*2); ctx.restore(); shardPath(); ctx.strokeStyle='#f8e2c4a0'; ctx.lineWidth=1.2; ctx.stroke();
}
function requestDraw(){ if(!frame) frame=requestAnimationFrame(render); }

function pick(x,y){let best=-1,dist=Infinity;records.forEach((r,i)=>{const a=r.slot;if(r.type==='visible')return;const rad=-a.a*Math.PI/180,dx=x-a.x,dy=y-a.y,xx=dx*Math.cos(rad)-dy*Math.sin(rad),yy=dx*Math.sin(rad)+dy*Math.cos(rad);const d=(xx/(a.w*.55))**2+(yy/(a.h*.48))**2;if(d<1.15&&d<dist){best=i;dist=d;}});return best;}
function selectedRecord(){ return selected>=0?records[selected]:null; }
function actionConfig(rec){if(!rec||rec.type==='visible')return null;return {text:{folder:'Открыть папку с документами',hidden:'Осмотреть бланк',envelope:'Изучить конверт'}[rec.type]};}
function lensSource(x,y){const xx=x-lens.x,yy=y-lens.y,rad=(xx/RX)**2+(yy/RY)**2,k=.225+.13*rad;return [lens.x+xx*k+.013*yy,lens.y+yy*k-.012*xx];}
function selectAtLens(){ if(mode!=='desk') return; selected=pick(lens.x,lens.y); updateUI(); requestDraw(); }
function move(x,y){ lens.x=Math.max(0,Math.min(W,x)); lens.y=Math.max(0,Math.min(H,y)); if(mode==='desk') selectAtLens(); else requestDraw(); }

function updateUI(){
  $('clearSight').hidden=mode==='verify';$('leave').hidden=mode==='verify';
  $('objective').textContent='Найти дело: '+target.name+' · запомнить номер кристалла';
  const inspecting=mode==='inspect';
  const rec=selectedRecord();
  $('backDesk').hidden=!inspecting;$('backDesk').textContent=inspecting&&records[current]?.type==='folder'?'Закрыть папку':'‹ К столу';$('backDesk').disabled=!!flipping;$('leave').disabled=!!flipping;
  const many=inspecting && records[current] && records[current].type==='folder' && records[current].pages.length>1;
  $('prevPage').hidden=!many; $('nextPage').hidden=!many; $('pageLabel').hidden=!many;
  $('pageLabel').textContent=many?`${page+1}/${records[current].pages.length}`:'';
  $('prevPage').disabled=!!flipping||!many||page===0; $('nextPage').disabled=!!flipping||!many||page>=records[current].pages.length-1;
  const act=!inspecting&&mode==='desk'?actionConfig(rec):null;
  $('actionWrap').hidden=!act;
  if(act){const btn=$('openFolder');btn.disabled=false;btn.textContent=act.text;if(btn.dataset.type!==rec.type){btn.dataset.type=rec.type;$('actionArt').src='preview-'+rec.type+'85.webp';}}

}
function openEntry(i=selected){ if(mode!=='desk'||i<0||records[i].type==='visible') return; leafCache.clear();deskLens={...lens};current=i; page=0; mode='inspect'; lens={x:records[i].type==='folder'?W*.70:W*.5,y:H*.38}; $('hint').hidden=true; updateUI(); rebuild(); }
function toDesk(){ if(flipping)return;leafCache.clear();scene.style.visibility='visible'; mode='desk'; current=-1; page=0;if(deskLens)lens={...deskLens}; selected=pick(lens.x,lens.y); updateUI(); rebuild(); }
function turn(delta){if(flipping||mode!=='inspect')return;const rec=records[current];if(!rec||rec.type!=='folder')return;const n=page+delta;if(n<0||n>=rec.pages.length)return;flipping={from:page,to:n,start:Infinity,duration:matchMedia('(prefers-reduced-motion: reduce)').matches?1:850};updateUI();rebuild();flipping.start=performance.now();requestDraw();}
function hint(s){ clearTimeout(toastTimer); $('hint').textContent=s; $('hint').hidden=false; toastTimer=setTimeout(()=>$('hint').hidden=true,5200); }
function verify(){if(flipping)return; mode='verify';$('leave').hidden=true;$('actionWrap').hidden=true; $('clearSight').hidden=true; scene.style.visibility='hidden'; $('controls').hidden=true; $('hint').hidden=true; $('verifyPrompt').textContent='Вы покинули архив. Укажите номер кристалла владельца: '+target.name+'.'; $('verification').hidden=false; $('code').value=''; $('result').textContent=''; $('code').focus(); }
function close(){ if(window.parent!==window) window.parent.postMessage('algar-archive-close-v1',location.origin); else location.href='../../index.html'; }
function position(e){ const r=scene.getBoundingClientRect(); return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]; }
function insideShard(x,y){ let px=(x-lens.x)/RX, py=(y-lens.y)/RY, hit=false; for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){ const [a,b]=vertices[i], [c,d]=vertices[j]; if((b>py)!==(d>py)&&px<(c-a)*(py-b)/(d-b)+a) hit=!hit; } return hit; }

scene.addEventListener('pointerdown',e=>{ if(!ready||mode==='verify'||pointer!==null) return; pointer=e.pointerId; const [x,y]=position(e); downX=x; downY=y; dragged=false;startedOnGlass=!clearSight&&insideShard(x,y); if(startedOnGlass){ grabX=x-lens.x; grabY=y-lens.y; } else { grabX=grabY=0; move(x,y); } scene.setPointerCapture(e.pointerId); scene.focus({preventScroll:true}); });
scene.addEventListener('pointermove',e=>{ if(!ready||mode==='verify') return; const [x,y]=position(e); if(pointer===e.pointerId){if(Math.hypot(x-downX,y-downY)>12)dragged=true;move(x-grabX,y-grabY);} else if(clearSight&&pointer===null&&e.pointerType==='mouse') move(x,y); });
scene.addEventListener('pointerup',e=>{ if(pointer!==e.pointerId) return; const [x,y]=position(e); move(x-grabX,y-grabY); const dx=x-downX, dy=y-downY; const tap=!dragged&&Math.hypot(dx,dy)<12;const hit=mode==='desk'&&tap?(clearSight?pick(x,y):startedOnGlass&&insideShard(x,y)?pick(...lensSource(x,y)):-1):-1; pointer=null; if(scene.hasPointerCapture(e.pointerId)) scene.releasePointerCapture(e.pointerId);if(hit>=0)openEntry(hit);});
scene.addEventListener('pointercancel',()=>pointer=null); scene.addEventListener('lostpointercapture',()=>pointer=null);
scene.addEventListener('keydown',e=>{ if(!ready||mode==='verify') return; const d=e.shiftKey?40:12, steps={ArrowLeft:[-d,0],ArrowRight:[d,0],ArrowUp:[0,-d],ArrowDown:[0,d]}; if(steps[e.key]){ e.preventDefault(); move(lens.x+steps[e.key][0],lens.y+steps[e.key][1]); } else if(e.key==='Enter'){ e.preventDefault(); const rec=selectedRecord(); if(mode==='desk'&&rec) openEntry(selected); } else if(e.key==='Escape'&&mode==='inspect') toDesk(); });

$('clearSight').onclick=()=>{ if(!ready||mode==='verify') return; clearSight=!clearSight; $('archive').classList.toggle('clear-sight',clearSight); $('clearSight').setAttribute('aria-pressed',String(clearSight)); $('clearSight').textContent=clearSight?'Вернуть размытие':'Прозреть'; $('hint').hidden=true; requestDraw(); };
$('openFolder').onclick=()=>openEntry(); $('backDesk').onclick=toDesk; $('prevPage').onclick=()=>turn(-1); $('nextPage').onclick=()=>turn(1); $('leave').onclick=verify; $('exit').onclick=close; $('finish').onclick=close; $('restart').onclick=newRound; $('returnDesk').onclick=()=>{ $('verification').hidden=true; $('controls').hidden=false; toDesk(); };
$('help').onclick=()=>hint('Осматривайте архив через осколок. Коснитесь имени внутри стекла, чтобы открыть предмет. Папки открываются кнопкой «Открыть папку с документами», торчащие бланки — кнопкой «Осмотреть бланк», конверты — кнопкой «Изучить конверт». Полностью видимые бланки читаются прямо на столе. В папке лежат четыре документа одного человека. Запомните четыре цифры номера РК.');
$('code').addEventListener('input',()=>{ $('code').value=$('code').value.replace(/\D/g,'').slice(0,4); });
$('codeForm').onsubmit=e=>{ e.preventDefault(); if(completed||mode!=='verify') return; if($('code').value===target.id){ completed=true; $('result').textContent='Номер совпадает. Задание выполнено.'; $('result').className='success'; $('codeForm').hidden=true; $('returnDesk').hidden=true; $('restart').hidden=false; $('finish').hidden=false; } else { $('result').textContent='Номер не совпадает. Проверьте ещё раз.'; $('result').className=''; $('code').select(); } };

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
  ready=true; $('clearSight').disabled=false; newRound(); $('loading').hidden=true; hint('Возьмите осколок за край и отыщите нужное дело среди папок, бланков и конвертов.');
 } catch(err){ $('loading').textContent='Не удалось загрузить ресурсы архива.'; console.error(err); }})();
})();
