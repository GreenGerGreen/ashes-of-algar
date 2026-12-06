(() => {
  'use strict';
  // The ten author-approved names and their technical purpose.
  const devices = {
    'Эхостат': ['echostat', 'Хранение эха'],
    'Резонатор': ['rezonator', 'Исследование резонанса'],
    'Люмосфер': ['lumosfer', 'Освещение'],
    'Магностат': ['magnostat', 'Стабилизация магии'],
    'Линир': ['linir', 'Проверка резонанса'],
    'Авелин': ['avelin', 'Защитное поле'],
    'Нетар': ['netar', 'Очищение почвы'],
    'Веллат': ['vellat', 'Поддержание жизни'],
    'Кайх': ['kaih', 'Проверка подлинности'],
    'Атрон': ['atron', 'Управление установками']
  };
  for (const key of Object.keys(deviceScopes)) delete deviceScopes[key];
  for (const [name, [, purpose]] of Object.entries(devices)) deviceScopes[name] = purpose;
  fieldSets.artifacts = [['id','Рег. номер'],['owner','Владелец'],['type','Устройство'],['level','Допуск'],['scope','Назначение'],['status','Статус']];
  // Preserve the original register, owner, level and status generation.
  // Every game contains all ten device types among the twelve register entries.
  const baseGenerate = generateRegister;
  generateRegister = function(...args) {
    baseGenerate.apply(this,args);
    const names = Object.keys(devices);
    const pool = shuffle([...names,...Array.from({length:Math.max(0,registers.artifacts.length-names.length)},()=>pick(names))]);
    registers.artifacts.forEach((r,i)=>{r.type=pool[i];r.scope=deviceScopes[r.type]});
  };
  function deviceImage(type,full) {
    const asset=devices[type];
    if(!asset)return null;
    const img=document.createElement('img');
    img.src='../../assets/registry/devices/'+(full?'reference':'document')+'/'+asset[0]+'.webp?v='+(full?'107':'108');
    img.alt=(full?'Справочные проекции: ':'Техническая схема: ')+type;
    img.className='device-scheme';img.draggable=false;
    return img;
  }
  const baseSelect=selectDoc;
  selectDoc=function(...args){
    const result=baseSelect.apply(this,args),d=queue[current];
    if(d?.kind==='artifacts'){
      const img=deviceImage(d.type,false);
      if(img)$('paperEmblem').replaceChildren(img);
    }
    return result;
  };
  const baseDetail=renderDetail;
  renderDetail=function(...args){
    const result=baseDetail.apply(this,args);
    if(tab==='artifacts'){
      const r=registers.artifacts.find(x=>x.id===selected),fig=$('detail').querySelector('.archive-figure');
      if(r&&fig){const img=deviceImage(r.type,true);if(img)fig.replaceChildren(img)}
    }
    return result;
  };
  // registry.js has already made its initial queue; regenerate before the player starts.
  setup();
})();
