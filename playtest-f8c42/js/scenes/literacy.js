import {el,icon,spriteImg} from '../ui.js';
import {clip} from '../voices.js';
import * as audio from '../audio.js';
import * as music from '../music.js';
import * as mastery from '../mastery.js';
import {CVC_WORDS,wordBuildable,graphemes,soundKey,sequence,LETTER_SOUND,LETTERS,pokemonById} from '../data.js';
import {getStarterId,recordWord} from '../game.js';
import {read,write} from '../storage.js';
import {observe} from '../learning.js';
import {earn} from '../story.js';
import {award} from '../rewards.js';
import {sfx} from '../sfx.js';

const abc='satipnckeh rmdgoulfbjqvwxyz'.replaceAll(' ','').split('');
const alphabet=[...new Set([...abc,...'abcdefghijklmnopqrstuvwxyz'])];
const early=['sat','tap','pin','nap','pat','tip','sit','tin','pit','pan','tan','sap'];
const models=['dad sat','pat can tap','dad can run','pat can sit','dad can hop','dad had fun','pat sat'];
const cues={match:'match',first:'first',last:'last',read:'word',sentence:'sentence'};
const lessonAudio=k=>'playtest-f8c42/audio/'+k+'.mp3';
const labels={match:'Match the letters',sound:'Find the sound',first:'First sound',last:'Last sound',build:'Build the word',read:'Find the word',sentence:'Read together'};
const shuffle=a=>a.map(v=>[Math.random(),v]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
const pick=a=>a[Math.floor(Math.random()*a.length)];
export const literacyPlan={
 savedada:{meadow:['match','match','sound'],forest:['sound','first','build'],beach:['match','last','read'],mountain:['match','sound','build'],desert:['first','last','build'],grove:['sound','read','read'],cave:['build','read','sentence'],snowfield:['last','read','sentence']},
 savemama:{meadow:['match','match','sound'],forest:['sound','first','match'],beach:['first','build','read'],fork:['match','last','build'],desert:['sound','first','read'],snowfield:['last','build','read'],grove:['read','read','sentence'],reunion:['build','read','sentence']}
};
function words(){const pool=CVC_WORDS.filter(w=>!['this','then'].includes(w)&&wordBuildable(w,mastery.unlockedLetterSet()));return pool.length?pool:early}
function chooseWord(preferred,last){let p=words();return preferred&&p.includes(preferred)&&preferred!==last?preferred:pick(p.filter(w=>w!==last).length?p.filter(w=>w!==last):p)}
function sameSound(a,b){return LETTER_SOUND[a]&&LETTER_SOUND[a]===LETTER_SOUND[b]}
const sayWord=w=>clip.word(w);
const saySound=(w,g)=>clip.phoneme(soundKey(w,g));
export function renderLiteracy(params={},ctx){
 const story=!!params.story,arc=params.arc,zone=params.zone;
 const plan=story?(literacyPlan[arc]?.[zone]||['match','sound','read']):Array(6).fill(params.mode||'match');
 const root=el('div',{class:'scene literacy'});
 music.play('home');
 const button=(label,fn,cl='lit-action',body=label)=>el('button',{class:cl,type:'button','aria-label':label,onClick:fn},body);
 const freeGroup=({match:'letters',sound:'letters',first:'phonics',last:'phonics',build:'phonics',read:'words',sentence:'words'})[params.mode]||'reading';
 const back=()=>ctx.go(story?'story':'games',story?{arc}:{group:freeGroup});
 const heard=button('Hear again',()=>replay(true),'round-key',icon('replay'));
 const header=el('header',{class:'lit-header'},button('Back',back,'round-key',icon('back')),el('h1',{},story?'Letter quest':'Reading school'),heard);
 const companion=spriteImg(pokemonById(read('companion',getStarterId())||25));
 const stars=el('div',{class:'lit-stars','aria-label':'Lesson progress'},...plan.map(()=>el('span',{},'★')));
 const panel=el('main',{class:'lit-panel'}),buddy=el('div',{class:'lit-buddy'},companion);
 root.append(header,stars,panel,buddy);
 let step=0,last='',lastLetter='',active=0,solved=false,replay=()=>{},helped=false,missed=false,actualWord=null;
 const speak=urls=>{audio.clearVoice();return audio.speakSequence(urls.filter(Boolean));};
 const visual=read('literacy.visual',{}),count=()=>Object.values(visual).filter(x=>x>=2).length;
 function visualTarget(){
  const limit=Math.min(26,6+Math.floor(count()/3)*4);
  const pool=alphabet.slice(0,limit).filter(x=>x!==lastLetter);
  const weighted=pool.flatMap(x=>Array(visual[x]>=2?1:4).fill(x));
  return pick(weighted.length?weighted:alphabet.slice(0,6));
 }
 function round(){
  const my=++active;helped=false;missed=false;solved=false;heard.disabled=false;
  const mode=plan[step];panel.replaceChildren();panel.className='lit-panel mode-'+mode;
  const title=el('h2',{},labels[mode]);const prompt=el('p',{class:'lit-prompt','aria-live':'polite'});
  const model=el('div',{class:'lit-model'}),options=el('div',{class:'lit-options'}),msg=el('p',{class:'lit-feedback','aria-live':'polite'}),actions=el('div',{class:'lit-actions'});
  panel.append(title,prompt,model,options,msg,actions);
  const live=()=>ctx.alive()&&my===active;
  const feedback=txt=>{msg.textContent=txt};
  const replayAudio=(urls)=>{replay=(hint)=>{if(!live()||solved)return;if(hint)helped=true;speak(urls)};ctx.after(150,()=>replay(false))};
  const next=()=>{if(!live()||!solved)return;step++;if(step<plan.length)round();else finish()};
  function success(text,urls=[],record=()=>{}){
   if(solved||!live())return;solved=true;heard.disabled=true;record();
   options.querySelectorAll('button').forEach(b=>b.disabled=true);
   feedback(text);stars.children[step].classList.add('earned');buddy.classList.remove('lit-cheer');void buddy.offsetWidth;buddy.classList.add('lit-cheer');
   audio.clearVoice();audio.play(sfx.sparkle());audio.speakSequence(urls);
   actions.replaceChildren(button(step===plan.length-1?'Finish':'Next',next,'lit-action gold-go'));
  }
  function optionsFor(items,correct,onCorrect){
   shuffle([...new Set(items)]).forEach(item=>{
    const b=button(item,()=>{
     if(solved||b.disabled)return;
     if(item===correct){b.classList.add('correct');onCorrect()}
     else{missed=true;b.disabled=true;b.classList.add('retry');feedback('Try again');audio.play(sfx.soft());replay(false)}
    },'lit-choice',item);
    options.append(b);
   });
  }
  if(mode==='match'){
   const target=visualTarget();lastLetter=target;
   const lower=step%2===0,show=lower?target.toUpperCase():target,answer=lower?target:target.toUpperCase();
   prompt.textContent=lower?'Find the little letter.':'Find the big letter.';
   model.textContent=show;
   const distract=shuffle(alphabet.filter(x=>x!==target&&alphabet.indexOf(x)<Math.max(6,alphabet.indexOf(target)+1))).slice(0,2);
   replayAudio([lessonAudio('match'),...(LETTER_SOUND[target]?[clip.phoneme(target)]:[])]);
   optionsFor([answer,...distract.map(x=>lower?x:x.toUpperCase())],answer,()=>{
    success(show+' matches '+answer,LETTER_SOUND[target]?[clip.phoneme(target)]:[],()=>{
     visual[target]=missed?0:Math.min(3,(visual[target]||0)+1);write('literacy.visual',visual);
     observe('caseMatch',target,!missed,helped,lower?'upper-to-lower':'lower-to-upper');
    })
   });return;
  }
  if(mode==='sound'){
   const target=mastery.pickLetterTarget(lastLetter);lastLetter=target;
   prompt.textContent='Listen. Tap the letter that makes that sound.';
   model.append(button('Listen to the sound',()=>replay(true),'lit-listen',icon('replay')));
   replayAudio([clip.whichSays(),clip.phoneme(target)]);
   const ds=shuffle(mastery.unlockedLetters().filter(x=>x!==target&&!sameSound(x,target))).slice(0,2);
   optionsFor([target,...ds],target,()=>success('You found '+target+'!',[clip.phoneme(target)],()=>{
    if(!helped)mastery.recordLetter(target,!missed);else observe('letter',target,!missed,true,'sound-help');
   }));return;
  }
  const word=chooseWord(params.word,last);last=word;actualWord=word;const gs=graphemes(word);
  if(mode==='first'||mode==='last'){
   const target=mode==='first'?gs[0]:gs.at(-1);
   prompt.textContent=mode==='first'?'Which letter makes the first sound?':'Which letter makes the last sound?';
   model.append(button('Hear the word',()=>replay(true),'lit-listen',icon('replay')));
   replayAudio([lessonAudio(cues[mode]),sayWord(word)]);
   const ds=shuffle(mastery.unlockedLetters().filter(x=>x!==target&&!sameSound(x,target))).slice(0,2);
   optionsFor([target,...ds],target,()=>{
    model.textContent=word;success('The '+(mode==='first'?'first':'last')+' sound is '+target+'.',[saySound(word,target),sayWord(word)],()=>observe(mode,target,!missed,helped,word))
   });return;
  }
  if(mode==='build'){
   prompt.textContent='Listen to each sound. Build the word.';
   const slots=gs.map(()=>el('span',{class:'lit-slot'},'·'));model.append(...slots);
   let pos=0; const tiles=shuffle([...new Set([...gs,...shuffle(mastery.unlockedLetters().filter(x=>!gs.includes(x)&&!gs.some(g=>sameSound(x,g)))).slice(0,2)])]);
   replay=(hint)=>{if(!solved&&live()){if(hint)helped=true;speak([saySound(word,gs[pos])])}};
   ctx.after(150,()=>speak([clip.letsBuild(),saySound(word,gs[0])]));
   tiles.forEach(ch=>{const b=button(ch,()=>{
    if(solved||!live())return;const want=gs[pos];if(ch!==want){missed=true;feedback('Try again');replay(false);return}
    slots[pos].textContent=ch;slots[pos].classList.add('filled');pos++;
    if(pos===gs.length)success('You built '+word+'!',[...sequence(word).map(clip.phoneme),sayWord(word)],()=>{recordWord(word);observe('blend',word,!missed,true,'guided-build')});
    else{feedback('');replay(false)}
   },'lit-choice',ch);options.append(b)});return;
  }
  if(mode==='sentence'){
   const allowed=mastery.unlockedLetterSet();const possible=models.filter(s=>s.split(' ').every(w=>w==='a'||wordBuildable(w,allowed)));
   if(!possible.length){
    // Early readers get a decodable two-word phrase rather than an inaccessible sentence.
    const short=words().filter(w=>['sit','tap','nap','pat','sat'].includes(w));
    actualWord=pick(short.length?short:words());
   }
   const phrase=possible.length?pick(possible):'pat sat';
   const parts=phrase.split(' ');actualWord=null;
   // 'a' has no standalone recording; avoid it until a dedicated sentence recording is available.
   const safe=parts.includes('a')?['pat','sat']:parts;
   prompt.textContent='Read aloud, then hear the words together.';
   const letters=el('div',{class:'lit-phrase'}); safe.forEach((w,i)=>letters.append(button('Hear '+w,()=>{helped=true;speak([sayWord(w)])},'lit-word',i===0?w[0].toUpperCase()+w.slice(1):w)));
   letters.append(el('span',{},'.'));model.append(letters);replayAudio([lessonAudio('sentence')]);
   options.append(button('Hear together',()=>success('We read together!',safe.map(sayWord),()=>observe('sentencePractice',safe.join(' '),true,true,'modelled')),'lit-action gold-go'));
   return;
  }
  prompt.textContent='Listen to the word. Read the choices and find it.';
  model.append(button('Hear the word',()=>replay(true),'lit-listen',icon('replay')));
  replayAudio([lessonAudio('word'),sayWord(word)]);
  const ds=shuffle(words().filter(w=>w!==word&&w.length===word.length)).slice(0,2);
  optionsFor([word,...ds],word,()=>{model.textContent=word;success('You found '+word+'!',[...sequence(word).map(clip.phoneme),sayWord(word)],()=>observe('wordChoice',word,!missed,helped,'decoding-choice'))});return;
 }
 function finish(){
  solved=true;audio.clearVoice();
  if(story){earn(arc,zone);ctx.go('story',{arc,earned:zone,activityWord:actualWord});return}
  const n=read('literacy.sessions',0)+1;write('literacy.sessions',n);award('literacy-'+n);
  panel.className='lit-panel completed';panel.replaceChildren(el('h2',{},'Great reading practice!'),el('div',{class:'lit-medal'},'★'),el('p',{},'You earned a pack.'),button('Another lesson',()=>ctx.go('literacy',{mode:params.mode}),'lit-action gold-go'),button('My packs',()=>ctx.go('friends',{from:'games'}),'lit-action'));
  replay=()=>audio.speak(clip.praise(1));audio.speak(clip.praise(1));
 }
 round();return root;
}
