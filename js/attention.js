// Attentive timing (brief 016): every question is HEARD before it can be answered,
// and Alex can always hear it again. Audio-first, errorless, tap-only.
//
//  • gateAnswers — the answer area arrives a snappy beat AFTER the spoken prompt;
//    until then it's hidden + inert, so a reflex tap can't beat the question.
//  • replayButton — a friendly "hear it again" control that re-speaks the current
//    prompt through the single voice queue (so it never overlaps another line).

import { el, icon } from './ui.js';
import * as audio from './audio.js';
import { sfx } from './sfx.js';

// The ONE tunable: how long after a question appears its answers become tappable.
// Snappy (Alex is impatient) but long enough a reflex tap can't beat the prompt.
export function gateAnswers(container,ctx,play,showHelp){
  const key=Symbol();container.gate=key;container.inert=true;
  container.replayCue=()=>{audio.clearVoice();gateAnswers(container,ctx,play,showHelp)};
  container.classList.remove('q-ready');container.classList.add('q-gate');
  ctx.after(160,async()=>{
    if(!container.isConnected||key!==container.gate)return;
    let ok=0;
    try{ok=await play()}catch{}
    if(!ctx.alive()||!container.isConnected||key!==container.gate)return;
    if(!ok||audio.isMuted())showHelp?.();
    container.inert=false;container.classList.add('q-ready');
  })
}
export function replayButton(onReplay, className = '') {
  return el('button', { class: `btn replay-btn ${className}`.trim(), type: 'button', 'aria-label': 'Hear it again',
    onClick: (e) => { audio.play(sfx.pop()); if(onReplay){const gate=e.currentTarget.closest('.scene')?.querySelector('.q-gate:not(.q-ready)');if(gate?.replayCue){gate.replayCue();return}audio.clearVoice();onReplay()} } }, icon('replay'));
}

// A short tap starts the game. Hold to hear the activity without navigating.
export function listen(node,cue){
 let hear=false,timer;
 const stop=()=>clearTimeout(timer);
 node.addEventListener('pointerdown',()=>{stop();hear=false;timer=setTimeout(()=>{if(node.isConnected){hear=true;audio.playExclusive(cue())}},550)});
 for(const event of ['pointerup','pointercancel','pointerleave'])node.addEventListener(event,stop);
 node.addEventListener('contextmenu',e=>e.preventDefault());
 node.addEventListener('click',e=>{if(hear){hear=false;e.preventDefault();e.stopImmediatePropagation()}},true);
}
