// Runtime animation for the project’s 475px transparent sprites. The DOM
// image remains available for alt text, reduced motion and decode failures.
import {prefersReducedMotion} from './ui.js';

const TAU=Math.PI*2;
const clamp=t=>Math.max(0,Math.min(t,1));
const arc=t=>4*clamp(t)*(1-clamp(t));
const joint=(x,y,angle,part,points)=>({x,y,angle,part,points});
// Polygons isolate extremities. The inner edge of each joint is covered by
// the stationary body. Coordinates use the original game artwork.
const rigs={
 25:[joint(93,285,.39,'wave',[7,261,40,246,66,249,87,261,104,289,107,317,5,331]),
     joint(307,332,.15,'tail',[319,360,315,329,309,310,284,279,273,199,376,59,465,52,471,377,332,384]),
     joint(208,151,.14,'ear',[189,138,248,82,364,63,375,116,304,168,230,173,211,162])],
 4:[joint(99,244,.66,'wave',[10,209,59,208,92,217,106,237,99,266,97,278,23,299]),
    joint(287,248,-.43,'wave',[277,221,284,186,337,188,340,289,289,280,280,254]),
    joint(390,286,.16,'flame',[325,19,474,12,460,310,388,295,333,290])],
 1:[joint(303,118,.04,'leaf',[172,121,155,40,278,0,434,0,461,56,436,153,376,150,322,118,264,117,220,131])],
 7:[joint(110,229,.48,'wave',[4,156,78,162,117,184,114,224,109,265,54,285,4,272]),
    joint(307,379,-.16,'tail',[300,364,383,260,466,276,473,463,328,450,304,412])],
 133:[joint(272,292,.16,'tail',[284,324,268,292,253,254,272,228,324,204,367,186,401,144,431,125,459,353,310,352]),
      joint(233,177,.17,'ear',[224,159,275,115,403,84,402,149,371,166,337,182,302,197,269,211,230,206])],
 441:[joint(270,343,.19,'tail',[253,349,280,333,330,271,437,218,460,295,399,340,300,374,284,360,264,354]),
      joint(224,143,.10,'ear',[191,109,263,8,312,11,367,186,304,230,298,186,256,158,242,142,214,162])],
 393:[joint(158,263,.38,'wave',[79,216,120,204,151,226,168,250,159,282,133,306,96,301,72,270])],
 131:[joint(137,364,.20,'wave',[8,326,106,309,139,337,161,361,148,404,76,447,9,465])]
};
export const rigged=Object.keys(rigs).map(Number);
function outline(c,p){
 c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();
}
function drawParts(c,img,id,phase,beat,mode){
 const parts=rigs[id]||[];
 if(!parts.length){c.drawImage(img,0,0,475,475);return}
 // Move only the extremities. A small circular patch at the pivot keeps the
 // socket covered during wider waves. Use an even-odd mask for the body.
 for(const {x,y,angle,part,points} of parts){
   const wide=part==='wave',sign=part==='tail'||part==='ear'?-1:1;
   let a=wide?Math.pow(Math.sin(phase*TAU),2):Math.sin(phase*TAU*1.6)*beat;
   if(wide&&mode!=='wave')a=beat*.76;
   if(part==='flame')a=beat*Math.sin(phase*TAU*3);
   c.save();c.translate(x,y);c.rotate(sign*angle*a);c.translate(-x,-y);
   c.beginPath();outline(c,points);c.clip();c.drawImage(img,0,0,475,475);c.restore();
 }
 c.save();c.beginPath();c.rect(-5,-5,485,485);
 for(const p of parts)outline(c,p.points);
 c.clip('evenodd');c.drawImage(img,0,0,475,475);c.restore();
 for(const p of parts){
   c.save();c.beginPath();c.arc(p.x,p.y,p.part==='wave'?(id===25?30:36):p.part==='leaf'?110:p.part==='ear'?36:43,0,TAU);c.clip();c.drawImage(img,0,0,475,475);c.restore();
 }
}
function rays(c,id,f){
 const pal={25:'#ffe461',4:'#ff9f3c',1:'#aff872',7:'#70edff',133:'#ffcf98',441:'#ef8aa2',393:'#8bdcff',131:'#a3ecff'};
 c.save();c.globalAlpha=Math.sin(f*Math.PI);c.strokeStyle=pal[id]||'#fff3a7';c.lineCap='round';c.lineWidth=8;
 for(let j=0;j<7;j++){
   const a=Math.PI*(1.09+j*.137),r=200+52*f;
   c.beginPath();c.moveTo(238+r*Math.cos(a),228+r*Math.sin(a));
   c.lineTo(238+(r+28)*Math.cos(a),228+(r+28)*Math.sin(a));c.stroke();
 }
 c.restore();
}
// The baseline is the ground under the feet. Timing uses a ballistic arc.
export function drawAction(c,img,id,mode,t,size=475){
 t=clamp(t);const beat=Math.sin(t*Math.PI),takeoff=clamp((t-.12)/.68);
 const air=mode==='jump'||mode==='cheer'||mode==='strike'?arc(takeoff):0;
 const angle=mode==='wave'?-.085*Math.sin(2*TAU*t):mode==='strike'?-.16*beat:mode==='nod'?.11*beat:.075*Math.sin(TAU*t)*beat;
 const bow=mode==='nod'?18*beat:0;
 c.save();c.scale(size/475,size/475);
 if(mode==='cheer'||mode==='strike')rays(c,id,t);
 c.translate(237.5,435-air*(mode==='strike'?34:65)+bow);
 c.rotate(angle);c.translate(-237.5,-435);
 drawParts(c,img,id,t,beat,mode);c.restore();
}
export function decorate(c,place,time,w,h,charge=0){
 c.save();c.clearRect(0,0,w,h);
 if(place==='snow'){
   for(let i=0;i<22;i++){
     const x=((.03+i*.618+Math.sin(time*1.35+i)*.04+1)%1)*w;
     const y=((time*(.075+.013*(i%4))+i*.386)%1)*h;
     c.globalAlpha=.52+.28*Math.sin(i+time);
     c.fillStyle='#fff';c.beginPath();c.arc(x,y,h*(.003+.0017*(i%4)),0,TAU);c.fill();
   }
 }else if(place==='sea'){
   for(let i=0;i<10;i++){
     const p=(time*(.14+.02*(i%3))+i*.32)%1;
     const x=(i%2?.84:.08)*w+Math.sin(i+time*1.6)*w*.04+i%4*w*.022;
     const y=h*(1.14-p*1.32),r=h*(.011+(i%4)*.009);
     c.globalAlpha=.76*Math.sin(p*Math.PI);c.fillStyle='#8de8ffc4';c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
     c.strokeStyle='white';c.lineWidth=Math.max(1,w*.002);c.stroke();
     c.beginPath();c.arc(x,y,r*.67,3.54,4.76);c.stroke();
   }
 }else if(place==='car'){
   for(let i=0;i<3;i++){
     const p=(i/3+time*.105)%1;
     c.save();c.globalAlpha=.9*Math.sin(p*Math.PI);
     c.translate(w*(i===1?.83:.13)+w*.07*Math.sin(p*10+i),h*(1.26*p-.13));
     c.rotate(.28+.56*Math.sin(10*p));c.scale(w/850,w/850);
     c.fillStyle=['#ed3a34','#0489cd','#ffc032'][i];
     c.beginPath();c.moveTo(-10,22);c.bezierCurveTo(-15,6,-6,-12,13,-23);c.quadraticCurveTo(16,-12,9,-3);
     c.lineTo(5,-1);c.lineTo(10,-1);c.quadraticCurveTo(5,15,-10,22);c.fill();
     c.strokeStyle='#fff0c1';c.lineWidth=1.6;c.beginPath();c.moveTo(-13,27);c.lineTo(8,-13);c.stroke();c.restore();
   }
 }
 if(charge>0&&charge<1){
   c.globalAlpha=Math.sin(Math.PI*charge);
   const x=w*(.21+.62*charge),y=h*(.74-.21*arc(charge)),r=w*.084;
   const glow=c.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,'#fff');glow.addColorStop(.24,'#fffac4');glow.addColorStop(1,'#ffb53500');
   c.fillStyle=glow;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
 }
 c.restore();
}
const actions=new WeakMap();
export function reactPose(wrap,id,mode='wave'){
 if(!wrap||prefersReducedMotion()||!window.requestAnimationFrame)return;
 const sprite=wrap.classList.contains('sprite')?wrap:wrap.querySelector('.sprite');
 const img=sprite?.querySelector('img');
 if(!img||!img.complete||!img.naturalWidth||sprite.classList.contains('sprite--silhouette'))return;
 actions.get(sprite)?.();
 const layer=document.createElement('canvas');layer.width=layer.height=665;
 layer.setAttribute('aria-hidden','true');layer.className='pose-frame';
 const c=layer.getContext('2d');if(!c)return;
 const cleanup=()=>{layer.remove();sprite.classList.remove('posing');actions.delete(sprite)};
 const key=()=>{if(actions.get(sprite)===stop)cleanup()};
 let raf=0,last=-100,first;
 const stop=()=>{window.cancelAnimationFrame(raf);cleanup()};
 const frame=now=>{
   if(!sprite.isConnected||prefersReducedMotion())return key();
   first??=now;const t=Math.max(0,now-first)/(mode==='wave'?970:mode==='nod'?470:720);
   if(t>=1)return key();
   if(now-last>30){
     last=now;c.clearRect(0,0,665,665);
     c.save();c.translate(95,95);
     try{drawAction(c,img,id,mode,t,475)}catch{key();return}finally{c.restore()}
   }
   raf=window.requestAnimationFrame(frame);
 };
 actions.set(sprite,stop);sprite.append(layer);sprite.classList.add('posing');
 frame(performance.now());
}
export function atmosphere(node,id){
 if(!node||!id||prefersReducedMotion()||!window.requestAnimationFrame)return ()=>{};
 const layer=document.createElement('canvas');
 layer.className='scene-air';layer.setAttribute('aria-hidden','true');layer.width=750;layer.height=500;
 const c=layer.getContext('2d');if(!c)return ()=>{};
 node.append(layer);
 let start,last=-100,charge=-2000;
 function step(now){
   if(!layer.isConnected)return;
   if(prefersReducedMotion()){layer.remove();return}
   start??=now;
   if(now-last>=40&&!document.hidden){
     last=now;decorate(c,id,(now-start)/1000,750,500,(now-charge)/410);
   }
   window.requestAnimationFrame(step);
 }
 window.requestAnimationFrame(step);
 return ()=>{charge=performance.now()};
}
