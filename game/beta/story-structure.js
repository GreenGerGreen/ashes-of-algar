(() => {
 'use strict';
 const stage=document.getElementById('stage'),launch=document.getElementById('storyLaunch'),screen=document.getElementById('storyStructure'),scroll=document.getElementById('storyList'),error=document.getElementById('storyError'),close=document.getElementById('storyClose');
 const sections=[
  {title:'Пролог · ККМН-2 — прибытие и пост охраны',rows:[
   ['arrival','Прибытие в коридор','Начало пролога, проход к посту охраны.','guard-corridor-ru.webp'],
   ['guard','Пост охраны','Свободный осмотр коридора перед первым разговором.','guard-corridor-ru.webp'],
   ['inspect-alan','Осмотр А́лана','Характеристика охранника; разговор ещё не состоялся.','guard-corridor-ru.webp','optional'],
   ['note-blocked','Записка возле поста','Скрытая деталь обнаружена; взять её пока нельзя.','guard-corridor-ru.webp','optional'],
   ['hall-before','Холл следственного отдела до отказа','Альтернативный возврат в холл до разговора с охранником.','hall-ru.webp','optional'],
   ['hall-common','Следственный отдел — закрытый маршрут','Мысль Ирэль при попытке вернуться в отдел.','hall-ru.webp','optional'],
   ['hall-exit','Общий зал — закрытый маршрут','Мысль Ирэль при попытке уйти.','hall-ru.webp','optional'],
   ['hall-admin-blocked','Администрация до разговора','Мысль Ирэль: сначала нужно поговорить с охраной.','hall-ru.webp','optional'],
   ['guard-talk','Первый разговор с А́ланом','Начало диалога о доступе к задержанному.','guard-close-ru.webp'],
   ['guard-denial','Отказ в допуске','Последняя реплика первого разговора.','guard-close-ru.webp'],
   ['guard-repeat','Повторная попытка пройти','Первый отказ уже получен.','guard-close-ru.webp','optional'],
   ['inspect-crest','Осмотр герба Комитета','Доступ к осмотру после первого отказа.','guard-corridor-ru.webp','optional'],

  ]},
  {title:'Пролог · ККМН-2 — исследование здания (BETA)',rows:[
  [
    "floor:vestibule",
    "Вестибюль",
    "Единая сцена: инфокор, стойки регистрации, турникеты, выход в зал ожидания.",
    "committee-vestibule.webp",
    "optional"
  ],
  [
    "floor:waiting",
    "Зал ожидания",
    "Массовка, приёмные, выходы в вестибюль и общий холл.",
    "committee-waiting.webp",
    "optional"
  ],
  [
    "floor:receptionLeft",
    "Левая приёмная",
    "Рабочая стойка, документы; возврат в зал ожидания.",
    "committee-administrative.webp",
    "optional"
  ],
  [
    "floor:receptionRight",
    "Правая приёмная",
    "Рабочая стойка, посетители; возврат в зал ожидания.",
    "committee-reception.webp",
    "optional"
  ],
  [
    "floor:common",
    "Общий холл",
    "Развилка к следственному отделу, администрации и архиву.",
    "committee-common.webp",
    "optional"
  ]
]},
  {title:'Пролог · ККМН-2 — административный корпус',rows:[
   ['hall','Холл следственного отдела после отказа','Первый разговор пройден; выход в общий холл и далее в администрацию.','hall-ru.webp'],
   ['admin','Административный корпус','Приёмная, ресепция и три двери.','admin-ru.webp'],
   ['katrin','Административный корпус','Начало разговора с сотрудницей ресепции; далее — получение доступа в дирекцию.','secretariat.webp'],
   ['admin-deputy','Дирекция','До разрешения Вэрана дверь закрыта.','directorate-door-close.webp','optional'],
   ['admin-registration','Отдел административного обеспечения','Существующая заглушка двери.','admin-ru.webp','placeholder'],
   ['admin-records','Отдел служебного делопроизводства','Существующая заглушка двери.','admin-ru.webp','placeholder']
  ]},
  {title:'Пролог · ККМН-2 — получение доступа и кабинет Кельта (BETA)',rows:[
   ["beta-katrin-continue", "Катрин — цель визита", "Колкости продолжаются; Ирэль говорит, что пришла к мистеру Кельту.", "secretariat.webp"],
   ["beta-call", "Зов Вэрану", "Катрин связывается с Вэраном через кристалл.", "secretariat.webp"],
   ["beta-call-reply", "Ответ Вэрана", "Вэран разрешает впустить Ирэль.", "secretariat.webp"],
   ["beta-handover", "Передача рабочего Линкора", "Собственный кристалл Ирэль запрещён; Катрин передаёт рабочий.", "secretariat.webp"],
   ["beta-access", "Дверь дирекции — приложить Линкор", "Доступ руководства получен, рабочий Линкор у Ирэль.", "admin-ru.webp"],
   ["beta-unlock", "Дверь дирекции открыта", "Верхний кристалл загорелся зелёно-голубым. Можно пройти.", "admin-ru.webp"],
   ["beta-corridor", "Коридор дирекции", "Доступ проверен; коридор руководства открыт.", "beta-directorate.webp"],
   ["beta-kelt-door", "Дверь кабинета Кельта", "Постучать в дверь.", "beta-kelt-door.webp"],
   ["beta-knock", "Приглашение войти", "Вэран отвечает: «Войдите!»", "beta-kelt-door.webp"],
   ["beta-office", "Кабинет Вэрана — начало разговора", "Ирэль и Вэран наедине.", "beta-kelt-office.webp"],
   ["beta-kelt-refusal", "Разговор с Вэраном — отказ", "Руководство уже отказало в разрешении на допрос.", "beta-kelt-office.webp"],
   ["beta-kelt-support", "Разговор с Вэраном — поддержка", "Вэран просит набраться терпения.", "beta-kelt-office.webp"],
   ["beta-kelt-final", "Разговор с Вэраном — заключительная реплика", "«Спасибо, дядя Вэран».", "beta-kelt-office.webp"],
   ["beta-office-end", "Выход из кабинета", "Беседа завершена. Допуск в дирекцию не даёт разрешения на допрос.", "beta-kelt-office.webp"]
  ]},
  {title:'Пролог · дополнительная ветка — тайная записка',rows:[
   ['empty-guard','Пост без охранника','Готовая локация; уход А́лана ожидает отдельного сюжетного события.','guard-empty.webp','unlinked'],
   ['note-reading','Прочитать записку','Записка найдена, охранника нет; открыта записка.','guard-empty.webp','unlinked'],
   ['note-reaction','Реакция Ирэль','Записка уже прочитана и сохранена в личном журнале.','guard-empty.webp','unlinked'],
   ['note-returned','Записка возвращена под ковёр','Записка прочитана, запись в журнале сохранена, свечение выключено.','guard-empty.webp','unlinked'],
   ['journal','Личный журнал','Записка сохранена, информация ещё не использована.','guard-empty.webp','unlinked']
  ]},
  {title:'Пролог · ККМН-2 — допрос Эла Солитена',gap:'Беседа с Вэраном закончилась отказом. Путь к официальному допуску на допрос ещё не согласован. Готовая цепочка допросной доступна напрямую.',rows:[
   ['door','Дверь комнаты допроса','Пост охраны пройден; можно войти в комнату.','interrogation-door-ru.webp','unlinked'],
   ['entry','Вход в комнату допроса','Ирэль представляется задержанному.','interrogation-entry-ru.webp','unlinked'],
   ['dark','Тёмная комната','Ирэль замечает отсутствие света.','interrogation-dark.webp','unlinked'],
   ['room','Разговор у двери','Эл предлагает прикрыть дверь.','interrogation-room.webp','unlinked'],
   ['switch-dark','Переключатель света','Обмен репликами у выключателя; после реплик доступно включение.','switch-dark.jpg','unlinked'],
   ['switch-ready','Свайп-переключатель — включение','Реплики пройдены: проведи пальцем снизу вверх по тонким полосам.','switch-dark.jpg','unlinked'],
   ['switch-lit','Свет включён','Свайп вниз выключает свет; ромб с рукой — сесть за стол.','switch-lit.webp','unlinked'],
   ['repeat-dark','Свет повторно выключен','Состояние после выключения; можно включить обратно.','repeat-dark.webp?v=119','unlinked'],
   ['repeat-lit','Свет повторно включён','Реакция Эла на переключение; доступны свет и стул.','repeat-lit.webp?v=119','unlinked'],
   ['seated','Начало допроса за столом','Ирэль уже села. Реплика: «Ну, что ж, давайте начнём…».','seated.webp','unlinked']
  ]}
 ];
 window.algarNavigatorStory=sections.flatMap((s,i)=>s.rows.map(([id,name,desc,asset,status])=>({id:'story:'+id,name,desc,bg:'assets/locations/'+asset,status,section:i})));
 const state={optional:'Дополнительная сцена',unlinked:'Нет сюжетного моста',placeholder:'Заглушка двери'};
 function hide(focus=true){screen.hidden=true;stage.classList.remove('story-open');if(focus)launch.focus({preventScroll:true});}
 let pending=false;
 async function jump(id){if(pending)return;pending=true;error.hidden=true;try{if(typeof window.algarStoryJump!=='function')throw Error('Контроллер сюжета не готов.');hide(false);await window.algarStoryJump(id);}catch(e){console.error(e);screen.hidden=false;stage.classList.add('story-open');error.textContent='Не удалось перейти к сцене: '+e.message;error.hidden=false;}finally{pending=false;}}
 function render(){let num=0;scroll.replaceChildren();for(const section of sections){const box=document.createElement('section');box.className='story-section';const h=document.createElement('h3');h.textContent=section.title;box.append(h);if(section.gap){const p=document.createElement('p');p.className='story-footer';p.style.margin='0 0 .6cqw';p.textContent=section.gap;box.append(p);}for(const [id,title,desc,asset,status] of section.rows){if(window.algarSceneCatalog?.archived('story:'+id))continue;const b=document.createElement('button');b.type='button';b.className='story-card';b.dataset.checkpoint=id;const n=document.createElement('span');n.className='story-num';n.textContent=String(++num).padStart(2,'0');const im=document.createElement('img');im.className='story-thumb';im.loading='lazy';im.alt='';im.src='assets/locations/'+asset;const body=document.createElement('div'),t=document.createElement('h4'),p=document.createElement('p');t.textContent=title;p.textContent=desc;body.append(t,p);const badge=document.createElement('span');badge.className='story-state '+(status||'');badge.textContent=state[status]||'Доступна';b.append(n,im,body,badge);b.addEventListener('click',()=>jump(id));box.append(b);}scroll.append(box);}}
 function show(){if(launch.disabled||pending||!document.getElementById('prologue').hidden)return;error.hidden=true;render();scroll.prepend(editorHelp,catalogButton);screen.hidden=false;stage.classList.add('story-open');close.focus();}
 render();const editorHelp=document.createElement('p');editorHelp.className='story-footer';editorHelp.textContent='Открой любую сцену и нажми «Редактор» в правом верхнем углу. Изменения хранятся локально; экспорт JSON переносит настройки. Сюжетные допуски сохраняются.';const catalogButton=document.createElement('button');catalogButton.type='button';catalogButton.textContent='Редактор всех сцен';catalogButton.onclick=()=>window.algarSceneCatalog?.open();scroll.prepend(editorHelp,catalogButton);window.addEventListener('algar:scene-catalog-change',()=>{if(!screen.hidden){render();scroll.prepend(editorHelp,catalogButton);}});launch.addEventListener('click',()=>window.algarSceneNavigator?.open('story'));close.addEventListener('click',()=>hide());
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!screen.hidden){e.preventDefault();hide();}});
 window.addEventListener('algar:catalog-open-scene',()=>hide(false));document.addEventListener('algar-story-ready',()=>{launch.disabled=typeof window.algarStoryJump!=='function';});
})();
