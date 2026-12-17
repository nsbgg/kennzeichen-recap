import {test} from 'node:test';
import assert from 'node:assert/strict';
import {storyIndex,swipeStep,shouldTurnWheel} from './story.js';
import {StoryTimer} from './story.js';
test('playback pauses, resumes with remaining time and stops on the last chapter',()=>{
  let time=0,frame=null,turns=0;
  const timer=new StoryTimer(()=>turns++,()=>{},{
    now:()=>time,request:fn=>{frame=fn;return 1},cancel:()=>{frame=null}
  });
  timer.start(false);
  time=3000;frame();timer.pause();
  assert.equal(frame,null);
  time=15000;timer.play();
  time+=2900;frame();assert.equal(turns,0);
  time+=100;frame();assert.equal(turns,1);
  timer.start(true);assert.equal(frame,null);
  assert.equal(timer.playing,false);
});
test('story stops at both ends and supports Home and End',()=>{assert.equal(storyIndex(0,'ArrowLeft',4),0);assert.equal(storyIndex(3,'ArrowRight',4),3);assert.equal(storyIndex(2,'Home',4),0);assert.equal(storyIndex(0,'End',4),3);assert.equal(storyIndex(1,'ArrowRight',4),2);});
test('only deliberate horizontal gestures turn pages',()=>{assert.equal(swipeStep(100,10),-1);assert.equal(swipeStep(-90,12),1);assert.equal(swipeStep(20,0),0);assert.equal(swipeStep(80,100),0);});
test('zoom gestures and editor scrolling are never captured',()=>{assert.equal(shouldTurnWheel({deltaY:90,ctrlKey:true},true),false);assert.equal(shouldTurnWheel({deltaY:90,metaKey:true},true),false);assert.equal(shouldTurnWheel({deltaY:90},false),false);assert.equal(shouldTurnWheel({deltaY:90},true),true);});
