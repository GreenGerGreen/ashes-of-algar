(() => {
  'use strict';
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
  const powers = ['N','I','II','III','IV','V'];
  const names = Object.keys(devices);
  const functions = names.map(name => devices[name][1]);
  // Use the very same assignment categories as the crystal register.
  for (const key of Object.keys(deviceScopes)) delete deviceScopes[key];
  for (const [name, [, description]] of Object.entries(devices)) deviceScopes[name] = description;
  fieldSets.artifacts = [['id','Рег. номер'],['owner','Владелец'],['type','Устройство'],['power','Уровень мощности'],['function','Функция устройства'],['scope','Назначение'],['status','Статус']];
  const baseGenerate = generateRegister;
  generateRegister = function(...args) {
    baseGenerate.apply(this,args);
    const pool = shuffle([...names,...Array.from({length:Math.max(0,registers.artifacts.length-names.length)},()=>pick(names))]);
    registers.artifacts.forEach((r,i)=>{
      r.type=pool[i];r.function=devices[r.type][1];r.scope=pick(scopes);r.power=pick(powers);
      // Power is not a personal clearance. Keep permits and personal files unchanged.
      delete r.level;
    });
  };
  const baseCorrupt=corrupt;
  corrupt=function(r){
    if(r.kind!=='artifacts')return baseCorrupt(r);
    const d={...r};
    switch(pick(['type','power','function','scope','status','id','owner'])){
      case 'type': d.type=different(names,r.type);d.function=devices[d.type][1];break;
      case 'power': d.power=different(powers,r.power);break;
      case 'function': d.function=different(functions,r.function);break;
      case 'scope': d.scope=different(scopes,r.scope);break;
      case 'status': d.status=different(statuses(r.kind),r.status);break;
      case 'id': {let n;do{n=r.id.split('-')[0]+'-'+(1000+Math.floor(Math.random()*9000))}while(registers[r.kind].some(x=>x.id===n)||queue.some(x=>x.id===n));d.id=n;break;}
      case 'owner': {const spare=persons.filter(p=>p.owner!==r.owner&&!usedNames.has(p.owner));if(spare.length)d.owner=pick(spare).owner;else d.status=different(statuses(r.kind),r.status);break;}
    }
    return d;
  };
  const baseAssessment=assessment;
  assessment=function(d){
    if(d.kind!=='artifacts')return baseAssessment(d);
    const issues=[];
    const r=registers.artifacts.find(x=>x.id===d.id),p=persons.find(x=>x.owner===d.owner);
    const add=(key,text)=>{if(!issues.some(x=>x.key===key&&x.text===text))issues.push({key,text})};
    if(!r)add('id','Регистрационный номер отсутствует в картотеке ККМН.');
    else{
      for(const [key,label] of fieldSets.artifacts)if(d[key]!==r[key])add(key,label+': в картотеке — '+r[key]+', в документе — '+d[key]+'.');
      if(!isActive(r))add('status','Документ в картотеке имеет статус «'+r.status+'».');
    }
    if(!p)add('owner','Владелец отсутствует в личных делах.');
    else if(p.status!=='Действует')add('owner','Допуск владельца: '+p.status+'.');
    return issues;
  };
  function deviceImage(type,full) {
    const asset=devices[type];if(!asset)return null;
    const img=document.createElement('img');
    img.src='../../assets/registry/devices/'+(full?'reference':'document')+'/'+asset[0]+'.webp?v='+(full?'110':'108');
    img.alt=(full?'Справочные проекции: ':'Техническая схема: ')+type;
    img.className='device-scheme';img.draggable=false;
    return img;
  }
  const baseSelect=selectDoc;
  selectDoc=function(...args){
    const result=baseSelect.apply(this,args),d=queue[current];
    if(d?.kind==='artifacts'){
      const img=deviceImage(d.type,false);if(img)$('paperEmblem').replaceChildren(img);
    }
    return result;
  };
  const baseDetail=renderDetail;
  renderDetail=function(...args){
    const result=baseDetail.apply(this,args);
    if(tab==='artifacts'){
      const r=registers.artifacts.find(x=>x.id===selected),detail=$('detail');
      const fig=detail.querySelector('.archive-figure'),info=detail.querySelector('.archive-info');
      if(r&&fig&&info){
        const img=deviceImage(r.type,true);if(img)fig.replaceChildren(img);
        info.querySelectorAll('.field').forEach(el=>el.remove());
        for(const [key,label] of fieldSets.artifacts.slice(2))info.append(field(key,label,r[key]));
      }
    }
    return result;
  };
  setup();
})();
