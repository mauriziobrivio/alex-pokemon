import {el, prefersReducedMotion} from './ui.js';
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
export function showFilm(root,ctx,{id,index,poster=posterFor(id),title=programs[id][0],finish=()=>{},startGame,branch}){
 const src=filmSource(id,index,branch);
 if(!src){finish(false);return}
 const movie=index==null;
 if(root.classList.contains?.('in-cinema'))return;
 if(!movie&&prefersReducedMotion()){finish(false);return}
 const video=el('video',{class:'caracas-film',playsInline:true,controls:movie,poster,preload:'auto','aria-label':title});
 if(typeof video.play!=='function'){finish(false);return}
 video.setAttribute('playsinline','');
 video.setAttribute('webkit-playsinline','');
 video.disablePictureInPicture=true;
 video.muted=audio.isMuted();
 const settings=getSettings();
 const quietScore=!movie&&(settings.musicMuted||settings.music===0);
 if(quietScore)video.muted=true;
 if(typeof settings.volume==='number')video.volume=settings.volume;
 const button=(name,action,label)=>el('button',{class:'sunbtn film-'+name,type:'button',onClick:action},label);
 let active=true,started=false;
 const scroll=root.scrollTop||0;
 const prior=document.activeElement;
 const back=button('back',()=>close(!movie&&id!=='snow'),movie?'← Back':'Skip ›');
 const bar=el('div',{class:'cinema-bar'},back,
   el('strong',{},movie?title:(index===10?'★':(index+1)+' / 10')+'   '+title));
 if(movie&&startGame)bar.append(button('go',()=>close(false,true),'Play adventure ›'));
 const layer=el('section',{role:'dialog','aria-modal':'true','aria-label':title,class:'caracas-screen'+(movie?' feature':'')},video,bar);
 const background=[...root.children].map(node=>[node,!!node.inert]);
 background.forEach(([node])=>{node.inert=true});
 root.classList.add('in-cinema');root.scrollTop=0;root.append(layer);
 audio.clearVoice();music.stop();
 function close(shown,go=false){
   if(!active)return;
   active=false;
   video.pause();
   video.removeAttribute('src');video.load();
   layer.remove();root.classList.remove('in-cinema');
   background.forEach(([node,was])=>{node.inert=was});
   root.scrollTop=scroll;
   if(!ctx.alive())return;
   if(go){startGame();return}
   music.play('home');
   prior?.focus?.({preventScroll:true});
   finish(shown&&!quietScore);
 }
 layer.addEventListener('keydown',e=>{if(e.key==='Escape')close(!movie&&id!=='snow')});
 if(movie)video.addEventListener('loadedmetadata',()=>{
   if(!active||!Number.isFinite(video.duration))return;
   const n=Math.round(video.duration);
   bar.querySelector('strong').textContent=title+'  ·  '+Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 });
 const replay=movie?el('button',{
   type:'button',class:'club-key gold-go feature-replay','aria-label':'Replay movie',
   onClick:()=>{if(active){video.currentTime=0;play()}}
 },'↶ Replay'):null;
 video.addEventListener('playing',()=>{started=true;replay?.remove()});
 video.addEventListener('ended',()=>{
   if(!movie){close(true);return}
   if(active&&replay)layer.append(replay);
 });
 video.addEventListener('error',()=>{
   if(!active)return;
   if(!movie){close(false);return}
   bar.querySelector('strong').textContent='Film unavailable. Try the adventure.';
 });
 const blocked=()=>{
   if(!active)return;
   if(!movie)close(false);
   else bar.querySelector('strong').textContent='Tap ▶ to watch';
 };
 video.src=src;
 // Start in the tap that opened the scene, without waiting on a fetch.
 function play(){try{video.play()?.catch(blocked)}catch{blocked()}}
 play();
 if(!active)return;
 if(!movie){
   ctx.after(3200,()=>{if(!started)close(false)});
   ctx.after(id==='car'?8800:15500,()=>close(false));
 }
 ctx.after(0,()=>{if(active)back.focus?.({preventScroll:true})});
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
 const skip=el('button',{class:'sunbtn film-go',type:'button',onClick:close},'Skip ›');
 const replay=el('button',{class:'sunbtn film-back',type:'button',onClick:play},'↶ Replay');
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

