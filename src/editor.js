import { validateContent, escapeHtml as e, safeUrl, MAX_CONTENT_BYTES } from './content.mjs';
import { PROJECT_FILTERS } from './project-filter.mjs';
const base = document.body.dataset.base || '../';
const sections = [
  ['profile','Your details','Name, introduction, contact links, resume, and CV.'],
  ['projects','Projects','Add projects, update your contributions, and link live demos or source code.'],
  ['competitions','Achievements','Add hackathons, competitions, results, and what you built.'],
  ['skills','Toolkit','Describe the tools you use and the evidence behind each skill.'],
  ['journey','Journey','Update your education and internship experience.'],
  ['training','Training','Keep courses and formal certifications accurately labeled.']
];
let data, active='profile', localMode=false, remoteMode=false, token='', dirty=false, uploading=false;
let version='', pendingUploads=[], maxPhotoBytes=8*1024*1024, maxCertificateBytes=12*1024*1024;
const saveLabel=()=>remoteMode?'Save & publish':localMode?'Save & rebuild':'Save browser draft';
const form = document.getElementById('editor-form');
const errorsBox = document.getElementById('editor-errors');
const saveButton = document.getElementById('save-content');
const labels = {name:'Full name',shortName:'Short name',visibility:'Source visibility (public or private)',role:'Target role',location:'Location',email:'Email address',phone:'Phone',github:'GitHub URL',linkedin:'LinkedIn URL',availability:'Availability',headline:'Hero headline',intro:'Short introduction',about:'About you',cv:'CV file path or HTTPS URL',stack:'Stack by layer (one Layer: technologies line per row)',resume:'Resume file path or HTTPS URL',slug:'URL slug',category:'Category',summary:'One-line summary',description:'Description',status:'Deployment status',year:'Year (optional)',tags:'Preview tags',tools:'Technology stack',contributions:'Your contributions',deployment:'Deployment notes',cloudFocus:'Cloud learning focus',repository:'Repository URL (optional)',demo:'Live demo URL (optional)',image:'Screenshot URL or assets/ path (optional)',imageAlt:'Screenshot description',organizer:'Organizer',date:'Date',result:'Result / placement',certificate:'Certificate HTTPS URL or assets/ path',thumbnail:'Certificate thumbnail HTTPS URL or assets/ path',certificateFile:'Original certificate filename',link:'Event URL (optional)',label:'Experience label',items:'Tools / skills',evidence:'Evidence',title:'Title',organization:'Institution / organization',period:'Dates',kind:'Type',provider:'Provider',credentialId:'Certificate ID',type:'Credential type'};
labels.keySkills='Quick view skills'; labels.siteUrl='Published site URL (optional; add after deployment)';
const multi = new Set(['problem','ownership','implementation','challenges','testing','limitations','architectureNote','keySkills','headline','intro','about','description','deployment','cloudFocus','contributions','tools','tags','stack','items','evidence']);
const lists = new Set(['implementation','challenges','keySkills','contributions','tools','tags','stack','items']);
function field(path,key,value,{wide=false,label}={}){
  if(key==='collectionGroup')return `<label class="editor-field"><span>Collection group</span><select data-path="${e(path)}">${[['','Automatic from status'],['application','Applications & prototypes'],['exercise','Learning exercises'],['experiment','Incomplete & documented experiments']].map(([key,label])=>`<option value="${key}" ${(value||'')===key?'selected':''}>${e(label)}</option>`).join('')}</select></label>`;
  if(key==='filters')return `<fieldset class="editor-field wide filter-options"><legend>Browse under</legend><p>Choose every relevant area. Leave empty for standalone learning exercises.</p>${PROJECT_FILTERS.map(filter=>`<label><input type="checkbox" data-filter-path="${e(path)}" value="${filter}" ${(value||[]).includes(filter)?'checked':''}>${filter}</label>`).join('')}</fieldset>`;
  if(key==='featured')return `<label class="editor-field"><span>Feature on homepage</span><input type="checkbox" data-path="${e(path)}" ${value!==false?'checked':''}></label>`;
  const text=Array.isArray(value)?value.join('\n'):value??'';
  const multiline=multi.has(key);
  const hint=lists.has(key)?'<small>One item per line.</small>':key==='headline'?'<small>Use a new line for each part of the headline.</small>':key==='slug'?'<small>Lowercase letters, digits, and hyphens. This controls the project page URL.</small>':'';
  const id='field-'+path.replaceAll('.','-');
  return `<label class="editor-field ${wide||multiline?'wide':''}" for="${id}"><span>${e(label||labels[key]||key)}</span>${multiline?`<textarea id="${id}" data-path="${e(path)}"${lists.has(key)?' data-list="true"':''}>${e(text)}</textarea>`:`<input id="${id}" data-path="${e(path)}" type="${key==='date'?'date':key==='email'?'email':'text'}" value="${e(text)}"/>`}${hint}</label>`;
}
function fieldsFor(item,path,keys){return keys.map(key=>field(`${path}.${key}`,key,item[key])).join('');}
function markDirty(){dirty=true;saveButton.textContent=saveLabel();saveButton.dataset.dirty='true';}
function setPath(path,value){const keys=path.split('.');let target=data;for(const key of keys.slice(0,-1))target=target[key];target[keys.at(-1)]=value;markDirty();}
function nav(){document.getElementById('editor-navigation').innerHTML=sections.map(([key,label])=>`<button class="studio-tab" type="button" data-section="${key}" aria-current="${active===key}">${label}<span>${Array.isArray(data[key])?data[key].length:'↗'}</span></button>`).join('');}
function render(){
  nav();const [,title,description]=sections.find(s=>s[0]===active);let html=`<h2 class="editor-section-title">${title}</h2><p class="editor-section-description">${description}</p>`;
  if(active==='profile')html+=`<div class="editor-fields">${fieldsFor(data.profile,'profile',['name','shortName','role','availability','headline','intro','about','location','email','phone','github','linkedin','resume','cv','keySkills','siteUrl'])}</div><p class="editor-footnote">For a new PDF, replace the file in public/assets and keep its path here, or use an HTTPS download URL.</p>`;
  else {
    if(active==='competitions')html+=`<div class="editor-fields" style="margin-bottom:24px">${field('competitionIntro','intro',data.competitionIntro,{label:'Section introduction'})}</div>`;
    if((active==='competitions'||active==='training')&&data.certificateReview?.length)html+=`<details class="certificate-review"><summary>${data.certificateReview.length} certificates awaiting visual review</summary><p>Confirm these details before adding a public entry.</p><ul>${data.certificateReview.map(c=>`<li><strong>${e(c.file)}</strong>: ${e(c.note)}</li>`).join('')}</ul></details>`;
    if(!data[active].length)html+='<div class="editor-empty"><h3>A fresh page in your story.</h3><p>Add your first entry below. Only details you add will appear on the portfolio.</p></div>';
    const keys={projects:['featured','collectionGroup','visibility','slug','name','category','filters','summary','description','status','year','tags','tools','stack','contributions','deployment','cloudFocus','repository','demo','image','imageAlt','architectureNote'],competitions:['name','organizer','category','date','result','description','certificate','thumbnail','certificateFile','link'],skills:['name','label','items','evidence'],journey:['title','organization','period','kind','description','certificate'],training:['title','provider','type','date','credentialId','certificate','certificateFile']}[active];
    data[active].forEach((item,i)=>{
      html+=`<article class="editor-card"><div class="editor-card-header"><h3>${e(item.name||item.title||`Entry ${i+1}`)}</h3><button type="button" class="remove-item" data-remove="${i}" aria-label="Remove ${e(item.name||item.title||'entry')}">Remove</button></div><div class="editor-fields">${fieldsFor(item,`${active}.${i}`,keys)}</div>`;
      if(active==='projects')html+=photoEditor(item,i)+caseStudyEditor(item,i);
      if(active==='competitions'||active==='training'||active==='journey')html+=certificateEditor(item,i);
      if(active==='projects')html+=`<details style="margin-top:25px"><summary class="text-link">Edit component explorer</summary>${item.architecture.map((node,j)=>`<div class="editor-card" style="margin-top:16px"><div class="editor-fields">${['id','name','technology','detail'].map(key=>field(`projects.${i}.architecture.${j}.${key}`,key,node[key],{wide:key==='detail',label:{id:'Component ID',name:'Component name',technology:'Technology',detail:'Component explanation'}[key]})).join('')}</div></div>`).join('')}</details>`;
      html+='</article>';
    });
    html+=`<button class="add-item" type="button" id="add-item">+ Add ${active==='competitions'?'competition':active==='projects'?'project':active==='skills'?'skill group':active==='journey'?'journey entry':'training'}</button>`;
  }
  form.innerHTML=html;
}
function toast(text){const el=document.querySelector('.toast');el.textContent=text;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),4000);}
function showErrors(errors){errorsBox.hidden=!errors.length;errorsBox.innerHTML=errors.length?`<strong>Please check these details:</strong><ul>${errors.map(err=>`<li>${e(err)}</li>`).join('')}</ul>`:'';if(errors.length)errorsBox.scrollIntoView({behavior:'smooth',block:'center'});}
function storeDraft(){localStorage.setItem('cloud-lab-draft',JSON.stringify(data));if(remoteMode)localStorage.setItem('cloud-lab-remote-draft',JSON.stringify({content:data,version,uploads:pendingUploads}));}
async function save(){
  if(uploading){showErrors(['Wait for the file upload to finish before saving.']);return;}
  const errors=validateContent(data);showErrors(errors);if(errors.length)return;
  saveButton.disabled=true;
  try{
    if(localMode){const response=await fetch('/__editor/content',{method:'POST',headers:{'Content-Type':'application/json','X-Editor-Token':token},body:JSON.stringify(remoteMode?{content:data,version,uploads:pendingUploads}:data)});const result=await response.json();if(!response.ok)throw new Error(result.error||result.errors?.join(' ')||'Could not save changes.');if(remoteMode){version=result.version;document.getElementById('editor-save-note').textContent='Saved commit '+result.commit.slice(0,7)+'. Your connected hosting provider will rebuild the portfolio. Wait for deployment to finish before checking the public pages.';}}
    try{storeDraft();}catch{if(!localMode)throw new Error('Browser storage is unavailable. Export your content to keep your changes.');}
    dirty=false;saveButton.textContent=remoteMode?'Saved to GitHub':localMode?'Saved to source':'Draft saved';saveButton.dataset.dirty='false';toast(remoteMode?'Saved to GitHub. The public site updates after deployment.':localMode?'Saved. Your local portfolio has been rebuilt.':'Draft saved in this browser. Export to publish it.');
  }catch(error){showErrors([error.message]);}finally{saveButton.disabled=false;}
}
function newItem(){
  if(active==='projects'){
    let n=data.projects.length+1;while(data.projects.some(p=>p.slug===`project-${n}`))n++;
    return {featured:false,visibility:'public',slug:`project-${n}`,name:'New project',category:'Cloud project',filters:['Cloud'],summary:'',description:'Describe the problem and what you built.',status:'In progress',year:'',tags:[],tools:[],stack:[],images:[],contributions:[],deployment:'',cloudFocus:'',repository:'',demo:'',image:'',imageAlt:'',architecture:[{id:'application',name:'Application',technology:'Your stack',detail:'Describe this component.'}]};
  }
  if(active==='competitions')return {name:'New competition',organizer:'',category:'Hackathon',date:'',result:'Participant',description:'',certificate:'',thumbnail:'',certificateFile:'',link:''};
  if(active==='skills')return {name:'New skill group',label:'Learning',items:[],evidence:''};
  if(active==='journey')return {title:'New experience',organization:'',period:'',description:'',kind:'Education'};
  return {title:'New training',provider:'',type:'Training'};
}
try{
  const response=await fetch(base+'content.json',{cache:'no-store'});if(!response.ok)throw new Error('Could not load portfolio content.');data=await response.json();
  const statusResponse=await fetch('/__editor/status',{cache:'no-store'});
  if(statusResponse.status===401){location.assign('/auth/login');throw new Error('Sign in to continue.');}
  const status=statusResponse.ok?await statusResponse.json():{enabled:false};
  if(document.body.dataset.base==='/'&&!status.enabled)throw new Error('The owner editor could not load. Reload or sign in again.');
  localMode=status.enabled===true;remoteMode=status.mode==='github';token=status.token||'';
  if(remoteMode){data=status.content;version=status.version;maxPhotoBytes=maxCertificateBytes=status.maxUploadBytes;pendingUploads=[];const mode=document.getElementById('editor-mode');mode.dataset.owner='true';}
  if(!localMode){try{const draft=JSON.parse(localStorage.getItem('cloud-lab-draft'));if(draft&&!validateContent(draft).length){data=draft;toast('Your browser draft has been restored.');}}catch{}}
  document.getElementById('editor-mode').innerHTML=remoteMode?'<strong>Owner editing.</strong> Signed in as bharath0757. Files and changes are saved to My_Portfolio. Attached files become public on your portfolio after publishing. <button type="button" class="text-link" id="sign-out">Sign out</button>':localMode?'<strong>Local editing.</strong> Save changes to update your source and rebuild the portfolio.': '<strong>Browser draft.</strong> Preview your edits here, then export the content file to publish your changes.';
  document.getElementById('editor-save-note').textContent=remoteMode?'Save & publish commits your content and attached files together. The public portfolio updates when the GitHub-connected deployment finishes. Online uploads: up to 3 MB per file.':localMode?'Changes are saved to content/portfolio.json. Redeploy when you’re ready to update your hosted portfolio.':'Drafts are saved on this browser only. Export content, replace content/portfolio.json in your project, and rebuild to publish.';
  saveButton.textContent=saveLabel();render();
  if(remoteMode){
    document.getElementById('sign-out').addEventListener('click',async()=>{if(dirty||uploading){showErrors(['Save your changes or export them before signing out.']);return;}try{const response=await fetch('/__editor/logout',{method:'POST',headers:{'X-Editor-Token':token}});if(!response.ok)throw new Error('Could not sign out. Try again.');localStorage.removeItem('cloud-lab-remote-draft');localStorage.removeItem('cloud-lab-draft');location.assign('/editor/');}catch(error){showErrors([error.message]);}});
    try{const draft=JSON.parse(localStorage.getItem('cloud-lab-remote-draft'));if(draft?.version===version&&!validateContent(draft.content).length&&JSON.stringify(draft.content)!==JSON.stringify(data)){const restore=document.createElement('button');restore.type='button';restore.className='text-link';restore.textContent='Restore unsaved draft';restore.addEventListener('click',()=>{data=draft.content;pendingUploads=draft.uploads||[];markDirty();render();restore.remove();});document.getElementById('editor-mode').append(' ',restore);}}catch{}
  }
}catch(error){showErrors([error.message]);document.getElementById('editor-mode').textContent='The editor needs the portfolio to be served over HTTP. Run npm run dev.';saveButton.disabled=true;}
form.addEventListener('input',event=>{const input=event.target;if(!input.dataset.path)return;setPath(input.dataset.path,input.type==='checkbox'?input.checked:input.dataset.list==='true'?input.value.split('\n').map(x=>x.trim()).filter(Boolean):input.value);});
document.getElementById('editor-navigation').addEventListener('click',event=>{const button=event.target.closest('[data-section]');if(!button||!data)return;active=button.dataset.section;render();});
form.addEventListener('click',event=>{if(event.target.closest('#add-item')){data[active].push(newItem());markDirty();render();form.querySelector('.editor-card:last-of-type')?.scrollIntoView({behavior:'smooth',block:'start'});}const remove=event.target.closest('[data-remove]');if(remove){data[active].splice(Number(remove.dataset.remove),1);markDirty();render();}});
saveButton.addEventListener('click',save);
document.getElementById('preview-content').addEventListener('click',()=>{const errors=validateContent(data);showErrors(errors);if(errors.length)return;try{storeDraft();window.open(base+'portfolio/?preview=1','_blank','noopener');}catch{showErrors(['Browser storage is unavailable. Save locally or export your content.']);}});
document.getElementById('export-content').addEventListener('click',()=>{const errors=validateContent(data);showErrors(errors);if(errors.length)return;const blob=new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='portfolio.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Content exported. Replace content/portfolio.json and rebuild.');});
document.getElementById('import-content').addEventListener('change',async event=>{const file=event.target.files[0];if(!file)return;if(uploading){showErrors(['Wait for the file upload to finish before importing.']);event.target.value='';return;}try{if(file.size>MAX_CONTENT_BYTES)throw new Error('Choose a content JSON file smaller than 500 KB.');const imported=JSON.parse(await file.text());const errors=validateContent(imported);if(errors.length){showErrors(errors);return;}data=imported;markDirty();render();showErrors([]);toast('Imported. Review your details, then save.');}catch(error){showErrors([error.message]);}finally{event.target.value='';}});
window.addEventListener('beforeunload',event=>{if(dirty||uploading){event.preventDefault();event.returnValue='';}});

function photoUrl(value){const pending=pendingUploads.find(upload=>upload.path===value);if(remoteMode&&pending)return '/__editor/media?'+new URLSearchParams(pending).toString();const url=safeUrl(value,{asset:true});return url.startsWith('assets/')?base+url:url;}
function rememberUpload(result){if(remoteMode){pendingUploads.push({path:result.path,sha:result.sha,proof:result.proof});try{storeDraft();}catch{}}}
function photoEditor(project,index){
  const images=project.images||[];
  return '<section class="photo-editor"><h4>Project photos</h4><p>Choose a cover for project cards, then add photos to the project gallery. JPEG, PNG, or WebP; up to '+Math.floor(maxPhotoBytes/1024/1024)+' MB each and 12 photos per project.</p><label class="photo-upload"><span>Add photos</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple data-photo-upload="'+index+'" '+(!localMode?'disabled':'')+'></label>'+(!localMode?'<p>File uploads are available in the local editor (npm run dev). You can still use the screenshot URL field above.</p>':'<p>Uploads are staged. Select '+(remoteMode?'Save &amp; publish':'Save &amp; rebuild')+' to save their placement.</p>')+'<p class="photo-status" data-photo-status="'+index+'" role="status" aria-live="polite"></p><div class="photo-editor-grid">'+images.map((image,j)=>'<div class="photo-editor-card"><img src="'+e(photoUrl(image.src))+'" alt="'+e(image.alt||project.name+' photo')+'" loading="lazy"><div class="editor-fields">'+field('projects.'+index+'.images.'+j+'.alt','imageAlt',image.alt)+field('projects.'+index+'.images.'+j+'.caption','caption',image.caption||'')+'</div><div class="photo-actions"><button type="button" data-photo-cover="'+index+':'+j+'" '+(project.image===image.src?'disabled':'')+'>'+(project.image===image.src?'Cover photo':'Use as cover')+'</button><button type="button" data-photo-remove="'+index+':'+j+'">Remove photo</button></div></div>').join('')+'</div></section>';
}
form.addEventListener('change',async event=>{
  const input=event.target.closest('[data-photo-upload]');if(!input)return;
  const project=data.projects[Number(input.dataset.photoUpload)];const files=[...input.files];input.value='';
  if(!localMode||!files.length||uploading)return;
  const images=project.images||[];
  if(images.length+files.length>12){showErrors(['A project can contain at most 12 gallery photos.']);return;}
  if(files.some(file=>!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>maxPhotoBytes)){showErrors(['Choose JPEG, PNG, or WebP images, each '+Math.floor(maxPhotoBytes/1024/1024)+' MB or smaller.']);return;}
  uploading=true;saveButton.disabled=true;input.disabled=true;
  const status=form.querySelector('[data-photo-status="'+input.dataset.photoUpload+'"]');
  let added=0;
  try{
    for(const file of files){
      status.textContent='Uploading photo '+(added+1)+' of '+files.length+'...';
      const bitmap=await createImageBitmap(file);bitmap.close();
      const response=await fetch('/__editor/image',{method:'POST',headers:{'Content-Type':file.type,'X-Editor-Token':token},body:file});
      const result=await response.json();if(!response.ok)throw new Error(result.error||'Could not upload this photo.');rememberUpload(result);
      if(!data.projects.includes(project))throw new Error('This project was removed during upload.');
      const image={src:result.path,alt:project.name+' screenshot',caption:''};
      project.images??=[];project.images.push(image);
      if(!project.image){project.image=image.src;project.imageAlt=image.alt;}
      markDirty();added++;if(remoteMode)try{storeDraft();}catch{}
    }
    showErrors([]);toast(added+' photos added. Choose a cover, describe the photos, then save.');
  }catch(error){showErrors([added+' photos added. '+error.message]);}
  finally{uploading=false;saveButton.disabled=false;render();}
});
form.addEventListener('click',event=>{
  const cover=event.target.closest('[data-photo-cover]'),remove=event.target.closest('[data-photo-remove]');
  const target=cover||remove;if(!target)return;
  const [i,j]=(cover?cover.dataset.photoCover:remove.dataset.photoRemove).split(':').map(Number);
  const project=data.projects[i],image=project.images[j];
  if(cover){project.image=image.src;project.imageAlt=image.alt;}
  else{project.images.splice(j,1);if(project.image===image.src){project.image=project.images[0]?.src||'';project.imageAlt=project.images[0]?.alt||'';}}
  markDirty();render();
});
form.addEventListener('input',event=>{
  const match=event.target.dataset.path?.match(/^projects\.(\d+)\.images\.(\d+)\.alt$/);
  if(match){const project=data.projects[Number(match[1])],image=project.images[Number(match[2])];if(project.image===image.src)project.imageAlt=image.alt;}
});

function certificateEditor(item,index){
  const url=photoUrl(item.certificate||'');
  return '<section class="certificate-editor"><h4>Certificate file</h4><p>Add a PDF, JPEG, PNG, or WebP, up to '+Math.floor(maxCertificateBytes/1024/1024)+' MB. '+(remoteMode?'Save &amp; publish':'Save &amp; rebuild')+' to show it on your portfolio.</p><label class="photo-upload"><span>'+(url?'Replace certificate':'Upload certificate')+'</span><input type="file" accept="application/pdf,image/jpeg,image/png,image/webp,.pdf" data-certificate-upload="'+index+'" '+(!localMode?'disabled':'')+'></label>'+(!localMode?'<p>Start the local editor to upload a file, or use the certificate URL field above.</p>':'')+'<p class="certificate-status" role="status" aria-live="polite"></p>'+(url?'<div class="certificate-current"><span>'+e(item.certificateFile||'Certificate attached')+'</span><a class="text-link" href="'+e(url)+'" target="_blank" rel="noopener noreferrer">Open certificate</a><button type="button" class="text-link" data-certificate-remove="'+index+'">Detach file</button></div>':'')+'</section>';
}
form.addEventListener('input',event=>{
  const input=event.target.closest('[data-filter-path]');if(!input)return;
  const path=input.dataset.filterPath;
  setPath(path,[...form.querySelectorAll('[data-filter-path]')].filter(el=>el.dataset.filterPath===path&&el.checked).map(el=>el.value));
});
form.addEventListener('change',async event=>{
  const input=event.target.closest('[data-certificate-upload]');if(!input)return;
  const file=input.files[0];input.value='';
  if(!localMode||!file||uploading)return;
  const section=active, item=data[section][Number(input.dataset.certificateUpload)];
  const type=file.type||(file.name.toLowerCase().endsWith('.pdf')?'application/pdf':'');
  if(!['application/pdf','image/jpeg','image/png','image/webp'].includes(type)||file.size>maxCertificateBytes){showErrors(['Choose a PDF, JPEG, PNG, or WebP certificate, '+Math.floor(maxCertificateBytes/1024/1024)+' MB or smaller.']);return;}
  uploading=true;saveButton.disabled=true;input.disabled=true;
  const status=input.closest('.certificate-editor').querySelector('.certificate-status');status.textContent='Uploading '+file.name+'...';
  try{
    if(type.startsWith('image/')){const bitmap=await createImageBitmap(file);bitmap.close();}
    const response=await fetch('/__editor/certificate',{method:'POST',headers:{'Content-Type':type,'X-Editor-Token':token},body:file});
    const result=await response.json();if(!response.ok)throw new Error(result.error||'Could not upload the certificate.');rememberUpload(result);
    if(!data[section].includes(item))throw new Error('This entry was removed during upload.');
    const previous=item.certificate;
    item.certificate=result.path;item.certificateFile=file.name;
    if(section==='competitions'&&(result.image||item.thumbnail===previous))item.thumbnail=result.image?result.path:'';
    markDirty();if(remoteMode)try{storeDraft();}catch{}showErrors([]);toast('Certificate attached. '+(remoteMode?'Save & publish':'Save & rebuild')+' to display it.');
  }catch(error){showErrors([error.message]);}
  finally{uploading=false;saveButton.disabled=false;render();}
});
form.addEventListener('click',event=>{
  const remove=event.target.closest('[data-certificate-remove]');if(!remove||uploading)return;
  const item=data[active][Number(remove.dataset.certificateRemove)];
  if(item.thumbnail===item.certificate)item.thumbnail='';
  item.certificate='';item.certificateFile='';markDirty();render();
});

function caseStudyEditor(item,index){
  const study=item.caseStudy;
  if(!study)return '<button type="button" class="add-item" style="margin-top:25px" data-add-study="'+index+'">+ Add engineering case study</button>';
  return '<details class="case-study-editor"><summary>Engineering case study</summary><p class="editor-footnote">Describe verified work. Keep testing evidence separate from proposed checks and retain honest attribution.</p><div class="editor-fields">'+fieldsFor(study,'projects.'+index+'.caseStudy',['problem','ownership','implementation','challenges','testing','limitations'])+'</div><h4>Source evidence</h4>'+(study.evidence||[]).map((item,j)=>'<div class="editor-card"><div class="editor-fields">'+field('projects.'+index+'.caseStudy.evidence.'+j+'.label','label',item.label,{label:'Evidence label'})+field('projects.'+index+'.caseStudy.evidence.'+j+'.url','url',item.url,{label:'Public evidence HTTPS URL'})+'</div><button type="button" class="remove-item" data-remove-evidence="'+index+':'+j+'">Remove evidence</button></div>').join('')+'<button type="button" class="text-link" data-add-evidence="'+index+'">Add evidence link</button><button type="button" class="remove-item" data-remove-study="'+index+'">Remove case study details</button></details>';
}
form.addEventListener('click',event=>{
  const add=event.target.closest('[data-add-study]'),remove=event.target.closest('[data-remove-study]'),evidence=event.target.closest('[data-add-evidence]'),detach=event.target.closest('[data-remove-evidence]');
  if(add)data.projects[Number(add.dataset.addStudy)].caseStudy={problem:'',ownership:'',implementation:[],challenges:[],testing:'',limitations:'',evidence:[]};
  else if(remove)delete data.projects[Number(remove.dataset.removeStudy)].caseStudy;
  else if(evidence){const study=data.projects[Number(evidence.dataset.addEvidence)].caseStudy;study.evidence??=[];if(study.evidence.length>=12){showErrors(['At most 12 evidence links per case study.']);return;}study.evidence.push({label:'Source evidence',url:'https://github.com/'});}
  else if(detach){const [i,j]=detach.dataset.removeEvidence.split(':').map(Number);data.projects[i].caseStudy.evidence.splice(j,1);}
  else return;
  markDirty();render();
});
