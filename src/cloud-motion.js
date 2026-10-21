export function initCloudEffects() {
  const html = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const button = document.querySelector('.motion-button');
  const scene = document.querySelector('.cp-scene');
  let preference = '';
  try { preference = localStorage.getItem('cloud-lab-motion') || ''; } catch {}
  const paused = () => reduced.matches || preference === 'paused';
  function resetScene() { scene?.style.setProperty('--cp-rx','0deg'); scene?.style.setProperty('--cp-ry','0deg'); }
  function sync() {
    html.dataset.motion = paused() ? 'paused' : 'running';
    if (button) {
      button.setAttribute('aria-pressed',String(paused()));
      button.setAttribute('aria-label', reduced.matches ? 'Animations disabled by your device settings' : paused() ? 'Resume animations' : 'Pause animations');
      button.disabled = reduced.matches;
      button.querySelector('span').textContent = paused() ? '▷' : 'Ⅱ';
    }
    if(paused()) { cancelAnimationFrame(frame); resetScene(); document.querySelectorAll('.cloud-revealing').forEach(el=>el.classList.remove('cloud-revealing')); }
  }
  button?.addEventListener('click',()=>{preference=paused()?'running':'paused';try{localStorage.setItem('cloud-lab-motion',preference);}catch{}sync();});
  let frame=0;
  reduced.addEventListener('change',sync);
  sync();
  scene?.addEventListener('pointermove',event=>{
    if(paused() || !finePointer.matches || event.pointerType==='touch')return;
    const rect=scene.getBoundingClientRect();
    const x=(event.clientX-rect.left)/rect.width*8-4;
    const y=-((event.clientY-rect.top)/rect.height*8-4);
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{if(paused())return;scene.style.setProperty('--cp-rx',x+'deg');scene.style.setProperty('--cp-ry',y+'deg');});
  });
  scene?.addEventListener('pointerleave',()=>{cancelAnimationFrame(frame);resetScene();});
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
    document.querySelectorAll('.section-heading,.project-row,.repository-card,.skill-group,.timeline-item,.learning-entry,.achievement-card,.case-overview,.architecture,.deployment-story').forEach((el,i)=>{
      el.style.setProperty('--reveal-delay',(i%3)*60+'ms');observer.observe(el);
    });
  }
}
