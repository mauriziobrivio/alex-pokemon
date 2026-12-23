import {throwGame} from '../throw.js';
import {forward,key} from '../club.js';
import {arrowButton,cue65} from '../trail.js';
import {showFilm,showChapter,programs,hasFilm,milestone,rewardPart,markCue} from '../cinema.js';
import {attack,trainer,mapWalk,landmark} from '../action.js';
import {deck as deckFor,spots,discover,grantStop,reconcile} from '../discoveries.js';
import {reactPose,atmosphere} from '../partners.js';
import {sparkleBurst,centerOf,confetti} from '../fx.js';
import {getPokedex,recordCatch} from '../game.js';
import { el, icon, charImg, spriteImg, prefersReducedMotion } from '../ui.js';
import { read,write,tripTrial } from '../storage.js';
import { clip } from '../voices.js';
import { pokemonById } from '../data.js';
import { award,packs } from '../rewards.js';
import * as audio from '../audio.js';
import * as music from '../music.js';
import { sfx } from '../sfx.js';
import { adventures, artPath, helper, helperOptions, journey, nextPractice, progressKey, problems, choices, example, recordAttempt, unlocked, promote, stages } from '../arithmetic.js';

const speakKey=k=>clip.line('trip-'+k);
const sceneLines=key=>{
 const part=({car9:'lelo-lookout',car10:'lela-ride',car11:'lelo-basket',car3:'lela-arepas',car4:'lela-hug',sea2:'mama-pool',sea4:'mama-song'})[key];
 return [speakKey(key),...(part?[speakKey(part)]:[])];
};
const landscapePath=(id,index)=>{
 const place=id==='car'?([2,3,4,6,7].includes(index)?'mountain':'forest'):id==='sea'?'beach':'snowfield';
 return 'assets/backgrounds/bg-'+place+'.png';
};
const number=n=>n===0?speakKey('zero'):clip.number(n);
const btn=(cls,title,fn,...nodes)=>el('button',{class:'sunbtn '+cls,type:'button','aria-label':title,onClick:fn},...nodes);
const guest=id=>spriteImg(pokemonById(id));
const motion=()=>!prefersReducedMotion();
// Route saves point to the next unanswered question, or to a waiting encounter.
// A replay gets a fresh deck. Each first-time milestone uses a stable reward id.
export function renderTrips(params={},ctx){
 const root=el('div',{class:'scene expeditions'});
 music.play('home');
 const go=p=>ctx.go('trips',p);
 const id=Object.prototype.hasOwnProperty.call(adventures,params.id)?params.id:null;
 const a=adventures[id],practice=!a&&params.mode==='practice';
 const state=id?journey(id):null;
 if(a)reconcile(id,state);
 const earnedStars=s=>s.step+Number(!!s.catching);
 const view=params.view||'play';
 const route=()=>go({id,view:'map'});
 const shelf=()=>ctx.go('story');
 const back=()=>view==='family'?ctx.go('games',{group:'parents'}):practice?ctx.go('games',{group:'math'}):view==='memory'||(params.pick&&helper(id))?route():shelf();
 const top=el('div',{class:'trip-nav'},btn('quiet','Back',back,icon('back')),el('h1',{},a?a.place:practice?'Number play':'Where to, Alex?'));
 let replay=()=>audio.speak(speakKey('map'));
 const again=btn('quiet','Hear again',()=>{audio.clearVoice();replay()},icon('replay'));
 top.append(again);root.append(top);
 const main=el('div',{class:'trip-main'});root.append(main);
 function narrate(...urls){
   replay=()=>audio.speakSequence(urls);
   audio.clearVoice();return replay();
 }
 const playMovie=(key,branch)=>showFilm(root,ctx,{id:key,branch,
   startGame:!id?()=>adventures[key]?go({id:key}):ctx.go('story',{arc:key}):null
 });
 const movieButton=()=>btn('movie-door',programs[id][0]+' movie',()=>playMovie(id),id==='car'?'▶  Movie · 3:00':'▶  Movie');
 const shortButton=()=>btn('movie-door short-door','Watch short movie',()=>showFilm(root,ctx,{id,short:true}),'▶  0:45');
 const onMount=fn=>ctx.onMount?ctx.onMount(fn):fn();
 function replayCaracas(n,finish){
   // A memory can also be the newest stop if Alex left via a friend or a map.
   // Claim just the scene attached to this stop, including manual-only mode.
   markCue('car',n,state.lap);
   showFilm(root,ctx,{id:'car',part:rewardPart('car',n),finish});
 }
 function shortFilm(index,finish){
   const chapter=()=>showChapter(root,ctx,{id,index,poster:artPath(id,index),title:a.pages[index][1],lines:sceneLines(id+a.pages[index][0]),finish});
   // The newly earned movie is the first thing after Continue, even when
   // Continue came from seeing a friend. Only play once per stop per lap.
   const start=()=>{
     const after=()=>index===10?finish(true):chapter();
     if(!milestone(root,ctx,id,index,after,state.lap))chapter();
   };
   onMount(start);
 }
 const packButton=()=>btn('earned-pack','Open pack',()=>ctx.go('friends',{from:'trips',returnTrip:id,drill:practice?{mode:'practice',op:params.op,range:params.range}:null}),icon('star'),packs().hand.length?'Finish pack':'Open pack · '+packs().waiting);
 const smallStars=(n,total=3)=>el('span',{class:'trail-stars','aria-label':n+' of '+total},Array.from({length:total},(_,i)=>el('i',{class:i<n?'bright':''},'★')));
 function hop(who,dx=0){
   if(motion())who?.animate?.([{transform:'none'},{transform:'translate('+dx+'px,-18px) scale(1.09)'},{transform:'none'}],{duration:480,easing:'ease-out'});
 }
 function celebrate(node){
   if(!ctx.alive()||!motion())return;
   const c=centerOf(node,root);sparkleBurst(root,c.x,c.y,15);
 }
 function speakName(pid,node){
   reactPose(node,pid);
   audio.playExclusive(clip.name(pid));
 }
 // A parent can check every character on QR 4 without playing through
 // the rescues or changing Alex's saved position.
 if(tripTrial&&!id&&view==='family'){
   const scenes=[
     ['Aunt Kaitlin','kaitlin-trail','scene-saving-mama-opening'],
     ['Mama','mama-wave','scene-saving-mama-glimpse'],
     ['Mama','mama-hug','scene-saving-mama-reunion'],
     ['Lelo','lelo-lookout','trip-car9'],
     ['Lela','lela-ride','trip-car10'],
     ['Lelo','lelo-basket','trip-car11'],
     ['Lela','lela-arepas','trip-car3'],
     ['Lela','lela-hug','trip-car4'],
     ['Mama','mama-pool','trip-sea2'],
     ['Mama','mama-song','trip-sea4']
   ];
   const i=Number.isInteger(params.page)&&scenes[params.page]?params.page:0;
   const [person,line,image]=scenes[i];
   const move=page=>go({view:'family',page});
   const stage=el('div',{class:'meet-scene'},charImg('assets/screens/'+image+'.webp','meet-painting',person));
   const region=image.startsWith('trip-car')?'car':image.startsWith('trip-sea')?'sea':null;
   if(region)atmosphere(stage,region);
   main.append(el('div',{class:'catch-badge'},person+'   ·   '+(i+1)+' / '+scenes.length),stage,
       el('div',{class:'trip-buttons'},i?btn('quiet','Previous scene',()=>move(i-1),'←'):null,
         btn('quiet','Journeys',shelf,'Journeys'),
         i<scenes.length-1?btn('next-scene','Next scene',()=>move(i+1),'Next →'):btn('next-scene','Done',shelf,'Done')));
   narrate(speakKey(line));return root;
 }
 if(!id&&!practice){shelf();return root}
 if(practice&&!['plus','minus'].includes(params.op)){ctx.go('games',{group:'math'});return root}
 const stop=id?Math.floor(state.step/3):0;
 let buddy=a?helper(id):(read('companion')||read('starter')||25);
 if(a&&(!buddy||params.pick)){
   const page=Math.max(0,params.page||0),options=helperOptions(id);
   const team=el('div',{class:'trip-team'});
   for(const pid of options.slice(page*3,page*3+3)){
     const friend=pokemonById(pid);
     team.append(btn('guest',friend.name,()=>{write('guest.'+id,pid);go({id})},guest(pid),el('span',{class:'buddy-name'},friend.name)));
   }
   const shift=dir=>go({id,pick:true,page:page+dir});
   const nav=el('div',{class:'trip-buttons'},
     page?btn('quiet','Previous friends',()=>shift(-1),'←'):null,
     el('h2',{},'Who’s coming along?'),
     (page+1)*3<options.length?btn('quiet','More friends',()=>shift(1),'→'):null);
   main.append(charImg(artPath(id,0),'trip-chooser-art'),nav,team);
   narrate(cue65('buddy'));return root;
 }
 const play=()=>go({id,view:'play'});
 const changeBuddy=()=>go({id,pick:true});
 if(a&&view==='map'){
   const map=el('div',{class:'adventure-map area-'+id,style:{backgroundImage:'url("'+artPath(id,Math.min(stop,9))+'")'}});
   const stops=el('div',{class:'trail-stops'});
   const points=[[10,25],[30,25],[50,25],[70,25],[90,25],[90,75],[70,75],[50,75],[30,75],[10,75]];
   stops.append(el('div',{class:'trail-line',html:'<svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M10 25H85Q90 25 90 36V64Q90 75 85 75H10" stroke="#ffe385" stroke-width="2.1" stroke-dasharray="3 1" fill="none"/></svg>'}));
   const found=spots(id,state.lap);
   points.forEach(([x,y],i)=>{
     const [_,name,,pid]=a.pages[i],isNext=i===stop;
     const b=btn('path-stop '+(isNext?'current':i<stop?'past':'locked'),(i+1)+' · '+name,()=>{
       if(isNext)play();
       else if(i<stop)go({id,view:'memory',index:i});
     },i<stop?guest(pid):isNext?guest(buddy):el('span',{},String(i+1)),
       i<=stop?el('b',{},String(i+1)):null,
       isNext?smallStars(state.catching?3:state.step%3):null);
     if(i<stop){
       const n=Number(found.includes(i*2))+Number(found.includes(i*2+1));
       b.append(el('span',{class:'trail-found','aria-label':n+' of two friends found'},['◇◇','✦◇','✦✦'][n]));
     }
     b.disabled=i>stop;b.style.left=x+'%';b.style.top=y+'%';stops.append(b);
   });
   map.append(stops);
   if(Number.isInteger(params.walk)&&params.walk+1===stop&&stop<10)mapWalk(map,points[params.walk],points[stop]);
   const info=el('div',{class:'trip-progress'},el('strong',{},a.title),el('span',{},'✦ '+found.length+'/20   ·   ★ '+earnedStars(state)+'/30'));
   main.append(info,map,el('div',{class:'trip-buttons map-controls'},
     btn('quiet','Change partner',changeBuddy,icon('pokedex')),
     btn('trail-continue',stop<10?'Continue':'Ending',play,state.catching?'Catch!':(stop<10?(stop+1)+' · ':'')+a.pages[stop][1]+' →'),
     packs().waiting||packs().hand.length?packButton():null));
   if(hasFilm(id)&&(stop===10||state.lap>0))main.querySelector('.map-controls').append(movieButton());
   narrate(stop<10?speakKey('trail'):speakKey('done'));return root;
 }
 // A completed stop can be explored again even after the ending.
 function explore(meet,index,commands,gain,earned=0,remember=false){
   const lap=state.lap,slot0=index*2,local=a.pages[index][3];
   const list=deckFor(lap)[id],items=spots(id,lap);
   const nearby=list.slice(slot0,slot0+2);
   const closed=()=>!ctx.alive()||journey(id).lap!==lap;
   const visit=p=>ctx.go('friends',{from:'trips',returnTrip:id,id:p,...(remember?{memory:index}:{})});
   const leave=remember?route:play;
   const landscape=charImg(remember?artPath(id,index):landscapePath(id,index),'scout-land',a.pages[index][1]);
   const hero=trainer();hero.classList.add('cheers');
   const favorite=btn('scout-lead','Visit '+pokemonById(local).name,()=>visit(local),guest(local));
   const hint=el('span',{class:'scout-count','aria-live':'polite'});
   const message=el('span',{class:'scout-message'});
   const prompt=()=>speakKey('hide-'+id);
   let count=items.length;
   const info=(txt)=>{
      message.textContent=txt;
      hint.textContent='✦ '+count+' / 20';
   };
   function actions(){
     const label=remember?'Map':index===9?'Finish':'Continue';
     const routeGo=arrowButton(leave,label,remember?'Map':'Keep going');
     commands.replaceChildren(routeGo);
     const part=rewardPart(id,index+1);
     if(part)commands.append(key('Watch earned movie',()=>{
       if(id==='car'){replayCaracas(index+1);return}
       if(remember||!milestone(root,ctx,id,index+1,()=>{},lap))showFilm(root,ctx,{id,part});
     },'earned-film',el('span',{},'▶'),id==='car'?' Scene '+part:' Movie'));
     if(!remember)routeGo.classList.add('show-guide');
   }
   gain.replaceChildren(message,hint);gain.classList.add('scout-badge');
   info(remember?a.pages[index][1]:pokemonById(local).name+'  ·  +'+earned+(earned===1?' pack':' packs'));
   meet.replaceChildren(landscape,...(remember?[]:[hero]),favorite);meet.classList.add('searching');
   atmosphere(meet,id);
   const mark=['snow','car','sea'].indexOf(id);
   const targetName=['snowy tree','leafy bush','seashell'][mark];
   const stageProps=['pine','bush','shell'];
   const foundAt=j=>spots(id,lap).includes(slot0+j);
   for(const [j,pid] of nearby.entries()){
     const spot=btn('scout-spot side-'+j,'Search '+targetName+' '+(j+1),find);
     spot.style.bottom=((index+j*3)%4*2+4)+'%';
     const item=el('span',{class:'scout-prop '+stageProps[mark],'aria-hidden':'true',html:landmark(id)});
     const sparkle=el('span',{class:'look-here','aria-hidden':'true'},'✦');
     spot.append(item,sparkle);
     function reveal(){
       spot.classList.add('found');
       spot.replaceChildren(guest(pid),el('span',{class:'discovered-name'},pokemonById(pid).name));
       spot.setAttribute('aria-label','Visit '+pokemonById(pid).name);
     }
     function find(){
       if(closed())return;
       if(foundAt(j)){visit(pid);return}
       const result=discover(id,lap,slot0+j);
       if(!result)return;
       count++;reveal();celebrate(spot);audio.play(sfx.sparkle());
       ctx.after(220,()=>reactPose(spot,pid,'cheer'));
       info(pokemonById(pid).name+(result.bonus?'  ·  +1 pack':result.fresh?'  ·  New friend!':'  ·  Hello again!'));
       actions();
       narrate(clip.name(pid),...(result.bonus?[speakKey('bonus')]:[]),speakKey('spots'));
     }
     if(foundAt(j))reveal();
     meet.append(spot);
   }
   actions();
   const stillHidden=nearby.filter((_,j)=>!foundAt(j)).length;
   const cues=remember?[...sceneLines(id+a.pages[index][0]),clip.name(local)]:
     [clip.name(local),...(earned===2&&index!==9?[speakKey('twopacks')]:earned?[speakKey('pack')]:[])];
   if(stillHidden===2)cues.push(prompt());
   else cues.push(speakKey('spots'));
   narrate(...cues);
 }
 if(a&&view==='memory'&&Number.isInteger(params.index)&&params.index>=0&&params.index<stop){
   const meet=el('div',{class:'meet-scene'}),commands=el('div',{class:'trip-buttons'}),gain=el('div',{class:'catch-badge'});
   main.append(gain,meet,commands);
   explore(meet,params.index,commands,gain,0,true);
   return root;
 }

 if(a&&stop===10){
   const end=el('div',{class:'trip-end'},el('div',{class:'finale-land'},charImg(artPath(id,10),'trip-finale'),guest(buddy)),
     el('h2',{},a.pages[10][1]+'   ★ 30 / 30'));
   const actions=el('div',{class:'trip-buttons'},
      btn('quiet','Play again',()=>{write('route.'+id,{step:0,lap:state.lap+1});go({id,pick:true})},icon('replay'),'Play again'),
      packs().hand.length||packs().waiting?packButton():btn('quiet','My friends',()=>ctx.go('friends',{from:'trips',returnTrip:id,album:true}),icon('pokedex'),'My friends'));
   const total=spots(id,state.lap).length;
   if(total<20)actions.append(btn('quiet hunt-more','Find hidden friends',route,'✦ '+total+' / 20'));
   end.append(actions);main.append(end);
   const land=end.querySelector('.finale-land');
   atmosphere(land,id);
   const reveal=shown=>{
     ctx.after(480,()=>reactPose(land,buddy,'cheer'));
     ctx.after(300,()=>confetti(root));
     replay=()=>audio.speakSequence(sceneLines(id+4));
     if(!shown)replay();
   };
   if(hasFilm(id))actions.append(movieButton());
   if(id==='car'){
     actions.classList.add('car-choices');
     actions.append(shortButton());
     onMount(()=>{if(!milestone(root,ctx,id,10,()=>reveal(true),state.lap))reveal(true)});
   }else shortFilm(10,reveal);
   return root;
 }
 const level=stages.includes(params.range)&&params.range<=unlocked()?params.range:10;
 const turn=practice?nextPractice(level,params.op):0;
 const round=id?state.step%3:turn%3;
 const [painting,title,,pid]=a?a.pages[stop]:[0,'Number play','star',([183,133,25,7,441,393,418,1,152,225])[turn%10]];
 const duel=!!a&&[2,5,8].includes(stop);

 const q=a?problems(id,state.lap)[state.step]:example(level,params.op==='plus'?'plus':'minus',turn);
 const {a:start,b:change,total,op}=q,delta=Math.abs(change),minus=change<0;
 const wild=pokemonById(pid);
 const art=a?artPath(id,stop):'assets/backgrounds/bg-meadow.png';
 const wrap=el('div',{class:'sum-layout'});
 const left=el('div',{class:'trip-scene'});
 const photo=charImg(art,'trip-painting',title);
 const friend=btn('field-pal','Hear '+pokemonById(buddy).name,()=>{if(!done)speakName(buddy,friend)},guest(buddy));
 const visitor=btn('field-visitor','Hear '+wild.name,()=>{if(!done)speakName(pid,visitor)},guest(pid));
 const storyTitle=el('h2',{},a?(stop+1)+' / 10  ·  '+title:minus?'Minus':'Add');
 const body=el('div',{class:'sum-board'});
 const output=el('span',{class:'sum-output'},'?');
 const equation=el('div',{class:'sum-line'},el('span',{},String(start)),el('b',{},minus?'−':'+'),el('span',{},String(delta)),el('b',{},'='),output);
 const guide=el('div',{class:'sum-message','aria-live':'polite'});
 const stage=el('div',{class:'quest-painting'},photo,friend,visitor);
 const bar=smallStars(a?round:read('drillStars',0)%6,a?3:6);
 const caption=el('div',{class:'field-label'},el('strong',{},pokemonById(buddy).name),bar,el('strong',{},wild.name));
 left.append(storyTitle,stage,caption);
 const shields=el('div',{class:'shield-row','aria-label':'Shields remaining'},Array.from({length:3},(_,i)=>el('i',{class:i<round?'spent':''})));
 if(duel){stage.classList.add('duel');stage.append(shields)}
 if(a&&state.catching){
   narrate(clip.name(pid));
   throwGame(root,ctx,wild,landscapePath(id,stop),()=>{
     const latest=journey(id);
     if(!ctx.alive()||!latest.catching||state.step!==latest.step||state.lap!==latest.lap)return;
     if(!getPokedex()[pid])recordCatch(pid);
     const n=stop+1,prize=grantStop(id,state.lap,n);
     write('route.'+id,{step:n*3,lap:state.lap});
     const gain=el('div',{class:'catch-badge'}),meet=el('div',{class:'meet-scene caught'}),commands=el('div',{class:'trip-buttons'});
     main.append(gain,meet,commands);
     explore(meet,stop,commands,gain,prize);
     if(prize)gain.prepend(charImg('assets/ui/pack.png','won-pack'));
     confetti(root);celebrate(meet.querySelector('.scout-lead'));
   },shelf);
   return root;
 }
 // Give a scene its own moment. It never has to finish speaking before
 // the player can move on. Once the equation appears it is always live.
 const film=!!a;
 if(a&&id!=='car'&&round===0&&!params.quiz){
   const startQuiz=()=>go({id,view:'play',quiz:true});
   const story=el('div',{class:'postcard'},photo,storyTitle,forward('Play',startQuiz));
   main.append(story);atmosphere(story,id);
   const tell=()=>narrate(...sceneLines(id+painting));
   shortFilm(stop,()=>startQuiz());
   return root;
 }
 atmosphere(stage,id);
 root.classList.add('equations');
 const picks=el('div',{class:'sum-options'});
 const controls=el('div',{class:'sum-tools'});
 const eqVoice=()=>[number(start),speakKey(op),number(delta)];
 const memoryKey=practice?'assisted.'+level+'.'+op:null;
 let done=false,assisted=a?!!state.help:read(memoryKey,false),first=true;
 const answerButtons=choices(q,id?state.step+state.lap:turn).map(value=>{
    const b=btn('sum-answer',String(value),()=>verify(value,b),String(value));
    picks.append(b);return b;
 });
 if(id==='car'){
    stage.append(key('Replay scene',()=>replayCaracas(stop,()=>{if(!done)replay()}),'replay-scene','▶'));
 }else if(film&&!prefersReducedMotion()){
    const movie=key('Replay scene',()=>showChapter(root,ctx,{id,index:stop,title,poster:art,lines:sceneLines(id+painting),finish:()=>{if(!done)replay()}}),'replay-scene','▶');
    stage.append(movie);
 }
 body.append(equation,picks,guide,controls);
 wrap.append(left,body);main.append(wrap);
 if(String(start).length+String(delta).length+String(total).length>4)equation.classList.add('wide-numbers');
 function verify(selected,button){
   if(done||button.disabled||!ctx.alive())return;
   const current=id?journey(id):null;
   if(id&&(current.catching||current.lap!==state.lap||current.step!==state.step))return;
   if(practice&&turn!==nextPractice(level,op))return;
   audio.clearVoice();
   const right=selected===total;
   if(first){recordAttempt(q,right,assisted);first=false}
   if(!right){
     if(a)write('route.'+id,{...state,help:true});else write(memoryKey,true);
     button.disabled=true;button.classList.add('retry');
     audio.play(sfx.soft());guide.textContent='Try again';
     narrate(...eqVoice());return;
   }
   done=true;output.textContent=String(total);button.setAttribute('aria-pressed','true');
   audio.play(sfx.sparkle());
   answerButtons.forEach(b=>b.disabled=true);
   const higher=promote(q.limit);
   let prize=false;
   if(a){
     write('route.'+id,round===2?{step:state.step,lap:state.lap,catching:true}:{step:state.step+1,lap:state.lap});
   }else{
     write(memoryKey,false);
     write(progressKey(level,op),(turn+1)%100000);
     const earned=read('drillStars',0)+1;
     if(earned%6===0)prize=award('drill-'+earned);
     write('drillStars',earned);
   }
   const star=bar.children[a?round:(read('drillStars',1)-1)%6];star?.classList.add('bright');bar.setAttribute('aria-label',bar.querySelectorAll('.bright').length+' of '+bar.children.length);hop(star);
   if(duel){
     reactPose(friend,buddy,'strike');attack(stage,buddy,friend,visitor,580);
     ctx.after(330,()=>celebrate(visitor));
     stage.classList.add('attack');shields.children[round].classList.add('spent');
     if(motion()&&friend.animate){
       const ax=friend.getBoundingClientRect(),bx=visitor.getBoundingClientRect();
       friend.animate([{translate:'0px'},{translate:(bx.left-ax.left)*.28+'px -16px',offset:.65},{translate:'0px'}],{duration:540});
       visitor.animate([{opacity:1},{opacity:.4,translate:'10px'},{opacity:1}],{duration:380,delay:260});
     }
   }else{reactPose(friend,buddy,'cheer');reactPose(visitor,pid,'jump');celebrate(star)}
   body.classList.add('solved');
   guide.textContent=higher?'New numbers up to '+unlocked()+'!':'★  You made '+total+'!';
   const advance=()=>a?play():go({mode:'practice',op,range:level});
   const next=forward(round===2&&a?'Catch':'Next',advance);
   controls.replaceChildren(...(prize?[packButton()]:[]),next);
   narrate(number(total),speakKey('starwin'),...(prize?[speakKey('pack')]:higher?[speakKey('extra')]:[]));
 }
 // Caracas has one new film every two stops, including the opening. The
 // question is ready underneath and its voice waits for Alex to come back.
 const ask=()=>narrate(...eqVoice());
 if(id==='car'&&round===0&&!params.quiz){
   onMount(()=>{if(!milestone(root,ctx,id,stop,ask,state.lap))ask()});
 }else ask();
 return root;
}

