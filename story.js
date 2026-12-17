export function storyIndex(index,key,count){
  if(key==='Home')return 0;
  if(key==='End')return count-1;
  return Math.max(0,Math.min(count-1,index+(key==='ArrowRight'?1:key==='ArrowLeft'?-1:0)));
}
export function swipeStep(dx,dy){return Math.abs(dx)>=50&&Math.abs(dx)>Math.abs(dy)*1.5?(dx<0?1:-1):0;}
export function shouldTurnWheel(event,open){return open&&!event.ctrlKey&&!event.metaKey;}

const duration=6000;
export class StoryTimer{
  constructor(next,progress,clock={now:()=>performance.now(),request:fn=>requestAnimationFrame(fn),cancel:id=>cancelAnimationFrame(id)}){
    Object.assign(this,{next,progress,clock,playing:false,elapsed:0,last:false});
  }
  start(last,auto=true){
    this.pause();this.elapsed=0;this.last=last;
    this.progress(last?1:0);
    if(auto&&!last)this.play();
  }
  pause(){
    if(!this.playing)return;
    this.clock.cancel(this.frame);this.playing=false;
    this.elapsed=this.clock.now()-this.origin;
  }
  play(){
    if(this.last||this.playing)return;
    this.playing=true;this.origin=this.clock.now()-this.elapsed;
    const tick=()=>{
      if(!this.playing)return;
      const p=Math.min(1,(this.clock.now()-this.origin)/duration);
      this.progress(p);
      if(p===1){this.pause();this.next()}
      else this.frame=this.clock.request(tick);
    };
    this.frame=this.clock.request(tick);
  }
}

export class StoryController{
  constructor({dialog,onChange,onStop}){
    this.dialog=dialog;this.onChange=onChange;
    this.previous=dialog.querySelector('#prev');this.next=dialog.querySelector('#next');
    this.toggle=dialog.querySelector('#toggle');
    this.reduce=matchMedia('(prefers-reduced-motion: reduce)');
    this.timer=new StoryTimer(()=>this.go(this.index+1,true),p=>this.chapters[this.index].style.setProperty('--progress',p));
    this.previous.onclick=()=>this.go(this.index-1);
    this.next.onclick=()=>this.go(this.index+1);
    dialog.querySelector('#replay').onclick=()=>this.go(this.index);
    this.toggle.onclick=()=>{
      if(this.timer.last)this.go(0,!this.reduce.matches);
      else if(this.timer.playing)this.pause();
      else {this.timer.play();this.updateButton()}
    };
    this.reduce.addEventListener('change',()=>{if(this.reduce.matches)this.pause()});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pause()});
    dialog.addEventListener('keydown',event=>{
      if(event.key===' '&&!event.target.closest('button')){event.preventDefault();this.toggle.click();return}
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();
      const next=storyIndex(this.index,event.key,this.count);
      if(next!==this.index)this.go(next);
    });
    const canvas=dialog.querySelector('canvas');let start;
    canvas.addEventListener('touchstart',event=>{
      const t=event.touches[0];start=event.touches.length===1?{x:t.clientX,y:t.clientY}:null;
    },{passive:true});
    canvas.addEventListener('touchcancel',()=>{start=null},{passive:true});
    canvas.addEventListener('touchend',event=>{
      if(!start)return;
      const t=event.changedTouches[0];const step=swipeStep(t.clientX-start.x,t.clientY-start.y);start=null;
      if(step)this.go(this.index+step);
    },{passive:true});
    canvas.addEventListener('wheel',event=>{
      if(!shouldTurnWheel(event,dialog.open))return;
      event.preventDefault();const now=performance.now();
      if(Math.abs(event.deltaY)>25&&now-this.lastWheel>600){this.lastWheel=now;this.go(this.index+Math.sign(event.deltaY))}
    },{passive:false});
    dialog.querySelector('#close-story').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{this.pause();onStop();this.opener?.focus()});
  }
  pause(){this.timer.pause();this.updateButton()}
  updateButton(){
    const label=this.timer.last?'Story von vorne starten':this.timer.playing?'Automatischen Wechsel pausieren':'Automatischen Wechsel starten';
    this.toggle.setAttribute('aria-label',label);this.toggle.title=label;
    this.toggle.querySelector('use').setAttribute('href',this.timer.playing?'#pause-icon':'#play-icon');
  }
  go(i,auto=this.timer.playing,opening=false){
    if(i<0||i>=this.count)return;
    const direction=opening?0:Math.sign(i-this.index);
    this.index=i;
    this.previous.disabled=i===0;this.next.disabled=i===this.count-1;
    if(document.activeElement.disabled)this.dialog.focus();
    this.chapters.forEach((b,j)=>{
      b.setAttribute('aria-current',String(i===j));b.style.setProperty('--progress',j<i?1:0);
    });
    this.onChange(i,direction);
    this.timer.start(i===this.count-1,auto);this.updateButton();
  }
  open(i,opener){
    this.chapters=[...this.dialog.querySelectorAll('[data-chapter]')];
    this.count=this.chapters.length;
    this.chapters.forEach((button,index)=>button.onclick=()=>this.go(index));
    this.opener=opener;this.lastWheel=-Infinity;
    this.dialog.showModal();this.dialog.querySelector('#story').focus();
    this.go(i,!this.reduce.matches,true);
  }
}
