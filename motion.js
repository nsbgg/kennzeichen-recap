// Shared milliseconds and curves for card transitions and the story's reveal timeline.
export const motionTokens={
  duration:{fast:180,normal:350,slow:600,count:1000,story:2700},
  easing:'cubic-bezier(0.22, 1, 0.36, 1)',
  distance:{card:48,reveal:36},
};
export const REVEAL_DURATION=motionTokens.duration.story;
export function revealProgress(elapsed,delay=0,duration=motionTokens.duration.slow){
  const t=Math.max(0,Math.min(1,(elapsed-delay)/duration));
  return 1-(1-t)**3;
}
export function countAt(target,progress){return Math.round(target*Math.max(0,Math.min(1,progress)));}
