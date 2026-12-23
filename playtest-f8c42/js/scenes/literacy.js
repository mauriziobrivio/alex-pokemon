import {el,icon,spriteImg} from '../ui.js';
import {clip} from '../voices.js';
import * as audio from '../audio.js';
import * as music from '../music.js';
import * as mastery from '../mastery.js';
import {CVC_WORDS,wordBuildable,graphemes,soundKey,sequence,LETTER_SOUND,spawnPool,pokemonById} from '../data.js';
import {getStarterId,recordWord,getWords,getPokedex,recordCatch} from '../game.js';
import {read,write} from '../storage.js';
import {observe} from '../learning.js';
import {earn} from '../story.js';
import {award} from '../rewards.js';
import {sfx} from '../sfx.js';

import {throwGame} from '../throw.js';

const alphabet=[...new Set('satipnckehrmdgoulfbjqvwxyzabcdefghijklmnopqrstuvwxyz')];
const cue=k=>'playtest-f8c42/audio/'+k+'.mp3';
const labels={match:'Big & little',sound:'Find the sound',first:'First sound',last:'Last sound',build:'Build the word',read:'Find the word',sentence:'Read together'};
const shuffle=a=>a.map(v=>[Math.random(),v]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const same=(a,b)=>a===b||LETTER_SOUND[a]&&LETTER_SOUND[a]===LETTER_SOUND[b];
const sound=(w,g)=>clip.phoneme(soundKey(w,g));
const readable=()=>CVC_WORDS.filter(w=>!['this','then'].includes(w)&&wordBuildable(w,mastery.unlockedLetterSet()));
// Keep the authored actions at the beach, mountain and berry forest. Clues in
// the remaining story lessons are guided even before all sounds are unlocked.
export const literacyPlan={
 savedada:{meadow:['match','sound','read'],forest:['first','build','read'],desert:['first','last','build'],grove:['sound','build','read'],cave:['first','build','read'],snowfield:['last','build','read']},
 savemama:{meadow:['match','sound','read'],beach:['first','build','read'],fork:['match','last','build'],desert:['sound','first','read'],snowfield:['last','build','read'],grove:['first','build','read'],reunion:['first','build','read']}
};
const phrases=['Pat sat.','Tap, Pat!','Sit, Pat!','Nap, Pat!','Dad sat.','Pat can hop.','Dad can run.','Dad can sit.','Pat had fun.'];
const partsOf=line=>line.toLowerCase().match(/[a-z]+/g);
const changeCount=(a,b)=>[...a].filter((c,i)=>b[i]!==c).length;
function wordFoils(word,visible=[]){
 const rest=shuffle(readable().filter(w=>w!==word&&!visible.includes(w)));
 const close=rest.find(w=>w.length===word.length&&changeCount(word,w)===1);
 const far=rest.find(w=>w.length===word.length&&changeCount(word,w)>1);
 return [...new Set([close,far,...rest].filter(Boolean))].slice(0,2);
}
function wildFriend(place){
 const pool=spawnPool(place),dex=getPokedex(),fresh=pool.filter(x=>!dex[x.id]);
 return pick(fresh.length?fresh:pool);
}
export function renderLiteracy(params={},ctx){
 const {story,arc,zone}=params, hunt=params.mode==='hunt';
 const plan=story?literacyPlan[arc][zone]:hunt?['first','build','read']:Array(3).fill(params.mode||'match');
 const freeGroup=({match:'letters',sound:'letters',first:'phonics',last:'phonics',build:'phonics',read:'words',sentence:'words'})[params.mode]||'reading';
 const known=new Set(getWords()),pool=readable();
 const deck=shuffle(pool).sort((a,b)=>Number(known.has(a))-Number(known.has(b)));
 const lines=shuffle(phrases.filter(line=>partsOf(line).every(w=>pool.includes(w))));
 const place=story?zone:'meadow';
 const friend=hunt||params.catchAfter?wildFriend(place):null;
 const root=el('div',{class:'scene literacy'});
 music.play('home');
 const button=(label,fn,cl='lit-action',body=label)=>el('button',{class:cl,type:'button','aria-label':label,onClick:fn},body);
 let step=0,lastLetter='',active=0,ended=false,replay=()=>{};
 const back=()=>{active++;audio.clearVoice();ctx.go(story?'story':'games',story?{arc}:{group:freeGroup})};
 const heard=button('Hear again',()=>replay(true),'round-key',icon('replay'));
 const header=el('header',{class:'lit-header'},button('Back',back,'round-key',icon('back')),el('h1',{},story?'Letter quest':hunt?'Word hunt':'Reading school'),heard);
 const companion=friend||pokemonById(read('companion',getStarterId())||25);
 const stars=el('div',{class:'lit-stars','aria-label':'Lesson progress'},...plan.map(()=>el('span',{},'★')));
 const panel=el('main',{class:'lit-panel'}),buddy=el('div',{class:'lit-buddy'},spriteImg(companion,{silhouette:!!friend}));
 root.append(header,stars,panel,buddy);
 const visual=read('literacy.visual',{});
 function visualTarget(){
  const limit=Math.min(26,6+Math.floor(Object.values(visual).filter(n=>n>=2).length/3)*4);
  return pick(alphabet.slice(0,limit).filter(x=>x!==lastLetter).flatMap(x=>Array(visual[x]>=2?1:4).fill(x)));
 }
 function round(){
  const id=++active,live=()=>id===active&&ctx.alive()&&!ended;
  const mode=plan[step],word=story?params.word:hunt?deck[0]:deck[step],gs=graphemes(word);
  let solved=false,helped=false,missed=false,serial=0,reveal=()=>{},repeat=[],heardTarget=false;
  heard.disabled=false;audio.clearVoice();panel.replaceChildren();panel.className='lit-panel mode-'+mode;
  const prompt=el('p',{class:'lit-prompt'}),model=el('div',{class:'lit-model'});
  const options=el('div',{class:'lit-options'}),msg=el('p',{class:'lit-feedback','aria-live':'polite'}),actions=el('div',{class:'lit-actions'});
  panel.append(el('h2',{},labels[mode]),prompt,model,options,msg,actions);
  const canPlay=()=>live()&&!solved;
  function show(){if(canPlay()){helped=true;reveal()}}
  actions.append(button('Show me',()=>{show();replay(true)},'lit-action hint'));
  function play(urls){
   const take=++serial;
   audio.clearVoice();
   if(audio.isMuted()){show();return}
   const failed=()=>{if(canPlay()&&take===serial)show()};
   audio.speakSequence(urls).then(ok=>{if(!ok)failed();else if(canPlay()&&take===serial)heardTarget=true},failed);
  }
  replay=hint=>{if(canPlay()){if(hint)helped=true;play(repeat)}};
  // Keep the visual hint available during a slow download. Superseded
  // instructions must never interrupt a later tile or another game.
  function ask(instruction,again,help,needsModel=false){
   repeat=again;reveal=help;heardTarget=false;
   if(needsModel||audio.isMuted())show();
   play([...instruction,...again]);
  }
  const next=()=>{if(!live()||!solved)return;if(++step<plan.length)round();else finish()};
  function success(text,urls,record){
   if(!canPlay())return;solved=true;serial++;heard.disabled=true;record();
   options.querySelectorAll('button').forEach(b=>b.disabled=true);
   msg.textContent=text;stars.children[step].classList.add('earned');
   buddy.classList.remove('lit-cheer');void buddy.offsetWidth;buddy.classList.add('lit-cheer');
   if(friend&&step===plan.length-1)buddy.replaceChildren(spriteImg(friend));
   audio.clearVoice();audio.play(sfx.sparkle());audio.speakSequence(urls);
   actions.replaceChildren(button(step===plan.length-1?'Finish':'Next',next,'lit-action gold-go'));
  }
  function miss(b){
   missed=true;b.disabled=true;b.classList.add('retry');
   audio.play(sfx.soft());show();replay(false);
  }
  function choose(items,correct,win){
   shuffle([...new Set([correct,...items])]).forEach(item=>{
    const b=button(item,()=>{
     if(!canPlay()||b.disabled)return;
     if(item!==correct){miss(b);return}
     if(!heardTarget&&mode!=='match')helped=true;
     b.classList.add('correct');win();
    },'lit-choice');options.append(b);
   });
  }
  const foils=t=>shuffle(mastery.unlockedLetters().filter(x=>!same(x,t))).slice(0,2);
  const listen=()=>model.append(button('Listen',()=>replay(true),'lit-listen',icon('replay')));
  if(mode==='match'){
   const t=story?gs[0]:visualTarget();lastLetter=t;
   const lower=step%2===0,showCase=lower?t.toUpperCase():t,answer=lower?t:t.toUpperCase();
   prompt.textContent=lower?'Find the little letter.':'Find the big letter.';model.textContent=showCase;
   const ds=shuffle(alphabet.slice(0,Math.max(6,alphabet.indexOf(t)+1)).filter(x=>x!==t)).slice(0,2);
   const pair=()=>{model.textContent=t.toUpperCase()+' '+t};
   const voice=LETTER_SOUND[t]?[clip.phoneme(t)]:[];
   ask([], [cue('match'),...voice],pair);
   choose(ds.map(x=>lower?x:x.toUpperCase()),answer,()=>{
    pair();success(showCase+' matches '+answer,voice,()=>{
     if(!helped&&!missed){visual[t]=Math.min(3,(visual[t]||0)+1);write('literacy.visual',visual)}
     observe('caseMatch',t,!missed,helped,lower?'upper-to-lower':'lower-to-upper');
    });
   });return;
  }
  if(mode==='sound'){
   const t=story?gs.find(g=>mastery.unlockedLetterSet().has(g))||gs[0]:mastery.pickLetterTarget(lastLetter);lastLetter=t;
   prompt.textContent='Which letter makes this sound?';listen();
   const display=()=>{model.textContent=t};
   ask([clip.whichSays()],[clip.phoneme(t)],display,!mastery.unlockedLetterSet().has(t));
   choose(foils(t),t,()=>{display();success('You found '+t+'!',[clip.phoneme(t)],()=>{
    if(!helped)mastery.recordLetter(t,!missed);else observe('letter',t,!missed,true,'sound-help');
   })});return;
  }
  if(mode==='first'||mode==='last'){
   const at=mode==='first'?0:gs.length-1,t=gs[at];
   prompt.textContent='Listen for the '+mode+' sound.';
   const slots=gs.map((g,i)=>el('span',{class:'lit-slot'+(g.length>1?' is-digraph':'')+(i===at?' focus':'')},i===at?'?':'·'));
   model.append(...slots);
   const display=()=>slots.forEach((s,i)=>s.textContent=gs[i]);
   ask([cue(mode)],[clip.word(word)],display,!mastery.unlockedLetterSet().has(t));
   choose(foils(t),t,()=>{
    display();slots[at].classList.add('filled');
    success(word+'  •  '+t,[sound(word,t),clip.word(word)],()=>observe(mode,t,!missed,helped,word));
   });return;
  }
  if(mode==='build'){
   prompt.textContent='Build the word, one sound at a time.';
   const slots=gs.map(g=>el('span',{class:'lit-slot'+(g.length>1?' is-digraph':'')},'·'));model.append(...slots);
   let pos=0;
   const extra=pick(mastery.unlockedLetters().filter(x=>!gs.some(g=>same(x,g))));
   const tiles=shuffle([...new Set([...gs,extra].filter(Boolean))]);
   const buttons=tiles.map(ch=>button(ch,()=>{
    const b=buttons[tiles.indexOf(ch)];
    if(!canPlay()||b.disabled)return;
    if(ch!==gs[pos]){miss(b);return}
    const slot=slots[pos];slot.textContent=ch;slot.classList.remove('focus');slot.classList.add('filled');pos++;
    if(pos<gs.length){audio.play(sfx.pop());point();return}
    success('You built '+word+'!',[...sequence(word).map(clip.phoneme),clip.word(word)],()=>{
      recordWord(word);observe('blend',word,!missed,true,'guided-build');
    });
   },'lit-choice'));
   options.append(...buttons);
   function point(){
    buttons.forEach((b,i)=>{
     const spent=gs.slice(0,pos).includes(tiles[i])&&!gs.slice(pos).includes(tiles[i]);
     b.disabled=spent;b.classList.remove('retry');b.classList.toggle('used',spent);
    });
    slots[pos].classList.add('focus');
    ask(pos?[]:[clip.letsBuild(),clip.word(word)],[sound(word,gs[pos])],()=>{slots[pos].textContent=gs[pos]},!mastery.unlockedLetterSet().has(gs[pos]));
   }
   point();return;
  }
  if(mode==='sentence'){
   const line=lines[step],parts=partsOf(line),at=parts[0]==='pat'||parts[0]==='dad'?parts.length-1:0;
   const t=parts[at],urls=parts.map(clip.word),phrase=el('div',{class:'lit-phrase'});
   prompt.textContent='Listen. Find the missing word.';
   const pieces=line.split(' ');
   const gap=el('span',{class:'lit-gap'},'•••');
   pieces.forEach((token,i)=>{
    if(i===at){phrase.append(gap);return}
    phrase.append(button('Hear '+parts[i],()=>{if(canPlay()){helped=true;play([urls[i]])}else if(live())audio.playExclusive(urls[i])},'lit-word',token));
   });
   model.append(phrase);
   const display=()=>{gap.textContent=pieces[at]};
   ask([cue('word')],[...urls,clip.word(t)],display);
   choose(wordFoils(t,parts),t,()=>{
    display();gap.classList.add('found');
    success(line,urls,()=>observe('sentencePractice',line,!missed,helped,'missing-word'));
   });return;
  }
  prompt.textContent='Which word did you hear?';listen();
  const display=()=>{model.textContent=word};
  ask([cue('word')],[clip.word(word)],display,!wordBuildable(word,mastery.unlockedLetterSet()));
  choose(wordFoils(word),word,()=>{
   display();success('You found '+word+'!',[...sequence(word).map(clip.phoneme),clip.word(word)],()=>observe('wordChoice',word,!missed,helped,'decoding-choice'));
  });
 }
 function finish(){
  if(ended||!ctx.alive())return;ended=true;active++;audio.clearVoice();
  if(!story){const n=read('literacy.sessions',0)+1;write('literacy.sessions',n);award('literacy-'+n)}
  let closed=false;
  function done(caught){
   if(!ctx.alive()||closed)return;closed=true;audio.clearVoice();
   if(caught)recordCatch(friend.id);
   if(story){earn(arc,zone);ctx.go('story',{arc,earned:zone,activityWord:params.word});return}
   panel.className='lit-panel completed';panel.replaceChildren(el('h2',{},caught?'You caught '+friend.name+'!':'Great reading!'),
    caught?spriteImg(friend):el('div',{class:'lit-medal'},'★'),el('p',{},'You earned a pack.'),
    button(hunt?'Another hunt':'Another lesson',()=>ctx.go('literacy',{mode:params.mode}),'lit-action gold-go'),
    button('My packs',()=>ctx.go('friends',{from:'games'}),'lit-action'));
   buddy.replaceChildren();audio.speak(clip.praise(1));
  }
  if(friend)throwGame(root,ctx,friend,'assets/backgrounds/bg-'+place+'.png',()=>done(true),()=>done(false));
  else done(false);
 }
 round();return root;
}
