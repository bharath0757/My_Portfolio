import { matchesAchievement } from './achievement-filter.mjs';
import { matchesProject } from './project-filter.mjs';
import { initGrantha } from './grantha.js';
import { initCloudEffects } from './cloud-motion.js';

const base = document.body.dataset.base || './';
const page = document.body.dataset.page;
if (new URLSearchParams(location.search).get('preview') === '1') {
  try {
    const [{ renderHome, renderProject }, { validateContent }] = await Promise.all([import('./templates.mjs'), import('./content.mjs')]);
    const draft = JSON.parse(localStorage.getItem('cloud-lab-draft'));
    if (draft && !validateContent(draft).length) {
      const project = draft.projects.find(p => p.slug === (new URLSearchParams(location.search).get('project') || page));
      document.body.innerHTML = `<div class="draft-banner">You’re viewing your browser draft. <a href="${base}editor/">Return to content studio</a><a href="${location.pathname}">View published version</a></div>` + (project ? renderProject(draft, project, base) : renderHome(draft, base));
      document.querySelectorAll('a[href]').forEach(a => {
        const url = new URL(a.getAttribute('href'), location.href);
        if (url.origin === location.origin && (url.pathname.endsWith('/') || url.pathname.endsWith('/index.html')) && !url.pathname.endsWith('/editor/')) {
          const projectMatch=url.pathname.match(/\/projects\/([a-z0-9-]+)\//);
          if(projectMatch&&draft.projects.some(p=>p.slug===projectMatch[1])){const previewUrl=new URL(base+'portfolio/',location.href);previewUrl.searchParams.set('preview','1');previewUrl.searchParams.set('project',projectMatch[1]);a.href=previewUrl.href;}
          else{url.searchParams.set('preview','1');a.href=url.href;}
        }
      });
    }
  } catch { /* Published content remains available if browser storage is unavailable. */ }
}
let toastTimeout;
const projectCards=[...document.querySelectorAll('[data-project-category]')];
const projectButtons=[...document.querySelectorAll('[data-project-filter]')];
const projectSearch=document.querySelector('#project-search');
let projectCategory='All';
function filterProjects(){
  let count=0;
  for(const card of projectCards){const visible=matchesProject((card.dataset.projectFilters||'').split('|'),card.dataset.projectSearch,projectCategory,projectSearch?.value||'');card.hidden=!visible;if(visible)count++;}
  projectButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.projectFilter===projectCategory)));
  document.querySelector('#project-count').textContent=`${count} of ${projectCards.length} projects`;
  document.querySelector('#project-empty').hidden=count!==0;
  document.querySelectorAll('[data-collection-group]').forEach(group=>{group.hidden=![...group.querySelectorAll('[data-project-category]')].some(card=>!card.hidden);});
}
if(projectCards.length){document.querySelector('.project-controls').hidden=false;projectSearch?.addEventListener('input',filterProjects);projectButtons.forEach(button=>button.addEventListener('click',()=>{projectCategory=button.dataset.projectFilter;filterProjects();}));}
const achievementCards=[...document.querySelectorAll('[data-achievement-category]')];
const achievementButtons=[...document.querySelectorAll('[data-achievement-filter]')];
const achievementSearch=document.querySelector('#achievement-search');
let achievementCategory='All';
function filterAchievements(){
  let count=0;
  for(const card of achievementCards){const visible=matchesAchievement(card.dataset.achievementCategory,card.dataset.achievementSearch,achievementCategory,achievementSearch?.value||'');card.hidden=!visible;if(visible)count++;}
  achievementButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.achievementFilter===achievementCategory)));
  document.querySelector('#achievement-count').textContent=`${count} of ${achievementCards.length} experiences`;
  document.querySelector('#achievement-empty').hidden=count!==0;
}
if(achievementCards.length){document.querySelector('.achievement-controls').hidden=false;achievementSearch?.addEventListener('input',filterAchievements);achievementButtons.forEach(button=>button.addEventListener('click',()=>{achievementCategory=button.dataset.achievementFilter;filterAchievements();}));}
function toast(message) { const el = document.querySelector('.toast'); if (!el) return; el.textContent = message; el.classList.add('show'); clearTimeout(toastTimeout); toastTimeout=setTimeout(()=>el.classList.remove('show'),3500); }
const themeButton=document.querySelector('.theme-button');
function syncThemeButton(){const dark=document.documentElement.dataset.theme==='dark';themeButton?.setAttribute('aria-label',dark?'Switch to daylight theme':'Switch to dusk theme');themeButton?.setAttribute('aria-pressed',String(dark));const color=document.querySelector('meta[name="theme-color"]');if(color)color.content=dark?'#e8dbc0':'#f5eedc';}
themeButton?.addEventListener('click',()=>{const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=theme;try{localStorage.setItem('cloud-lab-theme',theme);}catch{}syncThemeButton();toast(`${theme==='dark'?'Dusk':'Daylight'} theme enabled`);});
syncThemeButton();
const menu = document.querySelector('.menu-button');
menu?.addEventListener('click',()=>{const expanded=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(expanded));menu.setAttribute('aria-label',expanded?'Close navigation':'Open navigation');document.querySelector('.navigation')?.classList.toggle('open',expanded);});
function closeMenu(){menu?.setAttribute('aria-expanded','false');menu?.setAttribute('aria-label','Open navigation');document.querySelector('.navigation')?.classList.remove('open');}
document.querySelectorAll('.navigation a').forEach(a=>a.addEventListener('click',closeMenu));
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&menu?.getAttribute('aria-expanded')==='true'){closeMenu();menu.focus();}});
document.querySelector('[data-copy-email]')?.addEventListener('click',async event=>{try{await navigator.clipboard.writeText(event.currentTarget.dataset.copyEmail);toast('Email copied. Say hello!');}catch{toast('Copy unavailable. Use the email link to get in touch.');}});
document.querySelectorAll('[role=tablist]').forEach(list=>{
  const tabs=[...list.querySelectorAll('[role=tab]')];
  function selectTab(tab){
    tabs.forEach(item=>{const selected=item===tab;item.setAttribute('aria-selected',String(selected));item.tabIndex=selected?0:-1;document.getElementById(item.getAttribute('aria-controls')).hidden=!selected;});
    list.querySelectorAll('[data-from]').forEach(edge=>edge.classList.toggle('active-edge',edge.dataset.from===tab.dataset.node||edge.dataset.to===tab.dataset.node));
  }
  if(!tabs.length)return;
  list.hidden=false;selectTab(tabs[0]);
  tabs.forEach((tab,index)=>{tab.addEventListener('click',()=>selectTab(tab));tab.addEventListener('keydown',event=>{let target;if(['ArrowRight','ArrowDown'].includes(event.key))target=tabs[(index+1)%tabs.length];if(['ArrowLeft','ArrowUp'].includes(event.key))target=tabs[(index-1+tabs.length)%tabs.length];if(event.key==='Home')target=tabs[0];if(event.key==='End')target=tabs.at(-1);if(target){event.preventDefault();selectTab(target);target.focus();}});});
});
if ('IntersectionObserver' in window) {
  const links=[...document.querySelectorAll('.navigation a')];
  const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting)links.forEach(a=>{const match=new URL(a.href).hash===`#${entry.target.id}`;if(match)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});});},{rootMargin:'-15% 0px -65% 0px'});
  document.querySelectorAll('main section[id]').forEach(section=>observer.observe(section));
}
initCloudEffects();
initGrantha();
