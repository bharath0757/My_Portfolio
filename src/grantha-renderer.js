/** Keep graphics preparation off the input thread when OffscreenCanvas is available. */
async function createWorkerRenderer(kind,canvas,options={}) {
  const worker=new Worker(new URL('./grantha-worker.js',import.meta.url),{type:'module'});
  const pending=new Map();let serial=0,disposed=false,useFade=false,initialized=false,failed=false;
  const request=(method,args=[],extra={},reveal=null)=>new Promise((resolve,reject)=>{
    if(disposed||failed){resolve();return;}
    const id=++serial;const timer=setTimeout(()=>fail(),method==='create'?12000:5000);pending.set(id,{resolve,reject,reveal,timer});
    worker.postMessage({id,method,args,...extra},extra.canvas?[extra.canvas]:[]);
  });
  const fail=()=>{
    failed=true;useFade=true;canvas.classList.remove('is-turning');if(initialized)options.onFailure?.();
    pending.forEach(({resolve,reject,timer})=>{clearTimeout(timer);if(initialized)resolve();else reject(new Error('Graphics worker unavailable'));});pending.clear();
  };
  worker.addEventListener('error',event=>{event.preventDefault();fail();});
  worker.addEventListener('message',({data})=>{
    if(data.event==='failure'){fail();return;}
    if(data.event==='turning')canvas.classList.toggle('is-turning',data.value);
    if(data.event==='opacity')canvas.style.opacity=data.value;
    if(data.event==='size')canvas.style.height=data.value+'px';
    if(data.event==='reveal')pending.get(data.id)?.reveal?.();
    if(!data.id||!pending.has(data.id))return;
    if(!data.done&&!data.error)return;
    const task=pending.get(data.id);clearTimeout(task.timer);pending.delete(data.id);useFade=data.useFade||useFade;
    if(data.error)task.reject(new Error(data.error));else task.resolve();
  });
  const dimensions=()=>{
    const {width,height}=canvas.parentElement.getBoundingClientRect();
    return {width,height,innerHeight,dpr:devicePixelRatio,hidden:document.hidden};
  };
  const observer=new ResizeObserver(()=>{request('viewport',[dimensions()]).catch(fail);});
  const visibility=()=>{request('viewport',[dimensions()]).catch(fail);if(document.hidden)request('stop').catch(fail);};
  try {
    await request('create',[],{kind,canvas:canvas.transferControlToOffscreen(),viewport:dimensions(),name:options.name});
    initialized=true;observer.observe(canvas.parentElement);document.addEventListener('visibilitychange',visibility);
  } catch(error) {worker.terminate();throw error;}
  return {
    get useFade(){return useFade;},
    setOpen:(...args)=>request('setOpen',args),
    prepare:title=>{request('prepare',[title]).catch(fail);},
    turn:({reveal,...args})=>request('turn',[args],{},reveal),
    drag:(...args)=>{request('drag',args).catch(fail);},
    finishDrag:(progress,direction,reveal)=>request('finishDrag',[progress,direction],{},reveal),
    stop(){pending.forEach(task=>{task.reveal=null;});canvas.classList.remove('is-turning');request('stop').catch(fail);},
    dispose(){if(disposed)return;disposed=true;observer.disconnect();document.removeEventListener('visibilitychange',visibility);worker.terminate();pending.forEach(({resolve,timer})=>{clearTimeout(timer);resolve();});pending.clear();}
  };
}

async function create(kind,canvas,options) {
  if(globalThis.Worker&&canvas.transferControlToOffscreen){
    try{return await createWorkerRenderer(kind,canvas,options);}
    catch{
      // A transferred canvas cannot be reused by a main-thread renderer.
      const replacement=canvas.cloneNode();canvas.replaceWith(replacement);canvas=replacement;
    }
  }
  const module=await import('./grantha-scene.js');
  return kind==='pavilion'?module.createPavilion(canvas,options):module.createPageTurn(canvas);
}
export const createPavilion=(canvas,options)=>create('pavilion',canvas,options);
export const createPageTurn=canvas=>create('page',canvas);
