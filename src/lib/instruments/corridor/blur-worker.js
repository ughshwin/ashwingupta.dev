import {createBlurRenderer} from './frame-renderer.js';
let draw;
self.addEventListener('message',({data})=>{
  try{
    if(data.type==='init-blur'){
      draw=createBlurRenderer(data.surface,()=>new OffscreenCanvas(1,1));
      self.postMessage({type:'blur-initialized'});
    }else if(data.type==='blur-frame'&&draw){
      const started=performance.now(),blur=draw(data.frame);
      self.postMessage({type:'blur-presented',sequence:data.sequence,blur,elapsed:performance.now()-started});
    }
  }catch(error){self.postMessage({type:'blur-error',message:String(error?.message||error)});}
});
