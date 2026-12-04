import {paginate,pageDimensions,settleGesture,paperSvg,wrapText} from './grantha-layout.mjs';
import {chapters} from './grantha-template.mjs';
import {matchesProject,PROJECT_FILTERS} from './project-filter.mjs';
import {createBookRenderer} from './grantha-renderer.js';

const text=node=>node.textContent.replace(/\s+/g,' ').trim();
function absolute(value,base){try{return new URL(value,base).href;}catch{return '';}}

/** Read the existing generated content, including case-study evidence. */
export function extractBlocks(root,base){
  const blocks=[];let count=0;
  const add=block=>blocks.push({...block,anchor:String(count++)});
  function visit(node){
    if(node.nodeType!==1)return;const tag=node.tagName.toLowerCase();
    if(node.matches('nav,script,style,.folio-foot,.chapter-heading,.project-controls,.achievement-controls,.project-empty,.achievement-empty,.chapter-ornament,.author-monogram,.journey-rosette,.case-end,.back-link,.book-navigation,.achievement-emblem,.service-illustration'))return;
    if(node.matches('.architecture-tabs')){add({type:'diagram',dialog:'diagram-'+count,detail:node.closest('.architecture')?.outerHTML,html:node.outerHTML,alt:'Open the original interactive architecture diagram',ratio:900/Math.max(290,Math.ceil(node.querySelectorAll('[role=tab]').length/3)*145)});return;}
    if(tag==='img'){add({type:'image',src:absolute(node.getAttribute('src'),base),href:absolute(node.closest('a')?.getAttribute('href')||node.getAttribute('src'),base),alt:node.alt||'Original image',ratio:Number(node.getAttribute('width')||1200)/Number(node.getAttribute('height')||800)});return;}
    if(tag==='svg'){
      if(node.closest('a,button,.service-illustration'))return;
      const clone=node.cloneNode(true);clone.setAttribute('xmlns','http://www.w3.org/2000/svg');add({type:'image',src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(clone.outerHTML),alt:node.querySelector('title')?.textContent||'Existing project illustration',ratio:1.7});return;
    }
    if(node.matches('.tags')){add({type:'text',text:[...node.children].map(text).join(' · ')});return;}
    if(/^h[1-6]$/.test(tag)){add({type:'heading',text:text(node)});return;}
    if(['p','li','dt','dd','pre','figcaption'].includes(tag)){
      if(text(node))add({type:'text',text:(tag==='li'?'• ':'')+(tag==='pre'?node.textContent:text(node))});node.querySelectorAll('a[href]').forEach(a=>add({type:'link',text:text(a),href:absolute(a.getAttribute('href'),base)}));return;
    }
    if(tag==='a'){if(node.querySelector('img')){node.querySelectorAll('img').forEach(visit);return;}if(text(node))add({type:'link',text:text(node),href:absolute(node.getAttribute('href'),base)});return;}
    if(tag==='button'){if(node.dataset.copyEmail)add({type:'link',text:'Email '+node.dataset.copyEmail,href:'mailto:'+node.dataset.copyEmail});return;}
    if(tag==='summary'){add({type:'heading',text:text(node)});return;}
    if(!node.children.length&&text(node)&&!node.matches('[aria-hidden=true]')){add({type:'text',text:text(node)});return;}
    [...node.children].forEach(visit);
  }
  visit(root);return blocks;
}

export async function initContinuousBook(){
  const originalMain=document.querySelector('main');if(!document.querySelector('.grantha-workspace,.case-body')||!originalMain)return;
  const originalPath=location.pathname,baseURL=new URL(document.body.dataset.base||'./',location.href),homeURL=new URL('portfolio/',baseURL);
  // History changes the visible route, so pin original relative asset and document URLs first.
  document.querySelectorAll('a[href],link[href],img[src]').forEach(node=>{const attribute=node.hasAttribute('href')?'href':'src';node.setAttribute(attribute,absolute(node.getAttribute(attribute),location.href));});
  const brand=document.querySelector('.site-header .brand')?.innerHTML||'GB Profile';
  const shell=document.createElement('div');shell.className='continuous-shell';
  shell.innerHTML=`<header class="continuous-header"><a class="continuous-brand" href="${baseURL.href}" aria-label="GB Profile home">${brand}</a><nav aria-label="Book controls"><button type="button" class="book-contents-trigger" aria-haspopup="dialog">Contents</button><label class="sr-only" for="book-chapter">Chapter</label><select id="book-chapter"><option value="">Chapters</option>${chapters.map(([id,,label])=>`<option value="${id}">${label}</option>`).join('')}</select><a class="book-resume" hidden>Resume</a><a class="book-cv" hidden>CV</a><button type="button" data-book-reader>Quick Reader</button><button type="button" data-book-motion aria-pressed="false">Pause motion</button><button type="button" data-book-theme>Daylight / dusk</button></nav></header><div class="continuous-filter" hidden><label for="book-search">Find a project</label><input id="book-search" type="search" placeholder="Name or technology"><label class="sr-only" for="book-filter">Project category</label><select id="book-filter"></select><span class="book-result-count" role="status"></span></div><main id="book-stage" class="continuous-stage" tabindex="-1" aria-label="Interactive Engineering Grantha"><h1 class="sr-only">The Engineering Grantha</h1><canvas class="continuous-canvas" aria-hidden="true"></canvas><div class="continuous-cover" aria-hidden="true"><span>The Engineering</span><strong>Grantha</strong><span class="cover-name"></span><small>Rooted in heritage. Engineering the future.</small></div><div class="folio-surface folio-left" hidden></div><div class="folio-surface folio-right" hidden></div><nav class="continuous-bookmarks" aria-label="Chapter bookmarks" hidden>${chapters.map(([id,,label],i)=>`<button type="button" data-book-chapter="${id}" title="${label}"><span>${String(i+1).padStart(2,'0')}</span>${label}</button>`).join('')}</nav><div class="continuous-loading" role="status">Preparing your manuscript…</div></main><footer class="continuous-navigation"><button type="button" data-book-close hidden>Close book</button><button type="button" data-book-back hidden>Back to projects</button><button type="button" data-book-previous hidden>← Previous</button><button type="button" data-book-open>Open the Grantha</button><span class="turn-hint" hidden>Drag a corner or use Next</span><p class="continuous-announcement" role="status" aria-live="polite">Drag the cover to open</p><button type="button" data-book-next hidden>Next →</button></footer>`;
  document.body.insertBefore(shell,originalMain);document.body.classList.add('continuous-mode');originalMain.hidden=true;document.querySelector('.skip')?.setAttribute('href','#book-stage');delete document.documentElement.dataset.granthaBoot;
  const stage=shell.querySelector('.continuous-stage'),left=shell.querySelector('.folio-left'),right=shell.querySelector('.folio-right');
  const query=selector=>shell.querySelector(selector),announcement=query('.continuous-announcement'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let initialAction=null;const rememberInitialAction=event=>{const button=event.target.closest('button');if(button||stage.contains(event.target)){event.preventDefault();event.stopImmediatePropagation();initialAction=button||query('[data-book-open]');announcement.textContent='Loading portfolio content…';}};shell.addEventListener('click',rememberInitialAction,true);
  let graphicsStarted=false,reader=false,open=false,moving=false,renderer=null,disposed=false,sequence=0,pending=null,gesture=null,dragFrame=0,dimensions,viewport,revision=0,layoutSerial=0;
  let chapter='about',project=null,pageIndex=0,pages=[],blocks=[],title='About the author',returnState=null,category='All',search='',paperURL='',lastHistory=location.href;
  const destinations=new Map(),imageCache=new Map(),projectCache=new Map(),chapterBlocks=new Map(),diagrams=new Map();
  const measuring=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),font=size=>`${size}px Georgia, serif`,measure=(value,size)=>{measuring.font=font(size);return measuring.measureText(value).width;};
  const still=()=>reduced.matches||document.documentElement.dataset.motion==='paused';
  const setBusy=value=>{moving=value;shell.classList.toggle('is-moving',value);if(!value)shell.classList.remove('is-animating');stage.setAttribute('aria-busy',String(value));};
  let data,homeDocument;
  try{
    data=await fetch(new URL('content.json',baseURL)).then(r=>{if(!r.ok)throw new Error('Content unavailable');return r.json();});
    if(new URLSearchParams(location.search).get('preview')==='1'){try{const draft=JSON.parse(localStorage.getItem('cloud-lab-draft'));const {validateContent}=await import('./content.mjs');if(draft&&!validateContent(draft).length)data=draft;}catch{}}
    if(new URLSearchParams(location.search).get('preview')==='1'){const {renderHome}=await import('./templates.mjs');homeDocument=new DOMParser().parseFromString(renderHome(data,baseURL.href),'text/html');}else homeDocument=document.querySelector('.grantha-workspace')?document:new DOMParser().parseFromString(await fetch(homeURL).then(r=>r.text()),'text/html');
  }catch{shell.remove();document.body.classList.remove('continuous-mode');originalMain.hidden=false;return;}
  for(const [id,,label]of chapters){const node=homeDocument.querySelector(`[data-chapter][id="${id}"]`);chapterBlocks.set(id,node?extractBlocks(node,homeDocument===document?location.href:homeURL):[{type:'heading',text:label}]);}
  const about=chapterBlocks.get('about');const intro=about.findIndex((b,i)=>i>0&&b.type==='heading');if(intro>0)about.splice(intro,0,{type:'break'});
  query('.cover-name').textContent=data.profile.name;
  for(const [selector,value]of [['.book-resume',data.profile.resume],['.book-cv',data.profile.cv]])if(value){query(selector).href=absolute(value,baseURL);query(selector).hidden=false;query(selector).target='_blank';query(selector).rel='noopener noreferrer';}
  for(const value of ['All',...PROJECT_FILTERS]){const option=document.createElement('option');option.value=value;option.textContent=value;query('#book-filter').append(option);}

  function directory(){
    const selected=data.projects.filter(p=>matchesProject(p.filters||[],[p.name,p.description,p.tags?.join(' '),p.tools?.join(' ')].join(' ').toLowerCase(),category,search));query('.book-result-count').textContent=`${selected.length} of ${data.projects.length} projects`;
    return selected.length?selected.flatMap(p=>[{type:'heading',text:p.name,anchor:p.slug},{type:'text',text:p.summary,anchor:p.slug},{type:'text',text:[p.featured!==false?'Featured project':'',p.category,p.status].filter(Boolean).join(' · '),anchor:p.slug},{type:'link',text:'Open '+p.name+' →',href:new URL(`projects/${p.slug}/`,baseURL).href,anchor:p.slug}]):[{type:'heading',text:'No projects found'},{type:'text',text:'Try another name, technology or category.'}];
  }
  async function projectBlocks(slug){
    if(projectCache.has(slug))return projectCache.get(slug);const record=data.projects.find(p=>p.slug===slug);if(!record)throw new Error('Project not found');const url=new URL(`projects/${slug}/`,baseURL);let doc;
    if(document.body.dataset.page===slug)doc=document;
    else if(new URLSearchParams(location.search).get('preview')==='1'){const {renderProject}=await import('./templates.mjs');doc=new DOMParser().parseFromString(renderProject(data,record,baseURL.href),'text/html');}
    else{const response=await fetch(url,{signal:AbortSignal.timeout(10000)});if(!response.ok)throw new Error('Could not load the project. Try again.');doc=new DOMParser().parseFromString(await response.text(),'text/html');}
    const result=extractBlocks(doc===document?originalMain:doc.querySelector('main'),url);projectCache.set(slug,result);if(projectCache.size>6)projectCache.delete(projectCache.keys().next().value);return result;
  }
  async function imageFor(src){if(imageCache.size>=24&&!imageCache.has(src))imageCache.delete(imageCache.keys().next().value);if(!imageCache.has(src))imageCache.set(src,(async()=>{const img=new Image();img.crossOrigin='anonymous';img.src=src;let timer;try{await Promise.race([img.decode(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Image unavailable')),5000);})]);return img;}catch{return null;}finally{clearTimeout(timer);}})());return imageCache.get(src);}
  async function diagramImage(item){
    if(item.src)return item.src;
    const box=document.createElement('div');box.className='book-diagram-measure';box.setAttribute('aria-hidden','true');box.innerHTML=item.html;box.querySelectorAll('[hidden]').forEach(n=>n.hidden=false);document.body.append(box);
    const source=box.firstElementChild,rect=source.getBoundingClientRect(),escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
    const parts=[`<rect width="100%" height="100%" fill="#fff9ec"/>`];
    // Preserve the original connector paths and node geometry; avoid foreignObject,
    // whose browser security boundary prevents transferring its bitmap to a worker.
    for(const original of source.querySelectorAll('svg')){
      const clone=original.cloneNode(true),nodes=[original,...original.querySelectorAll('*')],copies=[clone,...clone.querySelectorAll('*')],bounds=original.getBoundingClientRect();
      nodes.forEach((node,i)=>{const css=getComputedStyle(node);for(const key of ['fill','stroke','stroke-width','stroke-opacity','opacity'])copies[i].setAttribute(key,css.getPropertyValue(key));});
      clone.setAttribute('x',bounds.x-rect.x);clone.setAttribute('y',bounds.y-rect.y);clone.setAttribute('width',bounds.width);clone.setAttribute('height',bounds.height);clone.removeAttribute('class');parts.push(clone.outerHTML);
    }
    for(const button of source.querySelectorAll('[role=tab]')){
      const bounds=button.getBoundingClientRect(),css=getComputedStyle(button);parts.push(`<rect x="${bounds.x-rect.x}" y="${bounds.y-rect.y}" width="${bounds.width}" height="${bounds.height}" fill="${css.backgroundColor}" stroke="${css.borderTopColor}"/>`);
      for(const label of button.children){const b=label.getBoundingClientRect(),style=getComputedStyle(label),size=parseFloat(style.fontSize)||14;measuring.font=`${size}px Arial`;const lines=wrapText(text(label),b.width,t=>measuring.measureText(t).width);for(const [i,line]of lines.entries())parts.push(`<text x="${b.x-rect.x}" y="${b.y-rect.y+size+i*(size*1.4)}" font-family="Arial,sans-serif" font-size="${size}" fill="${style.color}">${escape(line)}</text>`);}
    }
    box.remove();const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(rect.width)}" height="${Math.ceil(rect.height)}">${parts.join('')}</svg>`;item.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);return item.src;
  }
  function indices(index=pageIndex){return dimensions.single?[index,index]:[index,index+1];}
  const rasterSize=()=>({width:dimensions.width,height:dimensions.height,scale:Math.min(2,Math.max(1,devicePixelRatio))});
  async function cacheSpread(index,model={pages,revision},engine=renderer){
    const keys=indices(index).map(i=>model.revision+':'+i);if(!engine)return keys;
    try{const missing=new Set(await engine.missing(keys));for(const i of new Set(indices(index))){const key=model.revision+':'+i;if(!missing.has(key))continue;const page=model.pages[i]||{items:[],title:'',number:0},images=[];
      for(const [itemIndex,item]of page.items.entries())if(item.type==='image'||item.type==='diagram'){const src=item.type==='diagram'?await diagramImage(item):item.src,img=await imageFor(src);if(img)try{images.push({index:itemIndex,bitmap:await createImageBitmap(img)});}catch{}}
      if(engine)await engine.cachePage({key,page,size:rasterSize(),images});else images.forEach(image=>image.bitmap.close());
    }}catch(error){graphicsFailed(error);}return keys;
  }
  function drawLeaf(element,index){
    element.replaceChildren();const page=pages[index];element.hidden=!open||!page||reader;if(!page)return;
    element.style.width=dimensions.width+'px';element.style.height=dimensions.height+'px';element.style.backgroundImage=`url("${paperURL}")`;
    const heading=document.createElement('h2');heading.className='folio-running-title';heading.textContent=page.title;heading.tabIndex=-1;element.append(heading);let group=null,last=null;
    page.items.forEach(item=>{
      if(item.type==='image'||item.type==='diagram'){
        group=null;last=null;const a=document.createElement('a');a.className='folio-original';a.style.cssText=`left:${item.x}px;top:${item.y}px;width:${item.width}px;height:${item.height}px`;a.href=item.href||item.src||'#';
        if(item.type==='diagram'){const id=item.dialog;diagrams.set(id,item.detail||item.html);a.dataset.diagram=id;a.href='#diagram';diagramImage(item).then(src=>{if(a.isConnected)a.querySelector('img').src=src;});}
        const img=document.createElement('img');img.alt=item.alt||'Original visual';if(item.src)img.src=item.src;a.append(img);element.append(a);return;
      }
      if(!group||last.anchor!==item.anchor||last.type!==item.type||item.y>last.y+last.lineHeight+2){
        group=document.createElement(item.type==='heading'?'h3':item.type==='link'?'a':'p');group.className='folio-text';group.style.cssText=`left:${item.x}px;top:${item.y}px;width:${item.width}px;font:${font(item.font)};line-height:${item.lineHeight}px`;
        if(item.type==='link'){group.href=item.href||'#';if(/^https?:/.test(group.href)&&(new URL(group.href).origin!==location.origin||/\.pdf(?:$|[?#])/i.test(group.href))){group.target='_blank';group.rel='noopener noreferrer';}if(item.dialog)group.dataset.diagram=item.dialog;}element.append(group);
      }
      const line=document.createElement('span');line.textContent=item.text;group.append(line);last=item;
    });
    const number=document.createElement('span');number.className='folio-number';number.textContent=String(index+1).padStart(2,'0');element.append(number);
  }
  let firstTurnHint=true,hintTimer;
  function sync(){
    shell.classList.toggle('is-open',open);shell.classList.toggle('single-leaf',dimensions.single);query('[data-book-open]').hidden=open;query('[data-book-close]').hidden=!open;
    query('[data-book-back]').hidden=!project||!open;query('[data-book-previous]').hidden=!open;query('[data-book-next]').hidden=!open;
    query('[data-book-previous]').disabled=!project&&pageIndex===0&&chapter==='about';query('[data-book-next]').disabled=!project&&pageIndex+(dimensions.single?1:2)>=pages.length&&chapter==='contact';
    query('.continuous-filter').hidden=!open||chapter!=='work'||!!project;query('#book-chapter').value=open?(project?'work':chapter):'';query('.continuous-bookmarks').hidden=!open||reader;query('.continuous-bookmarks').style.setProperty('--folio-width',dimensions.width+'px');query('.continuous-bookmarks').querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.bookChapter===(project?'work':chapter))));
    drawLeaf(left,pageIndex);drawLeaf(right,pageIndex+1);if(dimensions.single)right.hidden=true;
    const x=viewport.width/2,y=(viewport.height-dimensions.height)/2;left.style.left=(dimensions.single?x-dimensions.width/2:x-dimensions.width)+'px';right.style.left=x+'px';left.style.top=right.style.top=y+'px';
    shell.classList.toggle('can-advance',!query('[data-book-next]').disabled);
    shell.classList.toggle('can-reverse',!query('[data-book-previous]').disabled);
    const hint=query('.turn-hint');
    hint.hidden=!open||!firstTurnHint;
    if(!hint.hidden&&!hintTimer)hintTimer=setTimeout(()=>{
      firstTurnHint=false;
      hint.hidden=true;
    },6000);
    announcement.textContent=open?`${title} · ${pageIndex+1}${!dimensions.single&&pageIndex+1<pages.length?'–'+(pageIndex+2):''} / ${pages.length}`:'Drag the cover to open';query('.continuous-loading').hidden=true;
  }
  function resizeLayout(anchor=pages[pageIndex]?.anchor){
    const rect=stage.getBoundingClientRect();dimensions=pageDimensions(rect.width,rect.height);viewport={width:rect.width,height:rect.height,dpr:devicePixelRatio,hidden:document.hidden,pageWidth:dimensions.width,pageHeight:dimensions.height,single:dimensions.single};
    revision=++layoutSerial;diagrams.clear();for(const block of blocks)if(block.dialog)diagrams.set(block.dialog,block.detail||block.html);pages=paginate(blocks,{...dimensions,measure,title});pageIndex=Math.max(0,pages.findIndex(p=>p.items.some(i=>i.anchor===anchor)));if(!dimensions.single)pageIndex-=pageIndex%2;paperURL='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(paperSvg(dimensions.width,dimensions.height));sync();return viewport;
  }
  function writeHistory(){const url=new URL(project?`projects/${project}/`:(originalPath.includes('/projects/')?homeURL.pathname:originalPath),baseURL);if(!project)url.hash=chapter;url.searchParams.set('folio',pages[pageIndex]?.anchor||'0');if(new URLSearchParams(location.search).get('preview')==='1')url.searchParams.set('preview','1');if(url.href!==location.href)history.pushState(null,'',url);lastHistory=location.href;document.title=(project?title:data.profile.name)+' | The Engineering Grantha';}
  function focusLeaf(){left.querySelector('h2')?.focus({preventScroll:true});}
  function drain(){const task=pending;pending=null;if(task)task();}
  async function select(id,{slug=null,historyUpdate=true,anchor=null,focus=true}={}){
    const ticket=++sequence;pending=null;gesture=null;setBusy(true);renderer?.stop().catch?.(()=>{});
    try{const next=slug?await projectBlocks(slug):id==='work'?directory():chapterBlocks.get(id);if(ticket!==sequence)return;
      project=slug;chapter=id;title=slug?data.projects.find(p=>p.slug===slug).name:chapters.find(c=>c[0]===id)[2];blocks=next;open=true;resizeLayout(anchor);warmAssets();
      if(renderer){await renderer.resize(viewport);await renderer.paper(rasterSize());const keys=await cacheSpread(pageIndex);if(ticket!==sequence)return;await renderer.show(keys);if(ticket!==sequence)return;await renderer.open(1,{instant:true});}
      if(ticket!==sequence)return;sync();if(historyUpdate)writeHistory();if(focus)focusLeaf();
    }catch(error){announcement.textContent=error.message+' Quick Reader remains available.';}finally{if(ticket===sequence){setBusy(false);prewarm();}}
  }
  function warmAssets(dest=null){
    const model=dest?.model||{pages,chapter,project},start=dest?.index??pageIndex,stride=dimensions.single?1:2;
    const upcoming=model.pages.slice(start,start+stride*4);
    if(upcoming.length<stride*4&&!model.project){const next=chapters[chapters.findIndex(c=>c[0]===model.chapter)+1];if(next&&next[0]!=='work')upcoming.push(...paginate(chapterBlocks.get(next[0]),{...dimensions,measure,title:next[2]}).slice(0,stride*2));}
    // Start network decoding during the preceding turn, without painting or uploading
    // graphics while its geometry is moving. Residency remains bounded separately.
    const sources=[...new Set(upcoming.flatMap(page=>page.items.filter(item=>item.type==='image').map(item=>item.src)))].slice(0,6);
    for(const src of sources)imageFor(src);
  }
  function prewarm(){warmAssets();const generation=revision;setTimeout(async()=>{if(disposed||moving||generation!==revision)return;for(const dir of [-1,1]){const dest=await destination(dir);if(!dest||dest.close||moving||generation!==revision)continue;if(renderer)await cacheSpread(dest.index,dest.model||{pages,revision});}},120);}
  async function openBook(){if(moving)return;const ticket=++sequence;setBusy(true);try{if(renderer){await renderer.show(await cacheSpread(pageIndex));await renderer.open(1,{instant:still()});}if(ticket!==sequence)return;open=true;sync();writeHistory();focusLeaf();}finally{if(ticket===sequence){setBusy(false);prewarm();}}}
  async function closeBook(){const ticket=++sequence;pending=null;gesture=null;setBusy(true);try{if(renderer)await renderer.open(0,{instant:still()});if(ticket!==sequence)return;open=false;sync();const url=new URL(originalPath.includes('/projects/')?homeURL.pathname:originalPath,baseURL);url.hash='top';history.pushState(null,'',url);lastHistory=location.href;query('[data-book-open]').focus({preventScroll:true});}finally{if(ticket===sequence)setBusy(false);}}
  async function destination(direction){
    const key=revision+':'+pageIndex+':'+direction;if(destinations.has(key))return destinations.get(key);
    const result=await computeDestination(direction);destinations.set(key,result);if(destinations.size>4)destinations.delete(destinations.keys().next().value);return result;
  }
  async function computeDestination(direction){
    const stride=dimensions.single?1:2,index=pageIndex+direction*stride;
    if(index>=0&&index<pages.length)return {index,model:null};
    if(!project&&chapter==='about'&&direction<0)return {close:true};
    let id,next,slug=null,anchor=null;
    if(project){id='work';if(returnState){category=returnState.category;search=returnState.search;anchor=returnState.anchor;}next=directory();}
    else{const chapterIndex=chapters.findIndex(c=>c[0]===chapter)+direction;if(chapterIndex<0||chapterIndex>=chapters.length)return null;id=chapters[chapterIndex][0];next=id==='work'?directory():chapterBlocks.get(id);}
    const label=chapters.find(c=>c[0]===id)[2],newPages=paginate(next,{...dimensions,measure,title:label});
    let target=anchor?Math.max(0,newPages.findIndex(p=>p.items.some(i=>i.anchor===anchor))):direction<0&&!project?newPages.length-1:0;
    if(!dimensions.single)target-=target%2;
    return {index:target,model:{pages:newPages,revision:++layoutSerial,blocks:next,title:label,chapter:id,project:slug}};
  }
  function commitDestination(dest){firstTurnHint=false;
    if(dest.model){({pages,revision,blocks,title,chapter,project}=dest.model);diagrams.clear();for(const block of blocks)if(block.dialog)diagrams.set(block.dialog,block.detail||block.html);query('#book-search').value=search;query('#book-filter').value=category;}
    pageIndex=dest.index;sync();writeHistory();focusLeaf();
  }
  async function step(direction){
    if(moving){pending=()=>step(direction);return;}if(!open){openBook();return;}
    const ticket=++sequence;setBusy(true);
    try{const dest=await destination(direction);if(!dest||ticket!==sequence)return;if(dest.close){setBusy(false);return closeBook();}
      warmAssets(dest);const keys=await cacheSpread(dest.index,dest.model||{pages,revision});if(ticket!==sequence)return;
      if(renderer&&!still()){await renderer.beginTurn({keys,dir:direction});await renderer.settleTurn({complete:true});}else if(renderer)await renderer.show(keys);
      if(ticket===sequence)commitDestination(dest);
    }catch(error){graphicsFailed(error);}finally{if(ticket===sequence){setBusy(false);prewarm();drain();}}
  }
  async function backToProjects(){const state=returnState;if(state){category=state.category;search=state.search;query('#book-search').value=search;query('#book-filter').value=category;}await select('work',{anchor:state?.anchor});}
  function graphicsFailed(error){shell.dataset.graphicsError=error?.message||'Graphics context unavailable';const failed=renderer;renderer=null;failed?.dispose();shell.classList.remove('graphics-ready');query('.continuous-loading').hidden=true;sync();announcement.textContent='3D unavailable. The complete paginated manuscript is ready.';}
  function showReader(value){
    if(value&&((project&&document.body.dataset.page!==project)||(!project&&document.body.dataset.page!=='home'&&document.body.dataset.page!=='entrance'))){const url=new URL(project?`projects/${project}/`:homeURL,baseURL);url.searchParams.set('reader','1');url.searchParams.set('folio',pages[pageIndex]?.anchor||'0');if(!project)url.hash=chapter;location.assign(url);return;}
    ++sequence;gesture=null;pending=null;setBusy(false);reader=value;document.querySelector('.skip')?.setAttribute('href',reader?'#main':'#book-stage');
    const url=new URL(location.href);if(reader)url.searchParams.set('reader','1');else url.searchParams.delete('reader');history.replaceState(null,'',url);lastHistory=location.href;
    document.body.classList.toggle('continuous-mode',!reader);document.body.classList.toggle('reader-mode',reader);originalMain.hidden=!reader;shell.classList.toggle('reader-active',reader);stage.hidden=reader;query('.continuous-navigation').hidden=reader;query('.continuous-filter').hidden=reader;query('[data-book-reader]').textContent=reader?'Return to 3D book':'Quick Reader';
    if(reader){renderer?.stop().catch?.(()=>{});originalMain.querySelectorAll('[hidden]').forEach(n=>{if(n.matches('.grantha-chapter,.project-row,.collection-details'))n.hidden=false;});window.scrollTo(0,0);}
    else{window.scrollTo(0,0);resizeLayout();if(renderer)renderer.resize(viewport);sync();startGraphics();}
  }
  originalMain.addEventListener('click',event=>{const link=event.target.closest('a');if(reader&&link&&new URL(link.href).origin===location.origin&&link.href.includes('/projects/')){const url=new URL(link.href);url.searchParams.set('reader','1');link.href=url.href;}});
  const contents=document.createElement('dialog');
  contents.className='book-contents';
  contents.setAttribute('aria-labelledby','contents-heading');
  contents.innerHTML=`<h2 id="contents-heading">Contents</h2><nav aria-label="Choose a chapter">${chapters.map(([id,,label])=>`<button type="button" data-destination="${id}">${label}</button>`).join('')}</nav><button type="button" data-dismiss>Close contents</button>`;
  shell.append(contents);
  const contentsTrigger=query('.book-contents-trigger');
  contentsTrigger.addEventListener('click',()=>{
    for(const entry of contents.querySelectorAll('[data-destination]')){
      entry.toggleAttribute('autofocus',open&&entry.dataset.destination===chapter);
      if(open&&entry.dataset.destination===chapter)entry.setAttribute('aria-current','page');
      else entry.removeAttribute('aria-current');
    }
    contents.showModal();
  });
  contents.addEventListener('keydown',event=>event.stopPropagation());
  contents.addEventListener('click',event=>{
    const entry=event.target.closest('[data-destination]');
    if(entry||event.target.closest('[data-dismiss]'))contents.close();
    if(entry)select(entry.dataset.destination);
  });
  let hoverFrame=0,point={x:0,y:0};
  function queueLook(x,y){
    point={x,y};
    if(!hoverFrame)hoverFrame=requestAnimationFrame(()=>{
      hoverFrame=0;
      if(!open&&!moving&&!gesture&&!reader&&!still())renderer?.look(point).catch(graphicsFailed);
    });
  }
  stage.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse'||open||moving||gesture||reader||still()||!renderer)return;
    const bounds=stage.getBoundingClientRect();
    queueLook((event.clientX-bounds.left)/bounds.width*2-1,(event.clientY-bounds.top)/bounds.height*2-1);
  });
  stage.addEventListener('pointerleave',()=>queueLook(0,0));
  query('[data-book-open]').addEventListener('click',openBook);query('[data-book-close]').addEventListener('click',closeBook);query('[data-book-next]').addEventListener('click',()=>step(1));query('[data-book-previous]').addEventListener('click',()=>step(-1));query('[data-book-back]').addEventListener('click',backToProjects);
  query('#book-chapter').addEventListener('change',event=>{if(event.target.value){if(reader)showReader(false);select(event.target.value);}});query('[data-book-reader]').addEventListener('click',()=>showReader(!reader));
  const syncMotion=()=>{const paused=still();query('[data-book-motion]').setAttribute('aria-pressed',String(paused));query('[data-book-motion]').textContent=paused?'Enable motion':'Pause motion';};syncMotion();
  query('[data-book-motion]').addEventListener('click',()=>{document.querySelector('.motion-button')?.click();syncMotion();});query('[data-book-theme]').addEventListener('click',()=>{document.querySelector('.theme-button')?.click();query('[data-book-theme]').setAttribute('aria-pressed',String(document.documentElement.dataset.theme==='dark'));});

  let searchTimer;const filter=()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>{category=query('#book-filter').value;search=query('#book-search').value;select('work',{focus:false});},180);};query('#book-search').addEventListener('input',filter);query('#book-filter').addEventListener('change',filter);
  function viewer(element){
    const dialog=document.createElement('dialog');dialog.className='book-original-viewer';const close=document.createElement('button');close.type='button';close.textContent='Close original';close.addEventListener('click',()=>dialog.close());dialog.append(close);
    if(element.dataset.diagram){
      const div=document.createElement('div');div.className='book-original-diagram';div.innerHTML=diagrams.get(element.dataset.diagram)||'';
      div.querySelectorAll('[id]').forEach(node=>node.id='viewer-'+node.id);
      div.querySelectorAll('[aria-controls],[aria-labelledby]').forEach(node=>{for(const attr of ['aria-controls','aria-labelledby'])if(node.hasAttribute(attr))node.setAttribute(attr,node.getAttribute(attr).split(' ').map(id=>'viewer-'+id).join(' '));});
      div.querySelectorAll('[marker-end]').forEach(node=>node.setAttribute('marker-end',node.getAttribute('marker-end').replace('#','#viewer-')));
      const tabs=[...div.querySelectorAll('[role=tab]')],panels=[...div.querySelectorAll('[role=tabpanel]')];div.querySelector('.architecture-tabs')?.removeAttribute('hidden');
      const activate=index=>{tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;});panels.forEach((panel,i)=>panel.hidden=i!==index);};
      tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>activate(i));tab.addEventListener('keydown',event=>{const next=event.key==='ArrowRight'?(i+1)%tabs.length:event.key==='ArrowLeft'?(i-1+tabs.length)%tabs.length:event.key==='Home'?0:event.key==='End'?tabs.length-1:null;if(next!==null){event.preventDefault();activate(next);tabs[next].focus();}});});activate(0);dialog.append(div);
    }
    else{const img=document.createElement('img');img.src=element.href;img.alt=element.querySelector('img')?.alt||element.textContent;dialog.append(img);const original=document.createElement('a');original.href=element.href;original.textContent='Open original file';original.target='_blank';original.rel='noopener noreferrer';dialog.append(original);}
    dialog.setAttribute('aria-label','Original portfolio document');document.body.append(dialog);dialog.addEventListener('close',()=>{dialog.remove();element.focus({preventScroll:true});});dialog.showModal();close.focus();
  }
  shell.addEventListener('click',event=>{
    const bookmark=event.target.closest('[data-book-chapter]');if(bookmark){select(bookmark.dataset.bookChapter);return;}
    const a=event.target.closest('a');if(!a||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    if(a.dataset.diagram||a.classList.contains('folio-original')||/\/assets\/certificates\/.*\.(png|jpe?g|webp)$/i.test(a.href)){event.preventDefault();viewer(a);return;}
    const url=new URL(a.href);if(url.origin!==location.origin)return;const slug=url.pathname.match(/\/projects\/([^/]+)\//)?.[1];
    if(slug&&data.projects.some(p=>p.slug===slug)){event.preventDefault();returnState={anchor:pages[pageIndex]?.anchor,category,search};select('work',{slug});return;}
    const hash=url.hash.slice(1),id=hash==='cloud-lab'?'architecture':hash==='collection'?'work':hash;if(chapters.some(c=>c[0]===id)){event.preventDefault();select(id);return;}if(a.classList.contains('continuous-brand')){event.preventDefault();closeBook();}
  });
  shell.addEventListener('keydown',event=>{if(reader||event.target.closest('input,select,textarea,a')||event.ctrlKey||event.altKey||event.metaKey)return;if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();step(event.key==='ArrowRight'?1:-1);}if(event.key==='Escape'){++sequence;pending=null;gesture=null;setBusy(true);const settle=renderer?renderer.open(open?1:0,{instant:still()}):Promise.resolve();settle.catch(graphicsFailed).finally(()=>{setBusy(false);sync();});}});
  stage.addEventListener('pointerdown',async event=>{
    if(reader||moving||event.button!==0||event.target.closest('a,button,input,select,.folio-text,.folio-running-title'))return;
    event.preventDefault();const rect=stage.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;
    const state={id:event.pointerId,x:event.clientX,y:event.clientY,lastX:event.clientX,lastTime:performance.now(),velocity:0,progress:0,kind:open?'page':'cover',direction:1,active:false,moved:false,ready:false,ticket:sequence};gesture=state;stage.setPointerCapture(event.pointerId);
    state.hit=renderer?renderer.hit({x,y}):Promise.resolve(!open?{kind:'cover',direction:1}:Math.abs(x-rect.width/2)>dimensions.width*(dimensions.single?.33:.83)?{kind:'page',direction:x<rect.width/2?-1:1}:null);
    try{const hit=await state.hit;if(gesture!==state||!hit){if(gesture===state)gesture=null;return;}Object.assign(state,hit);state.ready=true;}catch{gesture=null;graphicsFailed();}
  });
  stage.addEventListener('pointermove',event=>{
    const g=gesture;if(!g||!g.ready)return;const dx=event.clientX-g.x;if(Math.abs(dx)<8&&!g.moved)return;g.moved=true;
    const now=performance.now();g.velocity=(g.lastX-event.clientX)*g.direction/Math.max(1,now-g.lastTime);g.lastX=event.clientX;g.lastTime=now;g.progress=Math.max(0,Math.min(1,(-dx*g.direction)/dimensions.width));
    if(!g.active){g.active=true;setBusy(true);if(g.kind==='page')g.preparing=(async()=>{g.dest=await destination(g.direction);if(gesture!==g)return;if(!g.dest){g.invalid=true;return;}if(g.dest.close){g.kind='closing';return;}warmAssets(g.dest);const keys=await cacheSpread(g.dest.index,g.dest.model||{pages,revision});if(gesture===g&&renderer){await renderer.beginTurn({keys,dir:g.direction});if(gesture===g)shell.classList.add('is-animating');}})();}
    cancelAnimationFrame(dragFrame);dragFrame=requestAnimationFrame(async()=>{if(g.preparing)await g.preparing;if(gesture!==g||g.invalid)return;if(renderer){if(g.kind==='cover'||g.kind==='closing')renderer.dragCover(g.kind==='closing'?1-g.progress:g.progress).catch(graphicsFailed);else renderer.dragTurn(g.progress).catch(graphicsFailed);}else query('.continuous-cover').style.transform=`translate(-50%,-50%) rotateY(${-g.progress*170}deg)`;});
  });
  async function release(event,cancelled=false){
    const g=gesture;if(!g||event.pointerId!==g.id)return;cancelAnimationFrame(dragFrame);await g.hit;if(g.preparing)await g.preparing;if(gesture!==g||g.ticket!==sequence)return;gesture=null;
    if(!g.moved){setBusy(false);if(!cancelled&&g.ready){if(!open)openBook();else step(g.direction);}return;}
    if(g.invalid){setBusy(false);sync();return;}const velocity=performance.now()-g.lastTime>100?0:g.velocity,complete=!cancelled&&settleGesture(g.progress,velocity);
    try{if(g.kind==='cover'||g.kind==='closing'){const next=g.kind==='closing'?!complete:complete;if(renderer)await renderer.open(next?1:0,{instant:still()});if(g.ticket!==sequence)return;open=next;sync();if(open&&complete){writeHistory();focusLeaf();}else if(!open&&complete){const url=new URL(baseURL);url.hash='top';history.pushState(null,'',url);lastHistory=location.href;}}
      else{if(renderer){await renderer.dragTurn(g.progress);await renderer.settleTurn({complete,instant:still()});}if(g.ticket!==sequence)return;if(complete)commitDestination(g.dest);else sync();}
      query('.continuous-cover').style.transform='';
    }catch(error){graphicsFailed(error);}finally{if(g.ticket===sequence){setBusy(false);prewarm();drain();}}
  }
  stage.addEventListener('pointerup',event=>release(event));stage.addEventListener('pointercancel',event=>release(event,true));
  const onHistory=()=>{if(location.href===lastHistory)return;lastHistory=location.href;const url=new URL(location.href),slug=url.pathname.match(/\/projects\/([^/]+)\//)?.[1];if(slug){select('work',{slug,historyUpdate:false,anchor:url.searchParams.get('folio')});return;}let id=url.hash.slice(1);id=id==='cloud-lab'?'architecture':id==='collection'?'work':id;if(chapters.some(c=>c[0]===id))select(id,{historyUpdate:false,anchor:url.searchParams.get('folio')});else{++sequence;pending=null;gesture=null;open=false;renderer?.open(0,{instant:true});setBusy(false);sync();}};addEventListener('popstate',onHistory);addEventListener('hashchange',onHistory);
  let resizeTimer;const observer=new ResizeObserver(()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(async()=>{if(reader||disposed||!pages.length)return;const r=stage.getBoundingClientRect();if(Math.abs(r.width-viewport.width)<1&&Math.abs(r.height-viewport.height)<1&&devicePixelRatio===viewport.dpr)return;const ticket=++sequence;gesture=null;pending=null;renderer?.stop().catch?.(()=>{});setBusy(true);resizeLayout();try{if(renderer){await renderer.resize(viewport);await renderer.paper(rasterSize());const keys=await cacheSpread(pageIndex);if(ticket!==sequence)return;await renderer.show(keys);if(ticket!==sequence)return;await renderer.open(open?1:0,{instant:true});}}finally{if(ticket===sequence)setBusy(false);}},120);});
  const pause=()=>{syncMotion();if(document.hidden||still()){++sequence;gesture=null;pending=null;renderer?.open(open?1:0,{instant:true}).catch(graphicsFailed);setBusy(false);sync();}if(renderer)renderer.resize({...viewport,hidden:document.hidden}).catch(graphicsFailed);};document.addEventListener('visibilitychange',pause);reduced.addEventListener('change',pause);const motionObserver=new MutationObserver(pause);motionObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
  blocks=chapterBlocks.get('about');await document.fonts.ready;resizeLayout();
  const initial=new URL(location.href),initialSlug=initial.pathname.match(/\/projects\/([^/]+)\//)?.[1]||(initial.searchParams.get('preview')==='1'?initial.searchParams.get('project'):null);let initialChapter=initial.hash.slice(1);initialChapter=initialChapter==='collection'?'work':initialChapter==='cloud-lab'?'architecture':initialChapter;
  if(initialSlug)await select('work',{slug:initialSlug,historyUpdate:false,anchor:initial.searchParams.get('folio')});else if(chapters.some(c=>c[0]===initialChapter))await select(initialChapter,{historyUpdate:false,anchor:initial.searchParams.get('folio')});observer.observe(stage);if(initial.searchParams.get('reader')==='1')showReader(true);shell.removeEventListener('click',rememberInitialAction,true);initialAction?.click();
  async function startGraphics(){if(graphicsStarted||reader||disposed)return;graphicsStarted=true;try{const created=await createBookRenderer(query('canvas'),{viewport,name:data.profile.name,onFailure:graphicsFailed,onPose:pose=>{shell.classList.toggle('is-animating',pose.turning||pose.open>0&&pose.open<1);shell.dataset.coverProgress=pose.open.toFixed(3);shell.dataset.detail=String(pose.quality);}});if(disposed){created.dispose();return;}
    let preparedRevision,preparedOpen;
    do{preparedRevision=revision;preparedOpen=open;await created.resize(viewport);await created.paper(rasterSize());await created.show(await cacheSpread(pageIndex,{pages,revision},created));await created.open(preparedOpen?1:0,{instant:true});}while(!disposed&&(preparedRevision!==revision||preparedOpen!==open));
    if(disposed){created.dispose();return;}renderer=created;shell.classList.add('graphics-ready');sync();prewarm();
  }catch(error){graphicsFailed(error);}}
  startGraphics();
  addEventListener('pagehide',event=>{if(event.persisted){pause();return;}disposed=true;++sequence;observer.disconnect();motionObserver.disconnect();renderer?.dispose();removeEventListener('popstate',onHistory);removeEventListener('hashchange',onHistory);},{once:true});
}
