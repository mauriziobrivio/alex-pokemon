import {el,icon,spriteImg} from '../ui.js';
import {getStarterId,recordWord} from '../game.js';
import {read} from '../storage.js';
import {pokemonById,graphemes,soundKey} from '../data.js';
import {clip} from '../voices.js';
import * as audio from '../audio.js';
import {observe} from '../learning.js';
import {award,packs} from '../rewards.js';
import {replayButton} from '../attention.js';
export function renderSand({index=0},ctx){
 const root=el('div',{class:'scene sand'});
 const words=['sit','sat','tap','nap','pin','tip'];
 const w=words[index%words.length],letters=graphemes(w);
 const friend=spriteImg(pokemonById(read('companion',getStarterId())));friend.classList.add('beach-friend');
 const row=el('div',{class:'sand-row'}),status=el('h1',{},'A word in the sand');
 let turn=0,done=false;
 const blend=el('button',{class:'sunbtn',onClick:async()=>{
  if(done){ctx.go('sand',{index:index+1});return}
  const my=++turn;audio.clearVoice();blend.disabled=true;
  for(const [i,l] of letters.entries()){
    if(!ctx.alive()||my!==turn)return;
    row.children[i].classList.add('read-sound');
    await audio.speak(clip.phoneme(soundKey(w,l)),.055);
    if(audio.isMuted())await new Promise(r=>setTimeout(r,370));
  }
  if(!ctx.alive()||my!==turn)return;
  await audio.speak(clip.word(w));if(!ctx.alive()||my!==turn)return;
  observe('blend',w,true,true,'sand');recordWord(w);award('sand-'+w);
  friend.classList.add('happy');root.classList.add('washed');status.textContent=w+'!';
  blend.textContent='Another word';done=true;blend.disabled=false;
  root.querySelector('.buddyfoot').append(el('button',{class:'sunbtn',onClick:()=>ctx.go('friends',{from:'games'})},packs().waiting||packs().hand.length?'My pack':'My friends'));
 }},'Read together');
 for(const l of letters)row.append(el('button',{class:'sand-letter',onClick:e=>{
   if(blend.disabled)return;
   audio.playExclusive(clip.phoneme(soundKey(w,l)));e.currentTarget.classList.add('read-sound');
 }},l));
 const prompt=()=>{if(!blend.disabled&&!done)audio.playExclusive(clip.line('sand-invite'))};
 root.append(el('button',{class:'btn btn--back','aria-label':'Back',onClick:()=>ctx.go('games')},icon('back')),status,friend,
   el('div',{class:'tide'}),row,el('div',{class:'buddyfoot'},blend),replayButton(prompt));
 prompt();return root;
}
