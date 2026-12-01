import { initContinuousBook } from './grantha-book.js';
export function initGrantha(){initDocumentViewer();return initContinuousBook();}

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
