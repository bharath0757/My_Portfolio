import { chapterFromHash } from './grantha-page.mjs';

/** Progressive enhancement: HTML is complete before either WebGL module loads. */
export function initGrantha() {
  initDocumentViewer();
  const workspace=document.querySelector('.grantha-workspace');
  if(!workspace)return;
  const sections=[...workspace.querySelectorAll('[data-chapter]')],ids=sections.map(s=>s.id);
  const body=document.body,html=document.documentElement;
  const bookmarks=[...workspace.querySelectorAll('.bookmark-nav a')];
  const previous=workspace.querySelector('[data-page-previous]'),next=workspace.querySelector('[data-page-next]');
  const announcement=workspace.querySelector('.page-announcement');
  const navigation=workspace.querySelector('.book-navigation');
  const workspaceObserver=new IntersectionObserver(entries=>workspace.classList.toggle('in-view',entries[0].isIntersecting),{rootMargin:'0px 0px -30% 0px'});
  workspaceObserver.observe(workspace);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),small=matchMedia('(max-width: 700px)');
  let reader=false,current=Math.max(0,chapterFromHash(location.hash,ids)),busy=false,sequence=0,pavilion=null,pageTurn=null,disposed=false;
  const work=sections.find(s=>s.id==='work'),collection=work.querySelector('.collection-details'),spreads=[...work.querySelectorAll('.project-row'),collection||work.querySelector('.project-explorer')];
  let spread=spreads.length-1;
  const spreadNav=document.createElement('nav');spreadNav.className='spread-nav';spreadNav.setAttribute('aria-label','Project spreads');
  const spreadButtons=spreads.map((node,i)=>{const button=document.createElement('button');button.type='button';button.className='button button-outline';button.textContent=i===spreads.length-1?'All projects':node.querySelector('h3').textContent;button.addEventListener('click',()=>showSpread(i));spreadNav.append(button);return button;});
  work.querySelector('.chapter-intro').after(spreadNav);
  const still=()=>reduced.matches||html.dataset.motion==='paused';
  try{reader=localStorage.getItem('grantha-reader')==='true';}catch{}
  const focusChapter=()=>sections[current].querySelector('h2').focus({preventScroll:true});
  const scrollTo=element=>element.scrollIntoView({behavior:'instant',block:'start'});
  function sync(){
    body.classList.toggle('reader-mode',reader);body.classList.add('grantha-enhanced');
    sections.forEach((section,i)=>{section.hidden=!reader&&i!==current;});
    spreads.forEach((node,i)=>{node.hidden=!reader&&i!==spread;});spreadNav.hidden=reader;
    if(collection)collection.open=reader||spread===spreads.length-1;
    spreadButtons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===spread)));
    bookmarks.forEach((a,i)=>{if(i===current)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    previous.disabled=current===0;next.disabled=current===sections.length-1;navigation.hidden=reader;
    announcement.textContent=`Chapter ${String(current+1).padStart(2,'0')} of ${sections.length} · ${sections[current].querySelector('h2').textContent}`;
    document.querySelectorAll('[data-reader-toggle]').forEach(button=>{button.textContent=reader?'Immersive Grantha':'Quick Reader';button.setAttribute('aria-pressed',String(reader));});
  }
  async function showSpread(index){
    if(busy||index<0||index>=spreads.length)return;
    const ticket=++sequence;busy=true;scrollTo(workspace);
    if(pageTurn&&!still()&&!small.matches&&!reader)await pageTurn.turn({direction:index>spread?1:-1,title:spreadButtons[index].textContent});
    if(ticket!==sequence)return;spread=index;busy=false;sync();
    announcement.textContent=`The creations · ${spreadButtons[index].textContent}`;focusChapter();
  }
  function setHash(id){if(location.hash!==`#${id}`)history.pushState(null,'',`#${id}`);}
  async function go(index,{turn=false,focus=true,history=true}={}){
    if(index<0||index>=sections.length||disposed)return;
    if(turn&&busy)return;
    const ticket=++sequence,old=current;
    if(!turn){pageTurn?.stop();pavilion?.stop();busy=false;}
    if(turn&&!pageTurn&&!still()&&!small.matches&&!reader)await loadScene();
    if(ticket!==sequence)return;
    if(turn&&pageTurn&&!still()&&!small.matches&&!reader){
      busy=true;workspace.setAttribute('aria-busy','true');
      scrollTo(workspace);
      try{await pageTurn.turn({direction:index>old?1:-1,title:sections[index].querySelector('h2').textContent});}catch{pageTurn?.dispose();pageTurn=null;}
      if(ticket!==sequence)return;
    }
    current=index;busy=false;workspace.removeAttribute('aria-busy');sync();
    if(history)setHash(ids[current]);
    if(reader)scrollTo(sections[current]);else scrollTo(workspace);
    if(focus)focusChapter();
  }
  async function open(event){
    event.preventDefault();if(busy)return;
    const ticket=++sequence;busy=true;
    const button=event.currentTarget;button.textContent='Opening… Skip animation';
    button.dataset.skippable='true';
    try{await loadScene();if(ticket===sequence)await pavilion?.setOpen(true,still()||small.matches||reader);}catch{/* HTML book remains available. */}
    button.textContent='Open the Grantha ↗';delete button.dataset.skippable;
    if(ticket!==sequence)return;busy=false;await go(0);
  }
  document.querySelector('[data-open-grantha]')?.addEventListener('click',event=>{
    if(event.currentTarget.dataset.skippable){event.preventDefault();pavilion?.stop();busy=false;go(0);return;}
    open(event);
  });
  document.querySelectorAll('a[href^="#"]').forEach(a=>{
    if(a.hasAttribute('data-open-grantha'))return;
    a.addEventListener('click',event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      const index=chapterFromHash(a.hash,ids);
      if(index<0)return;
      event.preventDefault();workspace.querySelector('.contents-menu').open=false;go(index);
    });
  });
  // Main navigation uses relative home links and retains the original anchors.
  document.querySelectorAll('.navigation a,.nav-contact').forEach(a=>a.addEventListener('click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const url=new URL(a.href),index=chapterFromHash(url.hash,ids);
    if(url.pathname===location.pathname&&index>=0){event.preventDefault();go(index);}
  }));
  document.querySelector('[data-close-grantha]').addEventListener('click',async event=>{
    event.preventDefault();++sequence;pageTurn?.stop();busy=false;workspace.removeAttribute('aria-busy');setHash('top');scrollTo(document.querySelector('.grantha-entrance'));
    await pavilion?.setOpen(false,still()||small.matches);document.querySelector('[data-open-grantha]').focus({preventScroll:true});
  });
  document.querySelectorAll('[data-reader-toggle]').forEach(button=>button.addEventListener('click',()=>{
    ++sequence;pageTurn?.stop();pavilion?.stop();busy=false;workspace.removeAttribute('aria-busy');reader=!reader;
    try{localStorage.setItem('grantha-reader',String(reader));}catch{}
    sync();scrollTo(reader?sections[current]:workspace);focusChapter();
  }));
  previous.addEventListener('click',()=>go(current-1,{turn:true}));next.addEventListener('click',()=>go(current+1,{turn:true}));
  workspace.addEventListener('keydown',event=>{
    if(reader||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||event.target.closest('input,textarea,select,[contenteditable],summary,details[open]'))return;
    if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();go(current+(event.key==='ArrowRight'?1:-1),{turn:true});}
    if(event.key==='Escape'){workspace.querySelector('.contents-menu').open=false;pageTurn?.stop();pavilion?.stop();}
  });
  const corner=workspace.querySelector('.corner-turn');let drag=null,dragged=false;
  corner.addEventListener('pointerdown',event=>{if(reader||busy)return;drag={x:event.clientX,y:event.clientY,progress:0,direction:1};dragged=false;corner.setPointerCapture(event.pointerId);});
  corner.addEventListener('pointermove',event=>{
    if(!drag||reader||busy)return;
    const dx=event.clientX-drag.x;drag.direction=dx<0?1:-1;
    if(current+drag.direction<0||current+drag.direction>=sections.length)return;
    drag.progress=Math.min(.9,Math.abs(dx)/Math.max(250,workspace.clientWidth*.55));
    if(pageTurn&&!still()&&Math.abs(dx)>8)pageTurn.drag(drag.progress,drag.direction,sections[current+drag.direction].querySelector('h2').textContent);
  });
  corner.addEventListener('pointerup',async event=>{
    if(!drag)return;const dx=event.clientX-drag.x,state=drag;dragged=Math.abs(dx)>35;drag=null;
    if(dragged&&pageTurn&&!still()){
      const ticket=++sequence;busy=true;await pageTurn.finishDrag(state.progress,state.direction);
      if(ticket!==sequence)return;busy=false;go(current+state.direction);
    }else if(dragged)go(current+(dx<0?1:-1),{turn:true});else pageTurn?.stop();
  });
  corner.addEventListener('pointercancel',()=>{drag=null;pageTurn?.stop();});
  corner.addEventListener('click',()=>{if(!dragged)go(current+1,{turn:true});dragged=false;});
  let touch=null;
  workspace.addEventListener('touchstart',event=>{if(reader||event.target.closest('a,button,input,summary,select,textarea'))return;const t=event.touches[0];touch={x:t.clientX,y:t.clientY};},{passive:true});
  workspace.addEventListener('touchend',event=>{if(!touch)return;const t=event.changedTouches[0],dx=t.clientX-touch.x,dy=t.clientY-touch.y;touch=null;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.6)go(current+(dx<0?1:-1),{turn:true});},{passive:true});
  const onHistory=()=>{const i=chapterFromHash(location.hash,ids);if(i>=0)go(i,{history:false});else if(location.hash==='#top'||!location.hash){++sequence;pageTurn?.stop();busy=false;workspace.removeAttribute('aria-busy');scrollTo(document.querySelector('.grantha-entrance'));}};
  addEventListener('popstate',onHistory);addEventListener('hashchange',onHistory);
  const motionObserver=new MutationObserver(()=>{if(still()){pageTurn?.stop();pavilion?.stop();}});motionObserver.observe(html,{attributes:true,attributeFilter:['data-motion']});
  sync();
  delete html.dataset.granthaBoot;
  if(chapterFromHash(location.hash,ids)>=0)requestAnimationFrame(()=>{if(reader)scrollTo(sections[current]);else scrollTo(workspace);});
  const fail=()=>{document.querySelector('#pavilion').classList.remove('is-ready');document.querySelector('.scene-status').textContent='3D is unavailable. The complete HTML manuscript and Quick Reader are ready.';};
  let scenePromise=null;
  async function loadScene(){
    if(disposed||reader||navigator.connection?.saveData)return;
    if(scenePromise)return scenePromise;
    scenePromise=(async()=>{try{
      const module=await import('./grantha-scene.js');if(disposed)return;
      pavilion=await module.createPavilion(document.querySelector('#pavilion-canvas'),{name:document.querySelector('.author-page h3').textContent,onFailure:fail});
      if(disposed){pavilion.dispose();pavilion=null;return;}
      document.querySelector('#pavilion').classList.add('is-ready');
      if(!small.matches)pageTurn=module.createPageTurn(workspace.querySelector('.page-turn-canvas'));
    }catch{fail();}})();
    return scenePromise;
  }
  // A real scene render is the lightweight entrance poster. WebGL starts on
  // intent, so reading and navigation never wait for shader compilation.
  document.querySelector('[data-open-grantha]')?.addEventListener('pointerenter',loadScene,{once:true});
  document.querySelector('[data-open-grantha]')?.addEventListener('focus',loadScene,{once:true});
  document.querySelectorAll('[data-reader-toggle]').forEach(button=>button.addEventListener('click',()=>{if(!reader&&!pavilion)loadScene();}));
  addEventListener('pagehide',event=>{if(event.persisted){pageTurn?.stop();pavilion?.stop();return;}disposed=true;++sequence;motionObserver.disconnect();workspaceObserver.disconnect();pavilion?.dispose();pageTurn?.dispose();removeEventListener('popstate',onHistory);removeEventListener('hashchange',onHistory);},{once:true});
}

function initDocumentViewer(){
  const links=[...document.querySelectorAll('a[href]')].filter(a=>{
    const url=new URL(a.href,location.href);
    return url.origin===location.origin&&/\.(?:png|jpe?g|webp)$/i.test(url.pathname)&&(/\/assets\/certificates\//.test(url.pathname)||a.closest('.project-gallery'));
  });
  if(!links.length||!('HTMLDialogElement' in window))return;
  const dialog=document.createElement('dialog');dialog.className='document-viewer';dialog.setAttribute('aria-labelledby','document-viewer-title');
  const bar=document.createElement('div');bar.className='document-viewer-bar';
  const title=document.createElement('h2');title.id='document-viewer-title';title.textContent='Original document';
  const close=document.createElement('button');close.type='button';close.className='button button-outline';close.textContent='Close preview';
  const original=document.createElement('a');original.className='button button-outline';original.textContent='Open original ↗';original.target='_blank';original.rel='noopener noreferrer';
  original.href=links[0].href;
  const picture=document.createElement('img');picture.alt='';bar.append(title,original,close);dialog.append(bar,picture);document.body.append(dialog);
  let trigger=null;
  links.forEach(link=>link.addEventListener('click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();trigger=link;
    const heading=link.closest('.learning-entry,article,figure,section')?.querySelector('h3,h4,h2,figcaption,strong');
    title.textContent=heading?.textContent||link.querySelector('img')?.alt||'Original document';
    picture.alt=title.textContent;picture.src=link.href;original.href=link.href;dialog.showModal();close.focus();
  }));
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{picture.removeAttribute('src');trigger?.focus({preventScroll:true});});
  dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();});
}
