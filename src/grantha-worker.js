import {createBook} from './grantha-scene.js';
let book;
self.addEventListener('message',async({data})=>{
  const {id,method,args=[]}=data;
  try{
    let result;
    if(method==='create'){
      if(!self.requestAnimationFrame)throw new Error('Worker animation unavailable');
      book=await createBook(data.canvas,{viewport:data.viewport,name:data.name,onFailure:()=>postMessage({event:'failure'}),onPose:value=>postMessage({event:'pose',value})});
    }else result=await book?.[method]?.(...args);
    postMessage({id,result,done:true});
  }catch(error){postMessage({id,error:error.message});}
});
