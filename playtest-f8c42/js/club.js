// The same three visual cues throughout the game. Back is quiet, gold means
// move forward, and a circular arrow always repeats the current sound.
import {el, charImg, icon, spriteImg} from './ui.js';
import {pokemonById} from './data.js';
import {read,write,tripTrial} from './storage.js';
import {programs,posterFor,showFilm,hasFilm,showChapter,savedadaEndingPoster,hasAnimatedChapter,markCue} from './cinema.js';
import {adventures,journey,stages,unlocked} from './arithmetic.js';
import {earnedCount,totalChapters} from './story.js';
import {clip} from './voices.js';
import * as audio from './audio.js';
import * as music from './music.js';
import {sfx} from './sfx.js';
import {listen} from './attention.js';
import {packs} from './rewards.js';
import {readyToRead} from './scenes/games/readit.js';

const span=(cl,...children)=>el('span',{class:cl},...children);
const path={
  next:'M10 6l12 10-12 10',prev:'M21 6L9 16l12 10',
  home:'M3 15L16 4l13 11M7 13v15h6v-8h6v8h6V13',
  map:'M3 7l9-3 9 4 8-3v20l-8 3-9-4-9 3zM12 5v18M21 9v18',
  sound:'M4 13h5l7-7v20l-7-7H4zM21 11q5 5 0 10M25 7q9 9 0 18',
  check:'M5 17l7 7L27 8'
};
export const mark=k=>el('span',{class:'club-mark','aria-hidden':'true',html:'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+path[k]+'"/></svg>'});
export const key=(name,fn,cl,...children)=>el('button',{class:'club-key '+cl,type:'button','aria-label':name,onClick:()=>{audio.play(sfx.pop());fn()}},...children);
export const forward=(name,fn)=>key(name,fn,'gold-go',name,mark('next'));
const round=(name,fn,k)=>key(name,fn,'round-key',mark(k));
function lights(root){
 const dust=span('motes');
 for(const [x,y] of [[4,65],[9,27],[41,19],[38,72],[26,87],[50,44],[88,14],[91,82],[73,89],[17,11]]){
   dust.append(el('i',{style:{left:x+'%',top:y+'%',animationDelay:-x/15+'s'}}));
 }
 root.append(dust);
}
export function baseCamp(root,ctx){
 music.play('home');lights(root);
 const id=read('companion')||read('starter')||25;
 const pal=pokemonById(id)||pokemonById(25);
 const hero=el('div',{class:'camp-cast'},charImg('assets/characters/alex/alex-ready.png','camp-alex','Alex'));
 const pet=key(pal.name,()=>{audio.playExclusive(clip.name(pal.id));pet.classList.remove('hop');void pet.offsetWidth;pet.classList.add('hop')},'camp-buddy',spriteImg(pal));
 hero.append(pet);
 const title=el('h1',{class:'club-logo','aria-label':'Alex’s Academy'},span('club-ribbon','Alex’s'),span('club-title','Academy'));
 const count=packs().waiting+Number(!!packs().hand.length);
 const entry=(name,to,params,img,cue,slot)=> {
    const b=key(name,()=>ctx.go(to,params),'door '+slot,span('door-art',icon(img)),span('door-text',name),mark('next'));
    if(cue)listen(b,cue);
    return b;
 };
 const album=entry('My Pokémon','friends',{from:'home',album:true},'pokedex',()=>clip.name(pal.id),'pet-door');
 if(count)album.append(span('waiting',charImg('assets/ui/pack.png','mini-pack'),String(count)));
 root.append(hero,el('div',{class:'camp-dock'},title,
   entry('Adventures','story',{},'quest',clip.chooseAdventure,'story-door'),
   entry('Training','games',{group:'root'},'games',clip.playLearnIntro,'play-door'),album));
 if(tripTrial)root.append(key('Practice tools',()=>ctx.go('games',{group:'parents'}),'parent-door','Practice'));
}
function heading(name,back,replay,home=false){
 return el('header',{class:'club-head'},round(home?'Home':'Back',back,home?'home':'prev'),el('h1',{},name),round('Hear again',replay,'sound'));
}
const books=['snow','car','sea','savedada','savemama','rainbow','wishstar'];
const pilotScenes={
 savedada:{key:'savedada-13',poster:savedadaEndingPoster,title:'Home together',label:'Watch ending',lines:()=>[clip.dadaEnding()]},
 savemama:{key:'savemama-14',poster:'assets/screens/scene-saving-mama-ending.webp',title:'Home together',label:'Watch ending',lines:()=>[clip.mamaEnding()]},
 snow:{key:'snow-01',index:0,poster:'assets/screens/trip-snow1.webp',title:'The lost bell',label:'Watch opening',lines:()=>[clip.line('trip-snow1')]},
 rainbow:{key:'rainbow-01',index:0,poster:'playtest-f8c42/video/rainbow-01.webp',title:'The rainbow feather',label:'Watch opening',lines:()=>[clip.storyIntro()],cue:()=>({at:8.2,url:clip.featherFound()})},
 wishstar:{key:'wishstar-01',index:0,poster:'playtest-f8c42/video/wishstar-01.webp',title:'Make a wish',label:'Watch opening',lines:()=>[clip.wishIntro()],cue:()=>({at:4.4,url:clip.makeAWish()})},
 sea:{key:'sea-01',index:0,poster:'assets/screens/trip-sea1.webp',title:'The singing shell',label:'Watch scene',lines:()=>[clip.line('trip-sea1')]}
};
// The book shelf and the first visit to the map share the same film and recording.
export function watchScene(root,ctx,id,finish){
 const scene=pilotScenes[id];
 showChapter(root,ctx,{id,index:scene.index,poster:scene.poster,title:scene.title,lines:scene.lines(),cue:scene.cue?.(),finish});
}
let browsing;
export function library(ctx){
 music.play('home');
 const root=el('div',{class:'scene clubhouse bookshelf'});
 let i=Math.max(0,books.indexOf(browsing||read('lastJourney',read('lastArc','snow'))));
 const page=el('section',{class:'story-window','aria-live':'polite'});
 const choose=()=>audio.playExclusive(clip.chooseAdventure());
 const turn=by=>{i=(i+by+books.length)%books.length;paint()};
 const rail=el('nav',{class:'book-rail'},round('Previous adventure',()=>turn(-1),'prev'),page,round('Next adventure',()=>turn(1),'next'));
 const tabs=el('div',{class:'book-tabs'});
 const pages=books.map((id,n)=>key(programs[id][0],()=>{i=n;paint()},'bookmark',charImg(posterFor(id),'book-thumb')));
 tabs.append(...pages);
 function paint(){
    const id=books[i],trip=adventures[id],title=programs[id][0];
    browsing=id;
    const state=trip?journey(id):null;
    const n=trip?Math.floor(state.step/3):earnedCount(id),max=trip?10:totalChapters(id);
    const start=()=>{
      write('lastJourney',id);
      if(trip)ctx.go('trips',{id,view:'play'});
      else ctx.go('story',{arc:id});
    };
    const progress=span('story-progress',icon('star'),String(n)+' / '+max);
    const label=n===max?'Ending':(state?.step||n)?'Continue':'Play';
    const go=forward(label,start);
    page.replaceChildren(charImg(posterFor(id),'book-cover',title),progress,
       el('div',{class:'book-copy'},el('h2',{},title),go));
    const pilot=pilotScenes[id];
    if(pilot&&tripTrial&&hasAnimatedChapter(pilot.key))page.append(key(pilot.label,()=>watchScene(root,ctx,id),'book-film'+(hasFilm(id)?' book-film-secondary':''),span('film-play','▶'),pilot.label));
    if(id==='car'){
      const startGame=()=>{markCue(id,n,state.lap);start()};
      const watch=short=>showFilm(root,ctx,{id,short,startGame});
      page.append(key('Watch movie',()=>watch(false),'book-film car-feature',span('film-play','▶'),'Movie · 3:00'),
        key('Watch short movie',()=>watch(true),'book-film book-film-secondary car-short',span('film-play','▶'),'Short · 0:45'));
    }else if(hasFilm(id))page.append(key('Watch movie',()=>showFilm(root,ctx,{id,startGame:start}),'book-film',span('film-play','▶'),'Watch movie'));
    if(trip&&read('guest.'+id))page.append(key('See route',()=>ctx.go('trips',{id,view:'map'}),'book-map round-key',mark('map')));
    pages.forEach((b,j)=>b.setAttribute('aria-current',String(i===j)));
    // A painting is also a play target, with no second confirmation screen.
    page.firstChild.onclick=start;
 }
 let swipe;
 page.addEventListener('pointerdown',e=>{swipe=e.clientX});
 page.addEventListener('pointercancel',()=>{swipe=null});
 page.addEventListener('pointerup',e=>{if(swipe!=null&&Math.abs(e.clientX-swipe)>60){
   const swallow=e=>{e.preventDefault();e.stopImmediatePropagation()};
   page.addEventListener('click',swallow,{capture:true,once:true});
   ctx.after(220,()=>page.removeEventListener('click',swallow,true));
   const by=e.clientX>swipe?-1:1;turn(by)
 }swipe=null});
 root.append(heading('Adventures',()=>ctx.go('home'),choose,true),rail,tabs);
 paint();choose();return root;
}
const groups={
 root:['Training',['reading','Reading','Aa'],['numbers','Numbers','123'],['games','Play','battle']],
 numbers:['Numbers',['math','Plus & minus','+ −'],['count','Counting','game-subitize'],['game-whatnext','What’s next?','game-whatnext']],
 count:['Counting',['game-subitize','Quick count','game-subitize'],['game-tenmore','Ten & more','train'],['bridge','Lantern Bridge','star']],
 reading:['Reading',['lit-hunt','Word hunt','catch'],['letters','Letters','Aa'],['phonics','Sounds','sound'],['words','Words','build-word']],
 letters:['Letters',['lit-match','Big & little','Aa'],['lit-sound','Find the sound','sound'],['game-soundmatch','Sound match','game-soundmatch']],
 phonics:['Sounds',['lit-first','First sound','start'],['lit-last','Last sound','end'],['lit-build','Build a word','build-word']],
 words:['Words',['lit-read','Find the word','Aa'],['lit-sentence','Read together','build-word'],['game-mywords','My words','train']],
 games:['Play',['worldmap','Catch','catch'],['battle','Battle','battle'],['creative','Create','stickers']],
 creative:['Create',['room','Decorate','pokedex'],['game-stickers','Stickers','stickers'],['game-pattern','Patterns','games']],
 math:['Number play',['plus','Plus','+'],['minus','Minus','−']]
};
const parents={numbers:'root',count:'numbers',math:'numbers',reading:'root',letters:'reading',phonics:'reading',words:'reading',games:'root',creative:'games'};
let lastGroup='root',limit=10;
export function training(params,ctx){
 music.play('home');
 const root=el('div',{class:'scene clubhouse training-hall'});
 const group=params.group||lastGroup;
 const speak=()=>audio.playExclusive(group==='math'?clip.line('trip-practice'):clip.playLearnIntro());
 if(group==='parents'&&tripTrial){
   const test=key('Test sound',async()=>{
     test.disabled=true;test.textContent='Playing…';
     const ok=await audio.tryDirectVoice(clip.line('trip-map'));
     if(!ctx.alive())return;
     test.disabled=false;test.textContent=ok?'Replay voice':'Retry sound';
     if(!ok&&!panel.querySelector('a'))panel.append(el('a',{href:clip.line('trip-map'),target:'_blank',rel:'noopener'},'Play recording'));
   },'gold-go','Test sound');
   const option=(name,fn)=>key(name,fn,'option',name);
   const panel=el('div',{class:'practice-panel'},el('p',{},'Practice only. Reload to start fresh.'),test,
     option('Family voices',()=>ctx.go('trips',{view:'family'})),
     option('Caracas movie',()=>showFilm(root,ctx,{id:'car',startGame:()=>{
       const s=journey('car');markCue('car',Math.floor(s.step/3),s.lap);
       write('lastJourney','car');ctx.go('trips',{id:'car',view:'play'});
     }})),
     option('Choose a starter',()=>ctx.go('starter')),
     option('Restart practice',()=>location.reload()));
   root.append(heading('Practice',()=>ctx.go('home'),speak,true),panel);return root;
 }
 lastGroup=group;
 const [name,...items]=groups[group];
 if(group==='words'&&readyToRead())items.push(['game-readit','Read it yourself','build-word']);
 const back=()=>parents[group]?ctx.go('games',{group:parents[group]}):ctx.go('home');
 const list=el('div',{class:'activity-row'});
 items.forEach(([id,label,img],i)=>{
    function start(){
      if(groups[id])ctx.go('games',{group:id});
      else if(id.startsWith('lit-'))ctx.go('literacy',{mode:id.slice(4)});
      else if(group==='math')ctx.go('trips',{mode:'practice',op:id,range:limit});
      else ctx.go(id,{from:'games'});
    }
    const symbol=img==='start'||img==='end'
      ? span('big-type ends',...[...'sat'].map((ch,j)=>span(j===(img==='start'?0:2)?'accent':'',ch)))
      : ['123','Aa','+','−','+ −','sound'].includes(img)?span('big-type',img==='sound'?'♪':img):icon(img);
    const button=key(label,start,'activity paint-'+i,span('activity-img',symbol),span('activity-label',label));
    const cues={plus:()=>clip.line('trip-plus'),minus:()=>clip.line('trip-minus'),
      'game-subitize':clip.gQuickCount,'game-soundmatch':clip.gSoundMatch,'game-whatnext':clip.gWhatNext,
      train:clip.letsBuild,words:clip.letsBuild,numbers:()=>clip.line('trip-practice'),
      math:()=>clip.line('trip-practice'),reading:clip.playLearnIntro,letters:clip.whichSays,phonics:clip.gSoundMatch,battle:clip.battleStart,games:clip.playLearnIntro,
      count:clip.gQuickCount,sand:()=>clip.line('sand-invite')};
    const prompt={'lit-first':'first','lit-last':'last','lit-match':'match','lit-read':'word','lit-sentence':'word'}[id];
    const cue=prompt?()=>'playtest-f8c42/audio/'+prompt+'.mp3':({'lit-build':clip.letsBuild,'lit-hunt':clip.letsBuild,'lit-sound':clip.whichSays,'game-mywords':clip.myWords}[id]||cues[id]);
    if(cue)listen(button,cue);
    list.append(button);
 });
 root.append(heading(name,back,speak,group==='root'),list);
 if(group==='math'){
    const levels=stages.filter(v=>v<=unlocked());
    if(!levels.includes(limit))limit=10;
    const range=el('div',{class:'level-row','aria-label':'Choose the largest number'});
    function select(){[...range.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(levels[i]===limit)))}
    levels.forEach(n=>range.append(key('Numbers up to '+n,()=>{limit=n;select()},'level','0 – '+n)));
    select();root.append(range);
 }
 speak();return root;
}

