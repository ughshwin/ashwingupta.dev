import {createFrameRenderer} from './frame-renderer.js';
let renderer;
self.addEventListener('message',({data})=>{
  try{
    if(data.type==='init'){
      renderer=createFrameRenderer(data.grid,data.particles,()=>new OffscreenCanvas(48,48));
      self.postMessage({type:'initialized'});
    }else if(data.type==='frame'&&renderer){
      const started=performance.now();
      const result=renderer.draw(data.frame);
      self.postMessage({type:'presented',sequence:data.sequence,elapsed:performance.now()-started,...result});
    }
  }catch(error){self.postMessage({type:'error',message:String(error?.message||error)});}
});
