/** One renderer bridge for the entire physical book; static HTML remains the fallback. */
export async function createBookRenderer(canvas,options){
  if(globalThis.Worker&&canvas.transferControlToOffscreen){
    const worker=new Worker(new URL('./grantha-worker.js',import.meta.url),{type:'module'});
    const pending=new Map();let serial=0,dead=false,initialized=false;
    const fail=()=>{dead=true;worker.terminate();for(const p of pending.values()){clearTimeout(p.timer);p.reject(new Error('Graphics unavailable'));}pending.clear();if(initialized)options.onFailure();};
    const request=(method,args=[],extra={})=>new Promise((resolve,reject)=>{
      if(dead){reject(new Error('Graphics unavailable'));return;}
      const id=++serial,timer=setTimeout(fail,method==='create'?15000:8000);pending.set(id,{resolve,reject,timer});
      const transfer=extra.canvas?[extra.canvas]:method==='cachePage'?args[0].images.map(image=>image.bitmap):[];
      try{worker.postMessage({id,method,args,...extra},transfer);}catch(error){clearTimeout(timer);pending.delete(id);reject(error);}
    });
    worker.addEventListener('error',event=>{event.preventDefault();fail();});
    worker.addEventListener('message',({data})=>{
      if(data.event==='failure'){fail();return;}if(data.event==='pose'){options.onPose(data.value);return;}
      const p=pending.get(data.id);if(!p)return;clearTimeout(p.timer);pending.delete(data.id);if(data.error)p.reject(new Error(data.error));else p.resolve(data.result);
    });
    try{
      await request('create',[],{canvas:canvas.transferControlToOffscreen(),viewport:options.viewport,name:options.name});initialized=true;
      return new Proxy({dispose(){dead=true;worker.terminate();for(const p of pending.values()){clearTimeout(p.timer);p.resolve();}pending.clear();}},{get(target,key){if(key==='then')return undefined;return target[key]||((...args)=>request(key,args));}});
    }catch{worker.terminate();const replacement=canvas.cloneNode();canvas.replaceWith(replacement);canvas=replacement;}
  }
  const {createBook}=await import('./grantha-scene.js');const book=await createBook(canvas,options);return new Proxy(book,{get(target,key){return typeof target[key]==='function'?((...args)=>Promise.resolve(target[key](...args))):target[key];}});
}
