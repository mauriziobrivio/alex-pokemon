import {storyMotion} from '../cinema.js';
import {el,clear,icon,charImg,prefersReducedMotion} from '../ui.js';
import * as audio from '../audio.js';
import * as music from '../music.js';
import {clip} from '../voices.js';
import {sfx} from '../sfx.js';
import {currentMission,earn} from '../story.js';
import {observe} from '../learning.js';
import {bridgeCheck} from '../rewards.js';

import {replayButton} from '../attention.js';
const button=(name,action,cl='')=>el('button',{class:'sunbtn '+cl,type:'button',onClick:action},name);
const line=key=>clip.line('bridge-'+key);
export function renderBridge({story=false,goal=14,from='story',returnArc},ctx){
 const quest=story&&currentMission('savemama')?.zone==='bridge';
 if(quest)goal=14;
 if(!Number.isInteger(goal)||goal<11||goal>20)goal=14;
 const exit=()=>ctx.go(quest?'story':from,quest?{arc:'savemama'}:returnArc?{arc:returnArc}:{});
 const root=el('div',{class:'scene bridge-world'});
 let signResult,quantityResult;
 const box=el('div',{class:'bridge-action'}),lights=new Set(),history=[];
 const caption=el('div',{class:'bridge-title','aria-live':'polite'},'Which bridge?');
 const extra=el('div',{class:'bridge-hint','aria-live':'polite'});
 let step='sign',spoken=0,assisted=false,firstCheck=true,signHelp=false,signFirst=true,helped=false;
 let play,repeatFilm;
 music.play('home');
 const goBack=button(icon('back'),exit,'bridge-back');goBack.setAttribute('aria-label','Back');
 const replay=replayButton(()=>{if(modelling){modelling=false;demo++}repeatFilm?.();play?.()});
 root.append(el('div',{class:'bridge-house'},charImg('assets/characters/mama/mama-greeting.png','mother','Mama')),goBack,caption,extra,box,replay);
 function narrate(urls,after){
   audio.clearVoice();const gen=++spoken;
   audio.speakSequence(urls,.12,0).then(d=>{if(ctx.alive()&&gen===spoken)after?.(d)});
 }
 const deck=el('div',{class:'fork-signs'});
 const other=goal===14?12:goal===12?16:14;
 const signs=Math.random()<.5?[goal,other]:[other,goal];
 let ready=false,modelling=false,demo=0;
 function signNotice(){
   if(step==='sign'&&signFirst){signHelp=true;ready=true;caption.textContent='Find '+goal;extra.textContent='Match the number'}
 }
 play=()=>{if(step!=='sign')return;ready=true;deck.inert=false;
  narrate([goal===14?line('sign-14'):clip.prompt(goal)],d=>{
    if(!d)signNotice();
  });
 };
 signs.forEach(n=>deck.append(button(String(n),e=>{
  if(!ready||step!=='sign')return;
  audio.clearVoice();
  if(signFirst){signResult=['recognition',goal,n===goal,signHelp,signs.join('-')];signFirst=false}
  if(n!==goal){
   signHelp=true;caption.textContent='Find '+goal;audio.play(sfx.soft());deck.querySelectorAll('button')[signs.indexOf(goal)].classList.add('trace');
   narrate([clip.number(n),clip.reprompt(goal)]);return;
  }
  count();audio.play(sfx.pop());
 },'woodsign')));
 box.append(deck);play();
 function count(){
  step='count';clear(box);root.classList.add('on-bridge');
  caption.textContent='Light '+goal+' lanterns';extra.textContent='Ring the bell when you’re ready';
  const banks=el('div',{class:'banks'}),fixed=el('div',{class:'bank permanent','aria-label':'Ten lit lanterns'}),switches=el('div',{class:'bank'});
  const lit=()=>10+lights.size;
  const lamp=()=>el('span',{class:'paperlamp','aria-hidden':'true'},el('i'));
  const buttons=[];
  const undo=button([icon('back'),'Undo'],()=>{if(history.length)toggle(history.pop(),false)},'quiet');
  undo.disabled=true;
  const together=button('Count with me',hint,'quiet');
  const bell=button(el('span',{class:'brassbell'}),check,'bell');
  bell.setAttribute('aria-label','Ring the bell');
  for(let i=0;i<10;i++){
    fixed.append(el('span',{class:'lamp lit'},lamp()));
    const b=button(lamp(),()=>toggle(i),'lamp');
    b.setAttribute('aria-label','Lantern '+(i+1));b.setAttribute('aria-pressed','false');
    switches.append(b);buttons.push(b);
  }
  banks.append(fixed,switches);
  box.append(banks,el('div',{class:'bridge-tools'},undo,bell,together));
  play=()=>narrate(goal===14?[line('start-14')]:[line('make'),clip.number(goal)]);
  play();ctx.after(5700,()=>{if(step==='count'&&!history.length&&!assisted&&spoken===2)audio.speak(line('bell'))});
  function toggle(i,remember=true,model=false){
    if(!model){modelling=false;demo++}
    if(step!=='count')return;
    if(remember)history.push(i);
    const on=!lights.has(i);if(on)lights.add(i);else lights.delete(i);
    buttons[i].classList.toggle('lit',on);buttons[i].setAttribute('aria-pressed',String(on));
    buttons.forEach(b=>b.classList.remove('show-me'));
    undo.disabled=!history.length;
    audio.play(on?sfx.sparkle():sfx.pop());
    extra.textContent=assisted?'Ten and '+lights.size+' more':'Ring the bell when you’re ready';
    if(assisted)audio.playExclusive(clip.number(lit()));
  }
  function hint(){
    if(step!=='count'||modelling)return;
    assisted=true;
    const remaining=goal-lit();
    if(helped&&remaining){
      if(modelling)return;
      modelling=true;const turn=++demo;
      const one=()=>{
        if(step!=='count'||turn!==demo)return;
        if(lit()===goal){modelling=false;extra.textContent='Together • '+goal+' lanterns';narrate([clip.number(goal),line('bell')]);return}
        const next=buttons.findIndex((b,i)=>lights.has(i)===(lit()>goal));
        toggle(next,true,true);ctx.after(1050,one)
      };one();return;
    }
    helped=true;together.textContent='Finish together';
    const idx=buttons.findIndex((b,i)=>lights.has(i)===(remaining<0));
    if(remaining&&idx>=0)buttons[idx].classList.add('show-me');
    extra.textContent='Ten and '+(goal-10)+' more';
    narrate([line('help'),clip.number(lit())]);
  }
  function check(){
    if(step!=='count')return;
    modelling=false;demo++;const result=bridgeCheck(lit(),goal);
    if(firstCheck){quantityResult=['quantity',goal,result==='win',assisted,[...lights].join('-')];firstCheck=false}
    if(result!=='win'){
     assisted=true;extra.textContent=result==='up-one'?'Try one more':result==='down-one'?'Turn one off':'Let’s count together';
     const idx=buttons.findIndex((b,i)=>lights.has(i)===(lit()>goal));
     if(idx>=0)buttons[idx].classList.add('show-me');
     narrate([line(result)]);return;
    }
    step='home';observe(...signResult);observe(...quantityResult);root.classList.add('across');banks.inert=true;
    // Reveal the crossing in the existing win state. Leave the child's real
    // lanterns, equation and reward controls on the screen.
    const crossing=charImg('assets/screens/scene-savemama-beat-bridge.webp','bridge-illustration','Alex crosses to Mama');
    const reveal=()=>root.classList.add('has-crossing');
    crossing.addEventListener('load',reveal);
    if(crossing.complete && crossing.naturalWidth)reveal();
    root.append(crossing);
    repeatFilm=storyMotion(root,ctx,'savemama-12','bridge-illustration bridge-movie')?.restart;
    root.querySelector('.bridge-movie')?.addEventListener('loadeddata',reveal);
    if(quest&&currentMission('savemama')?.zone==='bridge')earn('savemama','bridge');
    caption.textContent=goal===20?'Two tens • 20':'10 + '+(goal-10)+' = '+goal;
    extra.textContent='You lit the way home!';
    audio.play(sfx.catch());
    play=()=>narrate(goal===14?[line('win-14')]:[clip.number(goal),line('win')]);play();
    const tools=box.querySelector('.bridge-tools');
    const onward=button(quest?'Onward':returnArc?'Map':from==='games'?'Games':'Home',exit);
    const again=button('Cross again',()=>ctx.go('bridge',{from,returnArc,goal:[12,16,11,15,13,17,19,18,20,14][[14,12,16,11,15,13,17,19,18,20].indexOf(goal)]}),'quiet');
    tools.replaceChildren(...(quest?[onward]:[again,onward]));
    if(quest)tools.append(button('Open pack',()=>ctx.go('friends',{from:'story',arc:'savemama'})));
    if(!prefersReducedMotion()){
      const spark=el('div',{class:'flying-light'});root.append(spark);
      spark.addEventListener('animationend',()=>spark.remove(),{once:true});
    }
  }
 }
 return root;
}
