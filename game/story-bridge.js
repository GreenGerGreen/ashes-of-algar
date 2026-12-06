/* Adapter invoked INSIDE the existing prologue controller, so no duplicate
   scene engine or alternative plot logic is introduced. */
// Author-approved stress also applies to inflected forms and future dialogue rows.
const stressAlan = text => typeof text==='string' ? text.replace(/Алан(?=(?:а|у|ом|е)?(?:[^А-ЯЁа-яё]|$))/gu,'А́лан') : text;
for(const row of script)row[3]=stressAlan(row[3]);
for(const row of katrinDialogue)row[2]=stressAlan(row[2]);
// Do not advertise a clue that has already been read, but retain its hotspot.
const showNotePoint118=showNotePoint;
showNotePoint=function(...args){const result=showNotePoint118.apply(this,args);if(noteRead){nav.querySelector('[data-look="note"]')?.classList.add('note-read');}return result;};
// The exact original letter is decoded before the menu is unlocked. No placeholder sheet in Russian.
const letter119=noteModal.querySelector('img');
let letterReady119=false;
window.algarNoteReady=new Promise(resolve=>{
  const finish=async(ok)=>{letter119.removeEventListener('load',onLoad);letter119.removeEventListener('error',onError);if(ok&&letter119.decode){try{await letter119.decode()}catch{ok=letter119.naturalWidth>0}}letterReady119=!!ok;resolve(letterReady119);};
  const onLoad=()=>finish(true),onError=()=>finish(false);
  letter119.addEventListener('load',onLoad,{once:true});letter119.addEventListener('error',onError,{once:true});letter119.src=noteLetterScene;
  if(letter119.complete)finish(letter119.naturalWidth>0);
});
const openNote119=openNote;
openNote=function(...args){
  const result=openNote119.apply(this,args);if(mode!=='note-reading')return result;
  const showLetter=()=>{
    if(mode!=='note-reading'||noteModal.hidden||lang!=='ru')return;
    if(!letterReady119){letter119.hidden=true;letter119.style.display='none';const txt=noteModal.querySelector('p');txt.hidden=false;txt.textContent=noteWords.ru.message;noteModal.dataset.noteStyle='text';}
    noteModal.classList.remove('note-wait119');
  };
  noteModal.dataset.noteStyle=lang==='ru'?'cutout':'text';
  noteModal.classList.toggle('note-wait119',lang==='ru'&&!letterReady119);
  if(lang==='ru'){if(letterReady119)showLetter();else window.algarNoteReady.then(showLetter);}
  return result;
};
window.algarStoryJump = function(target) {
  const valid = ['arrival','guard','guard-talk','guard-denial','guard-repeat','inspect-alan','inspect-crest','note-blocked','hall','hall-before','hall-common','hall-exit','hall-admin-blocked','admin','admin-deputy','admin-records','admin-registration','katrin','empty-guard','note-reading','note-reaction','note-returned','journal','door','entry','dark','room','switch-dark','switch-ready','switch-lit','repeat-dark','repeat-lit','seated'];
  if(!valid.includes(target))throw new Error('Unknown story checkpoint: '+target);
  if(prologueActive)leave();
  // Use the ordinary start routine for initialization, but cancel its opening walk
  // before the next animation frame. A selected checkpoint starts immediately.
  const starting=start();
  if(target==='arrival')return starting;
  ++token;stopEffects();cleanNav();busy=false;
  guardDenied=!['guard','guard-talk','guard-denial','inspect-alan','note-blocked','hall-before','hall-common','hall-exit','hall-admin-blocked'].includes(target);
  // Optional clue is not automatically acquired on the main path.
  corridorOccupied=!['empty-guard','note-reading','note-reaction','note-returned','journal'].includes(target);
  noteDiscovered=['note-blocked','note-reading','note-reaction','note-returned','journal'].includes(target);
  noteRead=false;journalEntries=[];
  switch(target){
    case 'guard':setScene(2);showGuard();break;
    case 'guard-talk':show(0);break;
    case 'guard-denial':show(guardRefusalIndex);break;
    case 'guard-repeat':showGuardRepeat();break;
    case 'inspect-alan':setScene(2);showGuard();guardLook('alan');break;
    case 'inspect-crest':setScene(2);showGuard();guardLook('crest');break;
    case 'note-blocked':setScene(2);showGuard();guardLook('note');break;
    case 'hall':case 'hall-before':showHall();break;
    case 'hall-common':showHall();hallLine('commonLine');break;
    case 'hall-exit':showHall();hallLine('commonHallLine');break;
    case 'hall-admin-blocked':showHall();hallLine('adminLineBefore');break;
    case 'admin':showAdmin();break;
    case 'admin-deputy':showAdmin();adminPlaceholder('deputy');break;
    case 'admin-records':showAdmin();adminPlaceholder('records');break;
    case 'admin-registration':showAdmin();adminPlaceholder('registration');break;
    case 'katrin':showAdmin();openKatrin();break;
    case 'empty-guard':setScene(2);showGuard();break;
    case 'note-reading':setScene(2);showGuard();openNote();break;
    case 'note-reaction':setScene(2);showGuard();openNote();closeNote();break;
    case 'note-returned':setScene(2);showGuard();openNote();closeNote();showGuard();break;
    case 'journal':setScene(2);showGuard();openNote();closeNote();showGuard();openJournal();break;
    case 'door':show(script.findIndex(r=>r[0]===4));break;
    case 'entry':show(script.findIndex(r=>r[0]===5));break;
    case 'dark':show(script.findIndex(r=>r[0]===6));break;
    case 'room':show(script.findIndex(r=>r[0]===7));break;
    case 'switch-dark':show(script.length-2);break;
    case 'switch-ready':show(script.length-1);break;
    case 'switch-lit':
    case 'repeat-dark':
    case 'repeat-lit': {
      show(script.length-1);mode='light';dialog.hidden=true;
      const n=target==='switch-lit'?9:target==='repeat-dark'?10:11;
      const lit=n===9||n===11;
      setScene(n);lightSwitch.hidden=false;
      lightSwitch.setAttribute('aria-pressed',String(lit));
      lightSwitch.setAttribute('aria-label',(lit?{ru:'Выключить свет',en:'Turn off the light',es:'Apagar la luz'}:{ru:'Включить свет',en:'Turn on the light',es:'Encender la luz'})[lang]);
      repeatLightCount=0;updateChairUI();if(n===11)lightReaction();break;
    }
    case 'seated':show(script.length-1);chairSeated=true;mode='seated';setScene(12);lightSwitch.hidden=true;lightSwitch.classList.remove('p-pulse','p-pressed');showSeatedOpening();updateChairUI();break;
  }
  return starting;
};
