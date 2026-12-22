// Audio is a prompt, never a lock on the answers.
import { el, icon } from './ui.js';
import * as audio from './audio.js';
import { sfx } from './sfx.js';

export function gateAnswers(container,ctx,play,showHelp){
  const key=Symbol();
  container.gate=key;
  container.inert=false;
  container.classList.add('q-gate','q-ready');
  if(!container.interruptCue){
    container.interruptCue=e=>{
      if(!e.target.closest?.('button,[role=button]')||e.target.closest?.('button')?.disabled)return;
      container.gate=null;
      audio.clearVoice();
      container.querySelectorAll('.previewing').forEach(el=>el.classList.remove('previewing'));
    };
    container.addEventListener('click',container.interruptCue,true);
  }
  const current=()=>ctx.alive()&&container.isConnected&&container.gate===key;
  Promise.resolve().then(async()=>{
    if(!current())return;
    let ok=0;
    try{ok=await play(current)}catch{}
    if(current()&&(!ok||audio.isMuted()))showHelp?.();
  });
}
export function replayButton(onReplay, className = '') {
  return el('button', { class: `btn replay-btn ${className}`.trim(), type: 'button', 'aria-label': 'Hear it again',
    onClick: (e) => { audio.play(sfx.pop()); if(onReplay){audio.clearVoice();onReplay()} } }, icon('replay'));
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
