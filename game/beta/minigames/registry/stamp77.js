(() => {
  'use strict';
  const codes={crystals:1784,artifacts:2457,people:3612,permits:4986};
  const names={ru:'ККМН',en:'RCMO',es:'CRSM'};
  function language(){try{return (window.parent.document.documentElement.lang||document.documentElement.lang||'ru').split('-')[0]}catch(e){return (document.documentElement.lang||'ru').split('-')[0]}}
  function newStamp(kind){
    if(!Object.prototype.hasOwnProperty.call(codes,kind))return '';
    const lang=language(),num=new Intl.NumberFormat(lang,{useGrouping:false}),label=(names[lang]||names.ru)+'-'+num.format(2)+' · '+num.format(codes[kind]);
    return `<svg class="stamp77" viewBox="0 0 480 480" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}"><defs><path id="stamp77arc" d="M 39 240 A 201 201 0 0 0 441 240"/></defs><image href="../../assets/registry/stamps77/${kind}.png?v=077" width="480" height="480"/><text fill="#583346" opacity=".88" font-family="Georgia, Times New Roman, serif" font-size="25" font-weight="bold" letter-spacing="1.7" text-anchor="middle"><textPath href="#stamp77arc" startOffset="50%">${label}</textPath></text></svg>`;
  }
  if(typeof stamp==='function')stamp=newStamp;
  const paper=document.querySelector('.paper'), target=document.getElementById('paperStamp');
  if(paper&&target&&codes[paper.dataset.kind])target.innerHTML=newStamp(paper.dataset.kind);
})();
