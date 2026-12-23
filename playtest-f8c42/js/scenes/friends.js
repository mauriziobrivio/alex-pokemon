import {arrowButton,alexFace,cue65,pointArrow} from '../trail.js';
import {listen} from '../attention.js';
import {isQuest,getTeam,setTeam} from '../story.js';
import {key,mark} from '../club.js';
import {reactPose} from '../partners.js';
import {el,clear,spriteImg,icon,prefersReducedMotion} from '../ui.js';
import {getStarterId,getPokedex} from '../game.js';
import {read,write} from '../storage.js';
import {pokemonById,zoneById} from '../data.js';
import {cardEl} from '../cards.js';
import {clip} from '../voices.js';
import * as audio from '../audio.js';
import {sfx} from '../sfx.js';
import {sparkleBurst,centerOf,confetti} from '../fx.js';
import {packs,openReward,turnCard,putAway} from '../rewards.js';
import * as music from '../music.js';
import {typeBadges} from '../typeicon.js';
const button=(txt,fn,cl='')=>el('button',{class:'sunbtn '+cl,type:'button',onClick:fn},txt);
const say=k=>audio.playExclusive(clip.line(k));
const backdrop=(root,id)=>{root.style.backgroundImage='linear-gradient(#1b22503d,#22164baf),url("'+zoneById(pokemonById(id)?.zones[0]||'meadow').background+'")'};
export function rewardLabel(){
 const s=packs();
 return s.hand.length?'Finish pack':s.waiting?'Packs · '+s.waiting:'My friends';
}
export function renderFriends(params,ctx){
 music.play('home');
 const root=el('div',{class:'scene buddies'}),area=el('div',{class:'buddy-area'});
 const inStory=!!(params.returnTrip||params.arc);
 let leaving=false;
 const exit=()=>{
   if(leaving||!ctx.alive())return;
   leaving=true;local++;audio.clearVoice();
   const trip=params.memory!==undefined?{id:params.returnTrip,view:'memory',index:params.memory}:{id:params.returnTrip,view:'play'};
   ctx.go(params.from||'home',params.drill||(params.returnTrip?trip:params.arc?{arc:params.arc,earned:params.earned}:{}));
 };
 const path=inStory||params.drill?arrowButton(exit,inStory?'Back to adventure':'Back to practice'):null;
 if(path)root.classList.add('in-story-visit');
 const bar=el('div',{class:'buddy-top'},path||key('Back',exit,'round-key',mark(params.from==='home'?'home':'prev')));
 root.append(bar,area);
 let page=0,local=0;
 function screen(){
  local++;audio.clearVoice();clear(area);root.style.backgroundImage='';
  area.className='buddy-area';
 }
 function opening(){
  screen();const p=packs();if(p.hand.length)return display();
  if(!p.waiting)return album();
  area.append(el('h1',{},'An adventure pack!'));
  const pack=button([el('span',{class:'tear-strip'}),el('span',{class:'foil-sun'},icon('star')),el('strong',{},'Alex’s'),el('span',{},'Field Club'),el('small',{},'Tap to open')],()=>{
   if(pack.disabled)return;pack.disabled=true;const epoch=local;
   audio.clearVoice();audio.play(sfx.whoosh());pack.classList.add('torn');openReward();
   ctx.after(prefersReducedMotion()?0:560,()=>{if(local===epoch){display();say('pack-meet')}});
  },'foilpack');
  area.append(pack);say('pack-open');
 }
 function display(revealed=-1){
  screen();const s=packs(),end=s.cursor===3;
  const title=el('h1',{},end?'Your new cards!':s.cursor?'Who’s next?':'Who’s inside?');
  const row=el('div',{class:'revealhand'});area.append(title,row);
  s.hand.forEach((id,i)=>{
   const mon=pokemonById(id),flipped=i<s.cursor;
   const cell=el('div',{class:'reveal-slot'});
   if(flipped){
    const c=cardEl(mon,{onTap:()=>visit(id,()=>display())});
    if(i===revealed)c.classList.add('turn-over');
    cell.append(c,el('span',{class:'tinyTag'},s.fresh.includes(id)?'New friend':'Shimmer'));
   }else{
    const b=button([el('span',{class:'seal'},icon('star')),el('span',{},String(i+1))],()=>{
     if(i!==packs().cursor||b.disabled)return;
     b.disabled=true;turnCard(i);display(i);const epoch=local;
     audio.play(sfx.sparkle());audio.playExclusive(clip.name(id)).then(()=>{if(ctx.alive()&&epoch===local&&i===2)say('pack-visit')});
    },'mystery');
    b.disabled=i!==s.cursor;b.setAttribute('aria-label','Turn over card '+(i+1));cell.append(b);
   }row.append(cell);
  });
  if(end){
    if(revealed===2)confetti(root);
    area.append(button('Put in my album',()=>{putAway();album()}));
  } else area.append(el('div',{class:'dealHint'},'Tap the glowing card'));
 }
 function album(){
  screen();area.classList.add('album');const s=packs();
  const ids=Object.keys(getPokedex()).map(Number).filter(id=>pokemonById(id));
  const order=[...new Set([...s.hand.slice(0,s.cursor),...(s.latest||[]),read('companion',getStarterId()),...ids].filter(id=>ids.includes(id)))];
  const pages=Math.max(1,Math.ceil(order.length/6));page=Math.min(pages-1,Math.max(0,page));
  const grid=el('div',{class:'owned-grid'});
  for(const id of order.slice(page*6,page*6+6))grid.append(cardEl(pokemonById(id),{onTap:()=>visit(id,album)}));
  const prev=key('Previous',()=>{page--;album()},'round-key',mark('prev')),next=key('Next',()=>{page++;album()},'round-key',mark('next'));
  prev.disabled=page===0;next.disabled=page>=pages-1;
  area.append(el('h1',{},'My Pokémon'),grid,el('div',{class:'buddyfoot'},pages>1?prev:null,
    s.hand.length||s.waiting?button([icon('star'),rewardLabel()],opening,'album-pack'):inStory||params.drill?null:button('Habitats',()=>ctx.go('pokedex')),
    pages>1?next:null));
 }
 function visit(id,back){
  screen();const mon=pokemonById(id);backdrop(root,id);area.classList.add('visit');const epoch=local;
  const pet=button(spriteImg(mon),inStory?choose:()=>react('bounce'),'pet');
  pet.setAttribute('aria-label',inStory?'Invite '+mon.name+' along':'Play with '+mon.name);
  const tag=el('div',{class:'friend-tag'},typeBadges(mon.types,'detail__types'),mon.name);
  const prompt=inStory?'Tap a friend to come along':'Tap to play';
  const msg=el('div',{class:'friend-msg','aria-live':'polite'},prompt);
  const live=()=>ctx.alive()&&!leaving&&epoch===local;
  let action=0;
  let guided=null;
  function resetGuide(){guided?.classList.remove('show-guide');guided=null}
  function point(control){
    resetGuide();guided=control;control.classList.add('show-guide');
  }
  function onward(turn){
    if(path&&live()&&action===turn){point(path);pointArrow(path)}
  }
  ctx.after(300,()=>{if(live()&&action===1)reactPose(pet,id)});
  function react(kind){
    if(!live())return;resetGuide();audio.clearVoice();
    const turn=++action;msg.textContent=kind==='berry'?'A berry for '+mon.name+'!':kind==='heart'?mon.name+' is coming with you!':mon.name+'!';
    const c=centerOf(pet,root);sparkleBurst(root,c.x,c.y,13);
    const treat=kind==='berry'?el('div',{class:'snack'}):kind==='heart'?el('div',{class:'petheart'},'♥'):null;
    if(treat){area.append(treat);ctx.after(1100,()=>treat.remove())}
    reactPose(pet,id,kind==='heart'?'cheer':kind==='berry'?'nod':'wave');
    audio.play(sfx.pop());if(kind==='bounce')audio.playExclusive(clip.name(id));
    if(kind==='heart'){
      let prompted=false;const guideOnce=()=>{if(!prompted){prompted=true;onward(turn)}};
      audio.speak(clip.name(id)).then(guideOnce,guideOnce);ctx.after(1800,guideOnce);
    }else if(kind==='berry'){
      ctx.after(1050,()=>onward(turn));
    }else ctx.after(1650,()=>onward(turn));
    ctx.after(4000,()=>{if(turn===action&&live()&&kind!=='heart')msg.textContent=buddy.getAttribute('aria-pressed')==='true'?mon.name+' is coming with you!':prompt});
  }
  const berry=key('Give berry',()=>react('berry'),'visit-choice feed-pic',
     el('span',{class:'visit-icon'},el('span',{class:'fruit-picture','aria-hidden':'true'})),el('span',{},'Give berry'));
  const picture=el('span',{class:'visit-icon pair-picture'},alexFace(),spriteImg(mon));
  const checked=el('span',{class:'chosen-badge','aria-hidden':'true'},'✓');
  const label=el('span',{},'Come with me');
  const buddy=key('Come with me',choose,'visit-choice take-pic',picture,label,checked);
  const together=el('span',{class:'together-pic','aria-hidden':'true'},alexFace(),el('span',{},'♥'));
  const scene=el('div',{class:'visit-pair'},together,pet);
  function reflect(chosen){
    buddy.setAttribute('aria-pressed',String(chosen));
    scene.classList.toggle('joined',chosen);
    label.textContent=chosen?'With Alex':'Come with me';
  }
  reflect((params.returnTrip?read('guest.'+params.returnTrip):read('companion'))===id);
  function choose(){
    if(!live())return;
    write('companion',id);
    if(params.returnTrip)write('guest.'+params.returnTrip,id);
    if(params.arc&&isQuest(params.arc)&&getTeam(params.arc).length){
      setTeam(params.arc,[id,...getTeam(params.arc).filter(x=>x!==id)]);
    }
    reflect(true);react('heart');
  }
  listen(berry,()=>cue65('feed'));listen(buddy,()=>cue65('play'));
  const actions=el('div',{class:'buddyfoot visit-tools'},berry,buddy,
    path?null:button([icon('battle'),' Battle'],()=>ctx.go('battle',{friend:id})));
  const other=path&&params.id?[]:[button([icon('back'),' Back to cards'],back,'quiet cards-back')];
  area.append(tag,scene,msg,actions,...other);
  // A no-reading tour. The picture speaks before any tap. Interacting cancels
  // the remainder and a new hint points to the same exit after the action.
  async function guide(){
    const turn=++action;resetGuide();audio.clearVoice();
    const current=()=>live()&&turn===action;
    await audio.speak(clip.name(id));
    for(const [target,key] of [[berry,'feed'],[buddy,'play'],[path,'tap']]){
      if(!current())return;if(!target){resetGuide();return}
      point(target);
      const played=await audio.speak(cue65(key));
      if(!current())return;
      if(!played)await new Promise(resolve=>ctx.after(1250,resolve));
    }
  }
  const help=key('Hear what the pictures do',guide,'round-key visit-guide',mark('sound'));
  tag.prepend(help);
  guide();
 }
 if(params.id&&getPokedex()[params.id])visit(params.id,album);
 else if(params.album)album();else opening();
 return root;
}
