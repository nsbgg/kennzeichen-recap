import {motionTokens,REVEAL_DURATION} from './motion.js';

function browserEnvironment(canvas){
  return {
    now:()=>performance.now(),
    requestFrame:fn=>requestAnimationFrame(fn),
    cancelFrame:id=>cancelAnimationFrame(id),
    query:matchMedia('(prefers-reduced-motion: reduce)'),
    visible:()=>{const r=canvas.getBoundingClientRect();return !document.hidden&&r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight;},
    onVisibility:fn=>document.addEventListener('visibilitychange',()=>fn(document.hidden)),
    observe:fn=>{if(typeof IntersectionObserver==='function'){const observer=new IntersectionObserver(entries=>fn(entries[0].isIntersecting),{threshold:.15});observer.observe(canvas);}},
  };
}

// Owns one timeline: replacing a scene cancels both RAF work and its exit/entry.
export class CardPlayer{
  constructor(canvas,render,environment=browserEnvironment(canvas)){
    Object.assign(this,{canvas,render,env:environment,version:0,frame:null,model:null,animations:new Set(),pending:false});
    this.env.query.addEventListener('change',()=>{if(this.env.query.matches)this.finish();});
    this.env.onVisibility(hidden=>{if(hidden)this.finish();});
    this.env.observe(visible=>{if(visible&&this.pending&&!this.env.query.matches)this.show(this.model,this.page,{transition:false});else if(!visible&&(this.frame!==null||this.animations.size>0))this.finish();});
  }
  cancel(){this.version++;if(this.frame!==null)this.env.cancelFrame(this.frame);this.frame=null;for(const a of this.animations)a.cancel();this.animations.clear();this.pending=false;}
  finish(){this.cancel();if(this.model!==null)this.render(this.canvas,this.model,this.page,{elapsed:Infinity});}
  transition(keyframes,duration,done){
    const animation=this.canvas.animate(keyframes,{duration,easing:motionTokens.easing,fill:'forwards'});
    this.animations.add(animation);
    animation.finished.then(()=>{this.animations.delete(animation);animation.cancel();done?.();},()=>{});
  }
  show(model,page,{transition=true,direction=1}={}){
    const hadScene=this.model!==null;this.cancel();this.model=model;this.page=page;
    if(this.env.query.matches||!this.env.visible()){
      this.render(this.canvas,model,page,{elapsed:Infinity});this.pending=!this.env.query.matches;return;
    }
    const version=this.version;
    const enter=()=>{
      if(version!==this.version)return;
      if(this.env.query.matches||!this.env.visible()){this.finish();return;}
      const start=this.env.now();
      this.render(this.canvas,model,page,{elapsed:0});
      this.transition([{opacity:0,transform:`translateX(${direction*motionTokens.distance.card}px) scale(.98)`},{opacity:1,transform:'translateX(0) scale(1)'}],motionTokens.duration.normal);
      const tick=time=>{
        if(version!==this.version)return;
        const elapsed=Math.max(0,time-start);
        if(elapsed>=REVEAL_DURATION){this.frame=null;this.render(this.canvas,model,page,{elapsed:Infinity});return;}
        this.render(this.canvas,model,page,{elapsed});this.frame=this.env.requestFrame(tick);
      };
      this.frame=this.env.requestFrame(tick);
    };
    if(transition&&hadScene)this.transition([{opacity:1,transform:'translateX(0) scale(1)'},{opacity:0,transform:`translateX(${-direction*motionTokens.distance.card}px) scale(.98)`}],motionTokens.duration.fast,enter);
    else enter();
  }
}
