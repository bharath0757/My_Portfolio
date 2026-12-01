import {createPavilion,createPageTurn} from './grantha-scene.js';

let renderer, viewport;
self.addEventListener('message', async ({data}) => {
  const {id,method,args=[]}=data;
  try {
    if(method==='create') {
      if(!self.requestAnimationFrame)throw new Error('Worker animation is unavailable');
      viewport=data.viewport;
      const options={viewport,name:data.name,
        onFailure:()=>postMessage({event:'failure'}),
        onTurning:value=>postMessage({event:'turning',value}),
        onOpacity:value=>postMessage({event:'opacity',value}),
        onSize:value=>postMessage({event:'size',value})};
      renderer=await (data.kind==='pavilion'?createPavilion:createPageTurn)(data.canvas,options);
    } else if(method==='viewport') {
      Object.assign(viewport,args[0]);renderer?.resize?.();renderer?.visibility?.();
    } else if(method==='turn') {
      await renderer.turn({...args[0],reveal:()=>postMessage({event:'reveal',id})});
    } else if(method==='finishDrag') {
      await renderer.finishDrag(...args,()=>postMessage({event:'reveal',id}));
    } else await renderer?.[method]?.(...args);
    postMessage({id,done:true,useFade:renderer?.useFade||false});
  } catch(error) {
    postMessage({id,error:error.message});
  }
});
