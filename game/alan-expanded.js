/* Algar: expanded Alan dialogue sprites. Additive module; does not change scenario or game state. */
(() => {
  'use strict';
  const original = document.getElementById('p-alan');
  const root = document.getElementById('prologue');
  const dialogue = document.getElementById('p-dialogue');
  const line = document.getElementById('p-text');
  if (!original || !root || !dialogue || !line || original.tagName !== 'CANVAS') return;
  const originalCtx = original.getContext('2d');
  if (!originalCtx || typeof originalCtx.getTransform !== 'function') return;
  const anchors = {"new": {"1": {"headX": 0.46031, "beltY": 0.40708}, "2": {"headX": 0.53653, "beltY": 0.40788}, "3": {"headX": 0.4489, "beltY": 0.41569}, "4": {"headX": 0.42596, "beltY": 0.38048}, "5": {"headX": 0.46336, "beltY": 0.38171}, "6": {"headX": 0.36472, "beltY": 0.37986}, "7": {"headX": 0.36985, "beltY": 0.38878}, "8": {"headX": 0.30618, "beltY": 0.38872}, "9": {"headX": 0.46408, "beltY": 0.39229}, "10": {"headX": 0.39711, "beltY": 0.40119}, "11": {"headX": 0.46237, "beltY": 0.39643}, "12": {"headX": 0.35136, "beltY": 0.40079}, "13": {"headX": 0.45961, "beltY": 0.36157}, "14": {"headX": 0.43351, "beltY": 0.3581}, "15": {"headX": 0.47179, "beltY": 0.36522}}, "old": {"1": {"headX": 0.4488, "topY": 0.01288, "beltY": 0.738}, "2": {"headX": 0.56877, "topY": 0.0267, "beltY": 0.738}, "3": {"headX": 0.4853, "topY": 0.00425, "beltY": 0.738}, "4": {"headX": 0.58672, "topY": 0.01067, "beltY": 0.738}, "5": {"headX": 0.62027, "topY": 0.01569, "beltY": 0.738}, "6": {"headX": 0.55202, "topY": 0.00636, "beltY": 0.738}, "7": {"headX": 0.48785, "topY": 0.00636, "beltY": 0.738}}};
  const overlay = document.createElement('canvas');
  overlay.id = 'p-alan-expanded';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.width = original.width; overlay.height = original.height;
  overlay.style.cssText = 'position:absolute;inset:0;max-width:none;width:100%;height:100%;z-index:1;pointer-events:none;display:none;';
  original.insertAdjacentElement('afterend', overlay);
  const style = document.createElement('style');
  style.textContent = '#p-alan.alan-expanded-replaced{visibility:hidden!important}';
  document.head.appendChild(style);
  const ctx = overlay.getContext('2d');
  if (!ctx) { overlay.remove(); return; }
  let last = null, queued = false;
  const images = new Map();
  const normalize = s => String(s || '').toLocaleLowerCase().replace(/ё/g, 'е').replace(/[’‘]/g,"'").trim();
  const rules = [
    // Preserve the established arrival pose and the special document-check sprite.
    {speaker:'alan', id:0, re:/каор,\s*что тебе нужно|kaor,\s*what do you need|kaor,\s*¿?qué necesitas/u},
    {speaker:'irel', id:1, re:/мне бы пообщаться с задержанным|i'd like to speak with the detainee|me gustaría hablar con el detenido/u},
    {speaker:'alan', id:0, re:/дай посмотрю|списке допуска|let me see if you're on the access list|déjame ver si estás en la lista de acceso/u},
    {speaker:'alan', id:5, re:/так и знал|суешь нос не в свое дело|just as i thought|sticking your nose|lo sabía|metiendo las narices/u},
    {speaker:'irel', id:10, re:/будь душкой|be a sweetheart|sé un encanto/u},
    {speaker:'alan', id:14, re:/помнишь о своих проблемах|remember your problems|recuerdas tus problemas/u},
    {speaker:'irel', id:3, re:/мог и не напоминать|не напоминать лишний раз|you didn't have to remind me|no hacía falta que me lo recordaras/u},
    {speaker:'alan', id:3, re:/^(нет|no)[.!?…\s]*$/u},
    {speaker:'alan', id:15, re:/пока не покажешь|документ с допуском|until you show me an access permit|hasta que me enseñes un documento de autorización/u}
  ];
  function pick(speaker, message, originalId) {
    const t = normalize(message);
    for (const r of rules) if (r.speaker === speaker && r.re.test(t)) return r.id;
    // Dialogue not seen in the recovered source: follow only existing explicit speaking gestures.
    if (speaker === 'alan') return ({2:13,4:15,5:14})[originalId] || 0;
    return 0;
  }
  function reset() {
    overlay.style.display = 'none';
    if (original.classList.contains('alan-expanded-replaced')) original.classList.remove('alan-expanded-replaced');
  }
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; try { update(); } catch (_) { reset(); } });
  }
  function getImage(id) {
    if (!images.has(id)) {
      const image = new Image();
      image.decoding = 'async';
      image.onload = schedule;
      image.onerror = schedule;
      image.src = `assets/characters/alan/expanded/pose-${String(id).padStart(2,'0')}.webp`;
      images.set(id, image);
    }
    return images.get(id);
  }
  function update() {
    if (!last || root.hidden || dialogue.hidden || original.hidden || !line.textContent.trim()) { reset(); return; }
    const id = pick(dialogue.dataset.speaker, line.textContent, last.id);
    if (!id) { reset(); return; }
    const image = getImage(id);
    if (!image.complete || !image.naturalWidth) { reset(); return; }
    const old = anchors.old[last.id], next = anchors.new[id];
    if (!old || !next) { reset(); return; }
    const {x,y,w,h,m} = last;
    // Anchor the head and belt to the original game framing. Full-length sprites extend below the stage.
    const headX = x + w * old.headX;
    const topY = y + h * old.topY;
    const beltY = y + h * old.beltY;
    const height = (beltY-topY)/next.beltY;
    const width = image.naturalWidth/image.naturalHeight*height;
    if (!(height>0 && width>0 && Number.isFinite(width))) { reset(); return; }
    if (overlay.width!==original.width || overlay.height!==original.height) {
      overlay.width=original.width; overlay.height=original.height;
    }
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,overlay.width,overlay.height);
    ctx.setTransform(m.a,m.b,m.c,m.d,m.e,m.f);
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,headX-width*next.headX,topY,width,height);
    overlay.style.filter=getComputedStyle(original).filter;
    overlay.style.display='block';
    if (!original.classList.contains('alan-expanded-replaced')) original.classList.add('alan-expanded-replaced');
  }
  // Observe only the guard's own canvas; the original renderer and its state stay intact.
  const draw = originalCtx.drawImage.bind(originalCtx);
  const clear = originalCtx.clearRect.bind(originalCtx);
  originalCtx.drawImage = function(image,...args) {
    const result = draw(image,...args);
    try {
      const src = String(image.currentSrc || image.src || '');
      const match = /(?:^|\/)assets\/characters\/alan\/pose-([1-7])\.webp(?:[?#].*)?$/i.exec(src);
      if (!match) { last=null; schedule(); return result; }
      let x,y,w,h;
      if (args.length===2) [x,y,w,h]=[...args,image.naturalWidth,image.naturalHeight];
      else if (args.length===4) [x,y,w,h]=args;
      else if (args.length===8 && args[0]===0 && args[1]===0 && args[2]===image.naturalWidth && args[3]===image.naturalHeight) [x,y,w,h]=args.slice(4);
      else { last=null; schedule(); return result; }
      const m = originalCtx.getTransform();
      if ([x,y,w,h,m.a,m.b,m.c,m.d,m.e,m.f].every(Number.isFinite) && w>0 && h>0) last={id:Number(match[1]),x,y,w,h,m};
      else last=null;
      schedule();
    } catch (_) { last=null; schedule(); }
    return result;
  };
  originalCtx.clearRect = function(...args) {
    const result = clear(...args);
    last=null; schedule(); return result;
  };
  const observer = new MutationObserver(schedule);
  observer.observe(dialogue,{attributes:true,childList:true,subtree:true,characterData:true,attributeFilter:['hidden','data-speaker','class']});
  observer.observe(original,{attributes:true,attributeFilter:['hidden','class','width','height']});
  observer.observe(root,{attributes:true,attributeFilter:['hidden']});
  original.addEventListener('transitionend', schedule);
  [1,3,5,10,13,14,15].forEach(getImage);
  schedule();
})();
