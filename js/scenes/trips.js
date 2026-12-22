import {showFilm,programs,hasFilm} from '../cinema.js';
import {attack,throwBall,trainer,mapWalk,landmark} from '../action.js';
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
import { adventures, artPath, completed, helper, helperOptions, journey, nextPractice, progressKey, problems, choices, example, recordAttempt, unlocked, promote, stages } from '../arithmetic.js';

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
const glyphs={
 bell:'<path fill="#ffc442" stroke="#98421e" stroke-width="3" d="M22 10a6 6 0 1 1 12 0l-2 5c12 5 8 19 14 23l3 5H7l3-5c6-4 2-18 14-23Z"/><circle fill="#9e4b22" cx="28" cy="48" r="6"/><path d="M18 32q0-9 5-11" stroke="#fff9c8" stroke-linecap="round" stroke-width="4" fill="none"/>',
 star:'<path d="m28 3 8 16 17 2-12 13 3 18-16-9-16 9 3-18L3 21l17-2Z" fill="#ffcc3e" stroke="#b86919" stroke-width="3" stroke-linejoin="round"/>',
 feather:'<path d="M8 48Q3 6 48 4l-2 14-10 5 8 1Q35 46 8 48" fill="#ff755f" stroke="#812f46" stroke-width="3"/><path d="M4 52 38 16" stroke="#601a3d" stroke-width="4" stroke-linecap="round"/>',
 arepa:'<ellipse cx="28" cy="31" rx="24" ry="17" fill="#e69438" stroke="#994a23" stroke-width="3"/><ellipse cx="28" cy="25" rx="24" ry="16" stroke="#994a23" stroke-width="3" fill="#ffdd8a"/><path d="m14 25 8-7m0 12 12-11m-2 12 8-7" stroke="#c06a30" stroke-width="4" stroke-linecap="round"/>',
 note:'<path fill="#5f399c" d="M18 12 48 4v33a10 9 0 1 1-6-8V17l-18 5v21a10 9 0 1 1-6-8Z"/>',
 bubble:'<circle cx="28" cy="28" r="23" stroke="#2169a3" stroke-width="3" fill="#7addf3"/><path d="M13 25q1-9 12-12" stroke="white" fill="none" stroke-width="6" stroke-linecap="round"/><circle cx="41" cy="34" r="4" fill="#e6fcff"/>'
};
function chip(kind){
 return el('span',{class:'sum-chip','aria-hidden':'true',html:'<svg viewBox="0 0 56 56">'+glyphs[kind]+'</svg>'});
}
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
 const view=params.view||'map';
 const route=()=>go({id});
 const shelf=()=>go({});
 const back=()=>tripTrial&&view==='family'?shelf():a?(view==='map'?shelf():route()):practice?(params.op?go({mode:'practice'}):shelf()):ctx.go('story');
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
 const movieButton=()=>btn('movie-door',programs[id][0]+' movie',()=>playMovie(id),'▶  Movie');
 function shortFilm(index,finish){
   const start=()=>showFilm(root,ctx,{id,index,poster:artPath(id,index),title:a.pages[index][1],finish});
   if(ctx.onMount)ctx.onMount(start);else start();
 }
 const packButton=()=>btn('earned-pack','Open pack',()=>ctx.go('friends',{from:'trips',returnTrip:id}),icon('star'),packs().hand.length?'Finish pack':'Open pack · '+packs().waiting);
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
 if(!id&&!practice){
   const deck=el('div',{class:'trip-deck'});
   for(const [key,book] of Object.entries(adventures)){
     const progress=journey(key),n=completed(key);
     const door=btn('trip-door',book.title,()=>go({id:key}),
       el('span',{class:'book-art'},charImg(artPath(key,0),'trip-postcard'),guest(helper(key)||book.pages[0][3])),
       el('span',{class:'trip-where'},book.place),el('strong',{},book.title),
       el('span',{class:'book-count'},(progress.lap?'↻  ':'')+n+' / 10   ·   ★ '+earnedStars(progress)+' / 30'),
       el('span',{class:'trip-dots','aria-label':n+' out of 10'},Array.from({length:10},(_,i)=>el('i',{class:i<n?'lit':''}))));
     deck.append(door);
   }
   const actions=el('div',{class:'trip-buttons'},btn('practice-door','Number play',()=>go({mode:'practice'}),chip('star'),'Number play  +  −'),
    btn('quiet','My friends',()=>ctx.go('friends',{from:'trips',album:true}),icon('pokedex'),'My friends'));
   main.append(deck,actions);
   if(tripTrial){
     const check=btn('quiet check-voice','Test sound',async()=>{
       if(check.disabled)return;
       check.disabled=true;
       check.textContent='Playing…';
       const heard=await audio.tryDirectVoice(speakKey('map'));
       if(!ctx.alive())return;
       check.disabled=false;
       check.textContent=heard?'Replay voice':'Retry sound';
       if(!heard && !root.querySelector?.('.sound-help')){
         const help=el('a',{class:'sound-help',href:speakKey('map'),target:'_blank',rel:'noopener'},'Play the voice recording directly');
         main.append(help);
       }
     },'Test sound');
     actions.append(check);
   }
   if(tripTrial)main.append(el('div',{class:'trip-buttons preview-films'},btn('movie-door','Caracas movie',()=>playMovie('car'),'▶  Caracas movie'),
      btn('quiet snow-preview','Christmas preview',()=>location.assign('./winter.html'),'Christmas preview'),
      btn('quiet books-door','Storybooks',()=>location.assign('./movies.html'),'Storybooks'),
      btn('quiet voice-tour','Family scenes',()=>go({view:'family'}),'Family scenes')));
   narrate(speakKey('map'));return root;
 }
 if(practice&&!params.op){
   const line=el('div',{class:'trip-levels'});
   for(const range of stages.filter(n=>n<=unlocked())){
     const row=el('div',{class:'trip-range'},el('strong',{},'0 – '+range));
     for(const op of ['plus','minus'])row.append(btn('range-'+op,op+' to '+range,()=>go({mode:'practice',op,range}),op==='plus'?'+ Add':'− Take away'));
     line.append(row);
   }
   main.append(line,el('div',{class:'trip-buttons'},smallStars(read('drillStars',0)%6,6),packs().waiting||packs().hand.length?packButton():null));
   narrate(speakKey('practice'));return root;
 }
 const stop=id?Math.floor(state.step/3):0;
 let buddy=a?helper(id):(read('companion')||read('starter')||25);
 if(a&&(!buddy||params.pick)){
   const page=Math.max(0,params.page||0),options=helperOptions(id);
   const team=el('div',{class:'trip-team'});
   for(const pid of options.slice(page*3,page*3+3)){
     const friend=pokemonById(pid);
     team.append(btn('guest',friend.name,()=>{write('guest.'+id,pid);go({id})},guest(pid),friend.name));
   }
   const shift=dir=>go({id,pick:true,page:page+dir});
   const nav=el('div',{class:'trip-buttons'},
     page?btn('quiet','Previous friends',()=>shift(-1),'←'):null,
     el('h2',{},'Who’s coming along?'),
     (page+1)*3<options.length?btn('quiet','More friends',()=>shift(1),'→'):null);
   main.append(charImg(artPath(id,0),'trip-chooser-art'),nav,team);
   narrate(speakKey('buddy'));return root;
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
   const visit=p=>ctx.go('friends',{from:'trips',returnTrip:id,id:p});
   const leave=()=>index===9&&!remember?play():go({id,walk:remember?null:index});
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
     commands.replaceChildren(
       btn('quiet meet-again','Visit '+pokemonById(local).name,()=>visit(local),icon('pokedex'),'Visit'),
       btn('post-catch','Continue',leave,index===9&&!remember?'Finish →':'Map →'),
       ...(packs().waiting||packs().hand.length?[packButton()]:[]));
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
       narrate(clip.name(pid),...(result.bonus?[speakKey('bonus')]:foundAt(1-j)?[speakKey('spots')]:[]));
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
   if(hasFilm(id,10))shortFilm(10,reveal);else reveal(false);
   return root;
 }
 const level=stages.includes(params.range)&&params.range<=unlocked()?params.range:10;
 const turn=practice?nextPractice(level,params.op):0;
 const round=id?state.step%3:turn%3;
 const [painting,title,token,pid]=a?a.pages[stop]:[0,'Number play','star',([183,133,25,7,441,393,418,1,152,225])[turn%10]];
 const duel=!!a&&[2,5,8].includes(stop);
 const kind=a&&round===0?token:'pokemon';
 const q=a?problems(id,state.lap)[state.step]:example(level,params.op==='plus'?'plus':'minus',turn);
 const {a:start,b:change,total,op}=q,delta=Math.abs(change),minus=change<0;
 const wild=pokemonById(pid);
 const art=a?artPath(id,stop):'assets/backgrounds/bg-meadow.png';
 const wrap=el('div',{class:'sum-layout'});
 const left=el('div',{class:'trip-scene'});
 const photo=charImg(art,'trip-painting',title);
 const friend=btn('field-pal','Hear '+pokemonById(buddy).name,()=>{if(!body.inert&&!modelling)speakName(buddy,friend)},guest(buddy));
 const visitor=btn('field-visitor','Hear '+wild.name,()=>{if(!body.inert&&!modelling)speakName(pid,visitor)},guest(pid));
 const storyTitle=el('h2',{},a?(stop+1)+' / 10  ·  '+title:'Number play');
 const body=el('div',{class:'sum-board'});
 const output=el('span',{class:'sum-output'},'?');
 const equation=el('div',{class:'sum-line'},el('span',{},String(start)),el('b',{},minus?'−':'+'),el('span',{},String(delta)),el('b',{},'='),output);
 const guide=el('div',{class:'sum-message','aria-live':'polite'},minus?'Tap to take away '+delta:'Tap to bring in '+delta);
 const board=el('div',{class:'sum-groups'});
 const stage=el('div',{class:'quest-painting'},photo,friend,visitor);
 const bar=smallStars(a?round:read('drillStars',0)%6,a?3:6);
 const caption=el('div',{class:'field-label'},el('strong',{},pokemonById(buddy).name),bar,el('strong',{},wild.name));
 const line=el('div',{class:'action-label'},duel?'Friendly battle':kind==='pokemon'?(minus?'Who’s left?':'Who’s joining?'):'Find the clue');
 left.append(storyTitle,stage,caption,line);
 const shields=el('div',{class:'shield-row','aria-label':'Shields remaining'},Array.from({length:3},(_,i)=>el('i',{class:i<round?'spent':''})));
 if(duel){stage.classList.add('duel');stage.append(shields)}
 if(a&&state.catching){
   const alex=trainer();
   const gain=el('div',{class:'catch-badge'},wild.name);
   const meet=el('div',{class:'meet-scene'},charImg(landscapePath(id,stop),'meet-painting',title),alex);
   const catchIt=btn('wild-target','Invite '+wild.name,claim,guest(pid));
   const prompt=btn('catch-now','Catch',claim,icon('catch'),'Catch!');
   let claimed=false;
   const commands=el('div',{class:'trip-buttons'},prompt);
   meet.append(catchIt);atmosphere(meet,id);
   ctx.after(380,()=>{if(!claimed)reactPose(catchIt,pid)});
   main.append(gain,meet,commands);
   narrate(clip.name(pid),speakKey('throw'));
   function claim(){
     const latest=journey(id);
     if(claimed||!ctx.alive()||!latest.catching||state.step!==latest.step||state.lap!==latest.lap)return;
     claimed=true;catchIt.disabled=true;prompt.disabled=true;
     audio.clearVoice();audio.play(sfx.catch());
     if(!getPokedex()[pid])recordCatch(pid);
     const n=stop+1,prize=grantStop(id,state.lap,n);
     write('route.'+id,{step:n*3,lap:state.lap});
     throwBall(meet,alex,catchIt,ctx);
     const arrived=()=>{
       if(!ctx.alive())return;
       meet.classList.add('caught');
       explore(meet,stop,commands,gain,prize);
       celebrate(meet.querySelector('.scout-lead'));
     };
     if(motion()&&window.requestAnimationFrame)ctx.after(1110,arrived);else arrived();
   }
   return root;
 }
 atmosphere(stage,id);

 const tray=el('div',{class:'sum-tiles'+(q.limit>10?' teen-grid':'')});
 const picks=el('div',{class:'sum-options'});
 const controls=el('div',{class:'sum-tools'});
 const help=btn('sum-help quiet','Count with me',model,icon('replay'),'Count with me');
 const check=btn('sum-check','Check answer',verify,'✓');check.disabled=true;
 const eqVoice=()=>[number(start),speakKey(op),number(delta)];
 const problemVoice=()=>kind!=='pokemon'?[...eqVoice(),speakKey(minus?'remove':'cloud')]:
   [...(start===1?[speakKey('one')]:[number(start),speakKey('here')]),number(delta),
     speakKey(minus?(delta===1?'goes':'gone'):(delta===1?'joins':'join'))];
 const onStage=()=>kind==='pokemon'?guest(pid):chip(kind);
 // The film supplies the story. Keep the spoken clue and the question.
 // Replays, unavailable video and Reduce Motion use the complete original lines.
 const afterFilm=()=>id==='snow'?[clip.line('snow-clue'+(stop+1))]:id!=='car'?[]:[1,2,3].includes(painting)?[clip.line('caracas-clue'+painting)]:
   painting===10?[speakKey('lela-ride')]:painting===11?[speakKey('lelo-basket')]:[];
 const prompt=shown=>[...(a&&round===0?(shown?afterFilm():sceneLines(id+painting)):[]),...(a&&round===0?[clip.name(pid)]:[]),...(a&&state.step===0?[speakKey('see')]:[]),...(duel&&round===0?[speakKey('duel')]:[]),...problemVoice()];
 const memoryKey=practice?'assisted.'+level+'.'+op:null;
 let done=false,assisted=a?!!state.help:read(memoryKey,false),first=true,selected=null,run=0,moved=0,modelling=false,voice=0;
 const movedTiles=new Set(),tiles=[];
 wrap.append(left,body);main.append(wrap);
 controls.append(help,check);
 body.append(equation,guide,board,picks,controls);
 board.append(tray);
 const count=minus?start:total;
 const explain=()=>{assisted=true;if(a)write('route.'+id,{...state,help:true});else write(memoryKey,true)};
 function travel(node,undo=false){
   if(!motion()||!node.animate)return;
   const a=friend.getBoundingClientRect(),b=node.getBoundingClientRect();
   const x=a.left+(a.width-b.width)/2-b.left,y=a.top+(a.height-b.height)/2-b.top;
   const flash=onStage();flash.classList.add('helper-token');root.append(flash);
   Object.assign(flash.style,{left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px'});
   const frames=[{transform:'translate('+x+'px,'+y+'px) scale(.8)',opacity:.8},
     {transform:'translate('+x*.5+'px,'+(y*.5-65)+'px)',opacity:1},
     {transform:'translate(0,0) scale(.9)',opacity:.9}];
   const anim=flash.animate(minus!==undo?frames.reverse():frames,{duration:520,easing:'ease-in-out'});
   anim.onfinish=anim.oncancel=()=>flash.remove();
   reactPose(friend,buddy,'nod');
 }
 for(let i=0;i<count;i++){
   const pending=!minus&&i>=start;
   const cell=btn('sum-item'+(pending?' incoming':''), (kind==='pokemon'?wild.name:kind)+' '+(i+1),()=>move(i),onStage());
   cell.disabled=!minus&&!pending;cell.classList.add('item-'+kind);
   tiles.push(cell);tray.append(cell);
 }
 const answerButtons=choices(q,Math.floor(Math.random()*3)).map(v=>{
    const button=btn('sum-answer','Choose '+v,()=>{
      if(done||modelling||body.inert)return;
      selected=v;output.textContent=String(v);
      answerButtons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      check.disabled=false;guide.textContent='Ready? Tap ✓';
      audio.clearVoice();audio.speakSequence([number(v),speakKey('check')]);
    },String(v));
    picks.append(button);return button;
 });
 function move(i){
   if(!ctx.alive()||done||modelling||body.inert||(!minus&&i<start))return;
   const undo=movedTiles.has(i);
   if(moved>=delta&&!undo)return;
   if(undo){movedTiles.delete(i);moved--}else{movedTiles.add(i);moved++}
   const cell=tiles[i];travel(cell,undo);
   cell.classList.toggle('incoming',undo&&!minus);
   cell.classList.toggle(minus?'taken':'arrived',!undo);
   cell.setAttribute('aria-pressed',String(!undo));
   guide.textContent=moved===delta?'How many now?':(minus?'Take away ':'Bring in ')+(delta-moved)+' more';
   audio.clearVoice();audio.play(sfx.pop());
   if(moved===delta){
     if(!minus)audio.speak(speakKey('count'));
   }else if(!undo)audio.speak(number(moved));
 }
 function finishMoves(){
   for(let i=0;i<count&&moved<delta;i++){
     if(movedTiles.has(i)||(!minus&&i<start))continue;
     movedTiles.add(i);moved++;
     tiles[i].classList.remove('incoming');tiles[i].classList.add(minus?'taken':'arrived');
   }
 }
 function cancelModel(){
   run++;modelling=false;tiles.forEach(c=>c.classList.remove('counting'));
   picks.inert=false;check.disabled=selected===null;
 }
 function model(){
   if(done||body.inert||!ctx.alive())return;
   cancelModel();const stamp=run;
   explain();modelling=true;finishMoves();picks.inert=true;check.disabled=true;
   guide.textContent='Count with me';audio.clearVoice();
   const visible=tiles.filter(t=>!t.classList.contains('taken'));
   async function countFrom(i){
     if(!ctx.alive()||stamp!==run)return;
     tiles.forEach(t=>t.classList.remove('counting'));
     if(i===visible.length&&i>0){cancelModel();guide.textContent='How many now?';return}
     if(visible[i]){visible[i].classList.add('counting');hop(visible[i]);}
     const value=visible.length?i+1:0;
     guide.textContent=String(value);await audio.speak(number(value),.05);
     if(!ctx.alive()||stamp!==run)return;
     ctx.after(320,()=>{if(!visible.length){cancelModel();return}countFrom(i+1)});
   }
   reactPose(friend,buddy,'nod');audio.speak(speakKey('hint')).then(()=>countFrom(0));
 }
 function verify(){
   if(done||modelling||body.inert||selected===null||!ctx.alive())return;
   const current=id?journey(id):null;
   if(id&&(current.catching||current.lap!==state.lap||current.step!==state.step))return;
   if(practice&&turn!==nextPractice(level,op))return;
   const right=selected===total;
   if(first){recordAttempt(q,right,assisted);first=false}
   if(!right){
     explain();selected=null;output.textContent='?';check.disabled=true;finishMoves();
     answerButtons.forEach(b=>b.setAttribute('aria-pressed','false'));
     guide.textContent='Have another look';audio.clearVoice();
     audio.speakSequence([speakKey(minus?'retry':'how'),...eqVoice()]);return;
   }
   done=true;finishMoves();audio.play(sfx.catch());
   answerButtons.forEach(b=>b.disabled=true);tiles.forEach(t=>t.disabled=true);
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
   const next=btn('trip-next',round===2&&a?'Meet '+wild.name:'Next',advance,round===2&&a?icon('catch'):'→');
   controls.replaceChildren(prize?packButton():btn('quiet','Map or number play',back,a?'Map':'Number play'),next);
   narrate(number(total),speakKey('starwin'),...(prize?[speakKey('pack')]:higher?[speakKey('extra')]:[]));
 }
 const intro=async(shown=false)=>{
   const stamp=++voice;
   body.inert=true;body.classList.add('listening');
   try{await audio.speakSequence(prompt(shown))}
   finally{if(ctx.alive()&&voice===stamp){body.inert=false;body.classList.remove('listening')}}
 };
 replay=()=>{cancelModel();return intro()};
 const handoff=shown=>{
   if(round===0||shown)ctx.after(380,()=>{if(!done)reactPose(friend,buddy,'wave')});
   return intro(shown);
 };
 // At the cable station solving the first problem turns on the signal.
 if(a&&hasFilm(id,stop)&&round===(id==='car'&&stop===2?1:0))shortFilm(stop,handoff);
 else handoff(false);
 return root;
}
