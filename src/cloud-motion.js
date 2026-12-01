export function initCloudEffects() {
  const html = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const button = document.querySelector('.motion-button');
  let preference = '';
  try { preference = localStorage.getItem('cloud-lab-motion') || ''; } catch {}
  const paused = () => reduced.matches || preference === 'paused';
  function sync() {
    html.dataset.motion = paused() ? 'paused' : 'running';
    if (button) {
      button.setAttribute('aria-pressed',String(paused()));
      button.setAttribute('aria-label', reduced.matches ? 'Animations disabled by your device settings' : paused() ? 'Resume animations' : 'Pause animations');
      button.disabled = reduced.matches;
      button.querySelector('span').textContent = paused() ? '\u25b6' : '\u2161';
    }
    if(paused()) { document.querySelectorAll('.cloud-revealing').forEach(el=>el.classList.remove('cloud-revealing')); }
  }
  button?.addEventListener('click',()=>{preference=paused()?'running':'paused';try{localStorage.setItem('cloud-lab-motion',preference);}catch{}sync();});
  reduced.addEventListener('change',sync);
  sync();
  if('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(!entry.isIntersecting)return;
        observer.unobserve(entry.target);
        if(!paused()){
          entry.target.classList.add('cloud-revealing');
          entry.target.addEventListener('animationend',()=>entry.target.classList.remove('cloud-revealing'),{once:true});
        }
      });
    },{threshold:.08});
    document.querySelectorAll('.section-heading,.project-row,.repository-card,.skill-group,.timeline-item,.learning-entry,.achievement-card,.case-overview,.architecture,.deployment-story,.engineering-section,.deployment-showcase').forEach((el,i)=>{
      el.style.setProperty('--reveal-delay',(i%3)*60+'ms');observer.observe(el);
    });
  }
}
