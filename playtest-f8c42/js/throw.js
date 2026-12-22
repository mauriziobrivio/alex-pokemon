import {el, spriteImg,icon,prefersReducedMotion} from './ui.js';
import * as audio from './audio.js';
import {sfx} from './sfx.js';
import {mark} from './club.js';

// One gentle sweep per 2.4s. The centre of the track is always the target.
// Each ball spans a wider interval and the last one always lands.
const widths=[.40,.56,.74,1];
export function aim(ms,turn){
 // A slow pass through the centre makes letting go forgiving on touch.
 const phase=Math.max(0,ms)%2400/1200;
 const t=(phase<=1?phase:2-phase)*2-1;
 const pos=.5+.5*(.56*t+.44*t*t*t);
 return {pos,good:Math.abs(pos-.5)<=widths[turn]/2};
}
export function throwGame(host,ctx,mon,landscape,win,back){
 const reduced=prefersReducedMotion();
 const layer=el('section',{class:'throw-game',style:{backgroundImage:'linear-gradient(#1027492e,transparent 30%,#10274955),url("'+landscape+'")'}});
 const ball=i=>el('span',{class:'orb orb-'+i,'aria-hidden':'true'});
 const queue=el('div',{class:'throw-queue'},[0,1,2,3].map(ball));
 const wild=el('div',{class:'throw-wild'},spriteImg(mon));
 const prompt=el('div',{class:'throw-help','aria-live':'polite'});
 const zone=el('div',{class:'good-zone'},mark('check'));
 const pin=el('span',{class:'throw-pin'});
 const rail=el('div',{class:'throw-track'},zone,pin);
 const button=el('button',{class:'throw-pad',type:'button','aria-label':'Hold, then release on the check mark to catch '+mon.name});
 const exit=el('button',{class:'throw-back club-key round-key','aria-label':'Back',onClick:()=>{clear();back()}},mark('prev'));
 const hand=icon('tap','hold-finger');
 const hud=el('div',{class:'throw-hud'},prompt,rail,button);
 layer.append(exit,queue,wild,hud);
 const below=[...host.children].map(node=>[node,!!node.inert]);
 below.forEach(([node])=>{node.inert=true});
 function clear(){
   active=false;layer.remove();
   below.forEach(([node,was])=>{node.inert=was});
 }
 host.append(layer);
 let turn=0,held=null,start=0,busy=false,active=true;
 function reset(){
   zone.style.width=(100*widths[turn])+'%';
   pin.style.left='0%';
   layer.classList.remove('on-mark','flying','landed','holding');
   prompt.textContent=turn===3?'Tap to catch!':'Hold, then let go';
   button.replaceChildren(ball(turn),hand);
   queue.setAttribute('aria-label',(4-turn)+' balls left');
   [...queue.children].forEach((b,i)=>{b.classList.toggle('used',i<turn);b.classList.toggle('next-up',i===turn)});
   busy=false;
 }
 reset();
 function live(){return active&&ctx.alive()&&layer.isConnected}
 function move(){
    if(!live()||held===null)return;
    const {pos,good}=aim(performance.now()-start,turn);
    pin.style.left=(pos*100)+'%';
    layer.classList.toggle('on-mark',good);
    if(good&&!reduced&&prompt.textContent!=='Let go!')audio.play(sfx.sparkle());
    const label=good?'Let go!':'Hold…';
    if(prompt.textContent!==label)prompt.textContent=label;
    requestAnimationFrame(move);
 }
 function hold(key){
   if(busy||held!==null||!live())return;
   held=key;start=performance.now();audio.clearVoice();audio.play(sfx.pop());
   layer.classList.add('holding');move();
 }
 function release(key,cancel=false,assist=false){
    if(held!==key||!live())return;
    held=null;
    if(cancel){reset();return}
    const hit=assist||aim(performance.now()-start,turn).good;
    busy=true;
    layer.classList.remove('holding');
    const fly=button.firstChild;
    const a=fly.getBoundingClientRect(),b=wild.getBoundingClientRect();
    const x=b.left+b.width*.5-a.left-a.width*.5,y=b.top+b.height*.65-a.top-a.height*.5;
    const pose=t=>'translate('+x*t+'px,'+(y*t-4*t*(1-t)*Math.abs(y)*.65)+'px) rotate('+t*540+'deg) scale('+(1-.50*t)+')';
    audio.play(sfx.whoosh());layer.classList.add('flying');
    if(!reduced)fly.animate?.(Array.from({length:31},(_,i)=>({transform:pose(i/30)})),{duration:570,fill:'forwards'});
    prompt.textContent=' ';
    ctx.after(reduced?30:570,()=>{
      if(!live())return;
      if(!hit){
        audio.play(sfx.soft());turn++;reset();prompt.textContent=turn===3?'Tap to catch!':'Try again!';
        return;
      }
      layer.classList.add('landed');
      for(let j=0;j<3&&!reduced;j++)ctx.after(j*245,()=>{if(live())audio.play(sfx.wobble())});
      ctx.after(reduced?110:770,()=>{
        if(!live())return;
        clear();audio.play(sfx.catch());win();
      });
    });
 }
 button.addEventListener('pointerdown',e=>{
   if(e.isPrimary===false||e.button>0||busy||held!==null)return;
   e.preventDefault();button.setPointerCapture?.(e.pointerId);hold(e.pointerId);
 });
 button.addEventListener('pointerup',e=>release(e.pointerId));
 for(const name of ['pointercancel','lostpointercapture'])button.addEventListener(name,e=>release(e.pointerId,true));
 button.addEventListener('contextmenu',e=>e.preventDefault());
 button.addEventListener('keydown',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)hold('key')}});
 button.addEventListener('keyup',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();release('key')}});
 button.addEventListener('blur',()=>release('key',true));
 button.addEventListener('click',e=>{if(e.detail===0&&!busy&&held===null){hold('access');release('access',false,true)}});
 return layer;
}
