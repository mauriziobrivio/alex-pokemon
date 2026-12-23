import {arrowButton,pointArrow} from './trail.js';
import {read,write} from './storage.js';
import {el, icon, prefersReducedMotion} from './ui.js';
import {getSettings} from './game.js';
import * as audio from './audio.js';
import * as music from './music.js';

// One file per stop keeps Safari from revealing a later scene after a seek.
// The continuous edit is only offered in rehearsal and after the final catch.
export const programs = {
  snow:['Find Santa!', 'trip-snow1.webp'],
  sea:['Cap Cana','trip-sea1.webp'],
  car:['Caracas','trip-car1.webp'],
  savedada:['Save Dada','cover-savedada.png'],
  savemama:['Save Mama','cover-savemama.webp'],
  rainbow:['Rainbow','cover-rainbow.webp'],
  wishstar:['Wish Stars','cover-wishstar.webp']
};
const reviewed=new Set(["caracas-01", "caracas-02", "caracas-03", "caracas-04", "caracas-05", "caracas-06", "caracas-07", "caracas-08", "caracas-09", "caracas-10", "caracas-11", "snow-03", "snow-05", "snow-06", "snow-07"]);
// The full films have their own soundtracks. The original Caracas feature
// stays in the main game. New films live in the practice preview.
const previewFilms=new Set(['snow','sea','savedada','savemama','rainbow','wishstar']);
function filmSource(id,index,branch){
 if(index==null){
   if(id==='car')return 'playtest-f8c42/video/caracas-64.mp4';
   return previewFilms.has(id)?'playtest-f8c42/video/'+id+'.mp4':null;
 }
 const stem=id==='car'?'caracas':id==='savemama'&&branch==='river'?'savemama-river':id;
 const key=stem+'-'+String(index+1).padStart(2,'0');
 return reviewed.has(key)?'video/'+key+'.mp4':null;
}
export function hasFilm(id,index,branch){
 return !!filmSource(id,index,branch);
}
export const posterFor=id=>'assets/screens/'+programs[id][1];
// The milestone files physically stop before the ending. A native seek on an
// iPad must not reveal a rescue that has not happened yet.
const carStops=[0,2,4,6,8,10];
const carChapter=part=>'playtest-f8c42/video/car66/'+part+'.mp4';
export const rewardStops=id=>id==='car'?carStops:[2,id==='savemama'?7:6,10];
export function rewardPart(id,n){
 return rewardStops(id).filter(stop=>n>=stop).length;
}
// Record only a movie cue. Never advance gameplay. A trip back through a
// previous memory cannot undo a more recent cue or suppress the next one.
export function markCue(id,n,lap=0){
 const key='seenFilm.'+id;
 const [seenLap,seenStop]=String(read(key,'')||'').split('-');
 if(!rewardStops(id).includes(n)||Number(seenLap)>lap||(String(lap)===seenLap&&Number(seenStop)>=n))return false;
 write(key,lap+'-'+n);
 return true;
}
export function milestone(root,ctx,id,n,finish,lap=0){
 if(root.classList.contains('in-cinema')||prefersReducedMotion()||!markCue(id,n,lap))return false;
 showFilm(root,ctx,{id,part:rewardPart(id,n),finish});
 return true;
}
export function showFilm(root,ctx,{id,index,poster=posterFor(id),title=programs[id][0],finish=()=>{},startGame,branch,part,short=false}){
 const movie=index==null;
 const car=movie&&id==='car'&&!short;
 const playlist=car&&part==null;
 let scene=part??1;
 const src=car?carChapter(scene):movie&&[1,2].includes(part)?'playtest-f8c42/video/rewards65/'+id+'-'+part+'.mp4':filmSource(id,index,branch);
 if(!src){finish(false);return}
 if(root.classList.contains('in-cinema'))return;
 if(!movie&&prefersReducedMotion()){finish(false);return}
 // Keep the game controls on screen. Safari's native fullscreen player can
 // otherwise cover the only way back. Play and pause also work on the picture.
 const video=el('video',{class:'caracas-film',playsInline:true,controls:false,poster,preload:'auto','aria-label':title});
 if(typeof video.play!=='function'){finish(false);return}
 video.setAttribute('playsinline','');
 video.setAttribute('webkit-playsinline','');
 video.setAttribute('disablepictureinpicture','');
 video.setAttribute('controlslist','nofullscreen noremoteplayback');
 video.disablePictureInPicture=true;
 video.muted=audio.isMuted();
 const settings=getSettings(),quietScore=!movie&&(settings.musicMuted||settings.music===0);
 if(quietScore)video.muted=true;
 if(typeof settings.volume==='number')video.volume=settings.volume;
 let active=true,started=false,ended=false,failed=false;
 const scroll=root.scrollTop||0,prior=document.activeElement;
 const back=el('button',{class:'club-key round-key film-back',type:'button','aria-label':'Close movie',onClick:()=>close(!movie&&id!=='snow')},icon('back'));
 const go=arrowButton(()=>close(!movie&&id!=='snow',!!startGame),startGame?'Play adventure':'Back to adventure',startGame?'Play':'Keep going');
 go.classList.add('film-go');
 const info=el('strong',{},movie?title:(index===10?'★':(index+1)+' / 10')+'   '+title);
 const toggle=el('button',{class:'club-key round-key film-toggle',type:'button','aria-label':'Pause movie',onClick:pauseOrPlay},'Ⅱ');
 const replay=el('button',{type:'button',class:'club-key round-key feature-replay','aria-label':'Replay movie',onClick:restart},'↶');
 const bar=el('div',{class:'cinema-bar'},back,toggle,info,go);
 const reel=car?el('span',{class:'car-reel','aria-hidden':'true'},...carStops.map(()=>el('i'))):null;
 if(reel)bar.append(reel);
 const layer=el('section',{role:'dialog','aria-modal':'true','aria-label':title,class:'caracas-screen player65'+(movie?' feature':'')},video,bar);
 const background=[...root.children].map(node=>[node,!!node.inert]);
 background.forEach(([node])=>{node.inert=true});
 root.classList.add('in-cinema');root.scrollTop=0;root.append(layer);
 audio.clearVoice();music.stop();
 function close(shown,proceed=false){
   if(!active)return;
   active=false;audio.clearVoice();video.pause();
   video.removeAttribute('src');video.load();
   layer.remove();root.classList.remove('in-cinema');
   background.forEach(([node,was])=>{node.inert=was});
   root.scrollTop=scroll;
   if(!ctx.alive())return;
   if(proceed){startGame();return}
   music.play('home');
   prior?.focus?.({preventScroll:true});
   finish(shown&&!quietScore);
 }
 function controls(paused){
   toggle.setAttribute('aria-label',paused?'Play movie':'Pause movie');
   toggle.textContent=paused?'▶':'Ⅱ';
 }
 let request=0;
 function play(){
   if(!active||failed)return;
   audio.clearVoice();go.classList.remove('show-guide');
   const turn=++request;
   try{video.play()?.catch(()=>{if(turn===request)blocked()})}catch{blocked()}
 }
 function pauseOrPlay(){
   if(!active||failed)return;
   if(ended){restart();return}
   if(video.paused)play();else{request++;video.pause();controls(true)}
 }
 function label(){
   if(!active||failed||!movie)return;
   if(car){
     info.textContent=title+'  ·  '+scene+' / 6  ·  '+(playlist?'3:00':'0:30');
     [...reel.children].forEach((tick,i)=>{
       tick.classList.toggle('past',i<scene-1);
       tick.classList.toggle('current',i===scene-1);
     });
   }else if(Number.isFinite(video.duration)){
     const n=Math.round(video.duration);
     info.textContent=title+'  ·  '+Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
   }
 }
 // Keep the iPad's original user-activated media element through all six
 // chapters. Its controls, audio settings and exit stay in place between cuts.
 function switchScene(next){
   scene=next;started=false;
   video.removeAttribute('poster');
   video.src=carChapter(scene);
   label();play();
 }
 function restart(){
   if(!active||failed)return;
   ended=false;toggle.hidden=false;replay.remove();layer.classList.remove('film-finished');
   if(playlist){switchScene(1);return}
   try{video.currentTime=0}catch{}
   play();
 }
 function blocked(){
   if(!active||failed||ended||!video.paused)return;
   if(!movie){close(false);return}
   controls(true);info.textContent='Tap ▶ to watch';
 }
 layer.addEventListener('keydown',e=>{if(e.key==='Escape')close(!movie&&id!=='snow')});
 video.addEventListener('loadedmetadata',label);
 video.addEventListener('click',pauseOrPlay);
 video.addEventListener('playing',()=>{
   if(!active||failed)return;
   started=true;ended=false;controls(false);toggle.hidden=false;label();
   replay.remove();layer.classList.remove('film-finished');
 });
 video.addEventListener('pause',()=>{if(active&&!ended&&video.paused)controls(true)});
 video.addEventListener('ended',()=>{
   if(!active||ended||failed)return;
   if(!movie){close(true);return}
   if(playlist){
     if(!started)return;
     if(scene<carStops.length){switchScene(scene+1);return}
   }
   ended=true;toggle.hidden=true;layer.classList.add('film-finished');
   bar.insertBefore(replay,info);pointArrow(go);go.focus?.({preventScroll:true});
 });
 video.addEventListener('error',()=>{
   if(!active||failed)return;
   if(!movie){close(false);return}
   failed=true;toggle.hidden=true;info.textContent='Film unavailable. Try the adventure.';
   pointArrow(go);
 });
 if(car)label();
 video.src=src;play();
 ctx.after(0,()=>{if(active)go.focus?.({preventScroll:true})});
 if(!movie)ctx.after(3200,()=>{if(!started)close(false)});
}

// On the family paths the spoken word, story line and cast are in the live voice
// queue. Keep picture playback independent so any iPad media failure is harmless.
const shots={
 "assets/screens/scene-saving-dada-opening.png": "savedada-01",
 "assets/screens/scene-savedada-beat-meadow.png": "savedada-02",
 "assets/screens/scene-savedada-beat-forest.png": "savedada-03",
 "assets/screens/scene-savedada-beat-beach.png": "savedada-04",
 "assets/screens/scene-savedada-beat-mountain.png": "savedada-05",
 "assets/screens/scene-savedada-beat-desert.png": "savedada-06",
 "assets/screens/scene-savedada-beat-grove.png": "savedada-07",
 "assets/screens/scene-saving-dada-glimpse.webp": "savedada-08",
 "assets/screens/scene-savedada-beat-cave.png": "savedada-09",
 "assets/screens/scene-savedada-beat-volcano.png": "savedada-10",
 "assets/screens/scene-savedada-beat-snowfield.png": "savedada-11",
 "assets/screens/scene-saving-dada-reunion.png": "savedada-12",
 "assets/screens/scene-saving-dada-ending.webp": "savedada-13",
 "assets/screens/scene-saving-mama-opening.webp": "savemama-01",
 "assets/screens/scene-savemama-beat-meadow.webp": "savemama-02",
 "assets/screens/scene-savemama-beat-forest.webp": "savemama-03",
 "assets/screens/scene-savemama-beat-beach.webp": "savemama-04",
 "assets/screens/scene-savemama-beat-mountain.webp": "savemama-05",
 "assets/screens/scene-savemama-beat-river.webp": "savemama-06",
 "assets/screens/scene-savemama-beat-desert.webp": "savemama-07",
 "assets/screens/scene-savemama-beat-snowfield.webp": "savemama-08",
 "assets/screens/scene-savemama-beat-volcano.webp": "savemama-09",
 "assets/screens/scene-saving-mama-glimpse.webp": "savemama-10",
 "assets/screens/scene-savemama-beat-twilight.webp": "savemama-11",
 "assets/screens/scene-savemama-beat-bridge.webp": "savemama-12",
 "assets/screens/scene-saving-mama-reunion.webp": "savemama-13",
 "assets/screens/scene-saving-mama-ending.webp": "savemama-14"
};
export const CHAPTER_SECONDS=20;
// Reviewed, genuine full-motion clips live in the isolated playtest folder.
const approvedMotion={
  'rainbow-01':{src:'playtest-f8c42/video/rainbow-01.mp4',seconds:15.041667},
  'wishstar-01':{src:'playtest-f8c42/video/wishstar-01.mp4',seconds:15.041667},
  'snow-01':{src:'playtest-f8c42/video/snow-01.mp4',seconds:15.041667},
  'savedada-13':{src:'playtest-f8c42/video/savedada-13.mp4',seconds:15.041667},
  'savemama-14':{src:'playtest-f8c42/video/savemama-14.mp4',seconds:15.041667},
  'caracas-04':{src:'playtest-f8c42/video/caracas-04.mp4',seconds:15.041667},
  'sea-01':{src:'playtest-f8c42/video/sea-01.mp4',seconds:15.041667}
};
export const hasAnimatedChapter=key=>Boolean(approvedMotion[key]);
export const savedadaEndingPoster='assets/screens/scene-saving-dada-ending.webp';
// Cutscenes use a gentle twenty-second camera move and drifting light. Existing
// approved video shots play first, then the original artwork carries the beat.
// A still image is never presented as newly generated character animation.
export function storyMotion(frame,ctx,painting,classes='story-motion',delay=0){
 const key=shots[painting]||painting;
 const approved=approvedMotion[key];
 const seconds=approved?.seconds||CHAPTER_SECONDS;
 const art=frame.querySelector('img');
 let timer=0,live=true,v=null,done=null,started=false,finished=false;
 const sparks=el('div',{class:'cinematic-dust','aria-hidden':'true'},...Array.from({length:9},(_,i)=>el('i',{style:{left:(8+i*10)+'%',top:(18+(i*29)%65)+'%',animationDelay:(-i*.7)+'s'}})));
 const clock=el('div',{class:'cinematic-clock','aria-hidden':'true'},el('i'));
 frame.classList.add('cinematic-frame');frame.style.setProperty('--cinema-time',seconds+'s');frame.append(sparks,clock);
 if((reviewed.has(key)||approved)&&!prefersReducedMotion()){
   v=el('video',{class:classes,'aria-hidden':'true',muted:true,playsInline:true,preload:'auto'});
   v.defaultMuted=true;v.muted=true;v.poster=art?.src||'';v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');
   v.addEventListener('playing',()=>{
     if(!live||!ctx.alive())return;
     v.classList.add('moving');
     if(approved&&!started&&!finished){
       started=true;clearTimeout(timer);
       frame.classList.remove('cinematic-playing');void frame.offsetWidth;frame.classList.add('cinematic-playing');
       timer=setTimeout(complete,seconds*1000+1200);
     }
   });
   v.addEventListener('ended',()=>{if(approved)complete();else v.classList.remove('moving')});
   v.addEventListener('error',()=>{v.classList.remove('moving');v.pause()});
   v.src=approved?.src||'video/'+key+'.mp4';frame.insertBefore(v,sparks);
 }
 function complete(){
   if(!live||finished)return;
   finished=true;clearTimeout(timer);frame.classList.remove('cinematic-playing');frame.classList.add('cinematic-complete');
   v?.pause();v?.classList.remove('moving');
   const cb=done;done=null;cb?.();
 }
 function restart(onDone=null){
   if(!live||!ctx.alive())return;
   done=onDone;started=false;finished=false;
   clearTimeout(timer);frame.classList.remove('cinematic-playing','cinematic-complete');void frame.offsetWidth;
   frame.classList.add('cinematic-playing');
   if(v&&!prefersReducedMotion()){try{v.currentTime=0;v.play()?.catch(()=>v.classList.remove('moving'))}catch{}}
   timer=setTimeout(complete,seconds*1000+(approved&&v?5000:0));
 }
 function stop(){if(!live)return;live=false;done=null;clearTimeout(timer);frame.classList.remove('cinematic-playing','cinematic-complete');if(v){v.pause();v.removeAttribute('src');v.load();v.remove()}sparks.remove();clock.remove()}
 if(delay!==null){if(delay)ctx.after(delay,restart);else restart()}
 return {restart,stop,seconds};
}

// A chapter is separate from the complete movie. All adventures can use this
// without a new video asset and the original full movies remain untouched.
export function showChapter(root,ctx,{id,index,poster,title,lines=[],cue,finish=()=>{}}){
 if(root.classList.contains('in-cinema'))return;
 let open=true,run=0,motion=null,cuePending=false;
 const prior=document.activeElement,hidden=[...root.children].map(n=>[n,!!n.inert]);
 const frame=el('div',{class:'chapter-picture'},el('img',{src:poster,alt:title,draggable:false}));
 const close=()=>{if(!open)return;open=false;run++;motion?.stop();audio.clearVoice();layer.remove();root.classList.remove('in-cinema');hidden.forEach(([n,was])=>n.inert=was);if(!ctx.alive())return;prior?.focus?.({preventScroll:true});finish(true)};
 const play=()=>{if(!open||!ctx.alive())return;const token=++run;cuePending=!!cue;audio.clearVoice();motion?.restart(()=>{if(open&&token===run)close()});audio.speakSequence(lines)};
 const skip=arrowButton(close,'Skip scene and continue');skip.classList.add('film-go');
 const replay=el('button',{class:'sunbtn film-back',type:'button','aria-label':'Replay',onClick:play},'↶');
 const bar=el('div',{class:'chapter-bar'},el('h2',{},title),el('div',{class:'chapter-actions'},replay,skip));
 const layer=el('section',{role:'dialog','aria-modal':'true','aria-label':title,class:'chapter-cinema'},frame,bar);
 hidden.forEach(([n])=>n.inert=true);root.classList.add('in-cinema');root.append(layer);
 layer.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 const key=id==='car'?'caracas':id;
 motion=storyMotion(frame,ctx,Number.isInteger(index)?key+'-'+String(index+1).padStart(2,'0'):poster,'story-motion chapter-video',null);
 // Use film time for the second cue so buffering and Replay keep the line in sync.
 const film=frame.querySelector('video');
 if(cue&&film){
   audio.preload(cue.url);
   film.addEventListener('timeupdate',()=>{
     if(!open||!cuePending||!ctx.alive()||film.currentTime<cue.at)return;
     cuePending=false;
     audio.speak(cue.url);
   });
 }
 play();
}
// A newly earned feather or star flies from its real map location into
// the progress meter. The marker count and the grant stay in story.js.
export function bankToken(root,arcId,zone,progress,ctx,marker){
 if(!progress||prefersReducedMotion())return;
 const spot=root.querySelector('.hotspot--'+zone);
 if(!spot)return;
 const box=root.getBoundingClientRect();
 const xy=node=>{const b=node.getBoundingClientRect();return [b.left+b.width/2-box.left,b.top+b.height/2-box.top]};
 const [x,y]=xy(spot),[tx,ty]=xy(progress);
 const trail=el('div',{class:'token-flight','aria-hidden':'true'},marker(true));
 if(!trail.animate)return;
 root.append(trail);
 const keys=Array.from({length:41},(_,i)=>{
   const t=i/40,u=t*t*(3-2*t);
   const cx=x+(tx-x)*u+Math.sin(2*Math.PI*t)*42, cy=y+(ty-y)*u-Math.sin(Math.PI*t)*60;
   return {transform:'translate('+cx+'px,'+cy+'px) rotate('+Math.sin(7*t)*32+'deg) scale('+(.55+1.25*Math.sin(Math.PI*t))+')',opacity:Math.min(1,10*(1-t))};
 });
 trail.animate(keys,{duration:1550,fill:'forwards'});
 ctx.after(1560,()=>trail.remove());
}

