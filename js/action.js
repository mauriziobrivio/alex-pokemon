// Scene effects share the same drawing functions in the game and render tests.
import {el, charImg, prefersReducedMotion} from './ui.js';
import {moveKind} from './discoveries.js';
const tau=2*Math.PI;
const unit=v=>Math.min(1,Math.max(0,v));
const arc=t=>4*t*(1-t);
const smooth=t=>t*t*(3-2*t);
const shade={bolt:'#ffcf2b',frost:'#91efff',wave:'#29caff',leaf:'#84e458',fire:'#ff7937',gust:'#d7ffff',star:'#ffd041'};
function dot(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
function star(c,x,y,r,color){
 c.beginPath();c.fillStyle=color;
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,b=i%2?r*.32:r;
  c.lineTo(x+Math.cos(a)*b,y+Math.sin(a)*b);
 }
 c.closePath();c.fill();
}
function stroke(c,pts,color,w){
 c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);
 c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.stroke();
}
export function shot(c,kind,t,from,to){
 const [x0,y0]=from,[x1,y1]=to;
 const distance=Math.max(1,Math.hypot(x1-x0,y1-y0));
 const s=Math.max(.56,Math.min(1.7,distance/480));
 const hue=shade[kind]||shade.star;
 const point=u=>[x0+(x1-x0)*u,y0+(y1-y0)*u-s*69*arc(u)];
 c.save();
 const p=unit(t/.61);
 if(t<.68){
   c.globalAlpha=unit((.68-t)*12);
   c.shadowColor=hue;c.shadowBlur=15*s;
   if(kind==='bolt'){
     const zig=Array.from({length:13},(_,i)=>{
       const [x,y]=point(p*i/12);
       return [x,y+(i&&i<12?(i%2?1:-1)*s*(10+12*Math.sin(i*5+t*22)):0)];
     });
     stroke(c,zig,hue,14*s);stroke(c,zig,'#fffed2',5*s);
   }else{
     for(let j=2;j>=0;j--){
       const pts=Array.from({length:16},(_,i)=>{
         const u=unit(p-.36+i*.024),[x,y]=point(u);
         return [x,y+(j-1)*s*14*Math.sin(i*Math.PI/15+u*5)];
       });
       stroke(c,pts,j===1?'#ffffdd':hue,(j===1?6:9)*s);
     }
   }
   for(let i=0;i<11;i++){
     const [x,y]=point(unit(p-.027*i)),r=s*(15-i*.96);
     c.save();c.translate(x,y+Math.sin(i*4+t*19)*i*s*1.6);c.rotate(i*2+t*9);
     if(kind==='leaf'||kind==='fire'||kind==='gust'){
       c.fillStyle=i%3?hue:'#fffa99';c.beginPath();c.moveTo(-r*.85,0);
       c.quadraticCurveTo(0,-r*1.4,r*1.6,0);c.quadraticCurveTo(0,r*1.3,-r*.85,0);c.fill();
       stroke(c,[[-r*.9,0],[r*.75,0]],'white',s*1.7);
     }else if(kind==='wave'){
       dot(c,0,0,r,hue);dot(c,-r*.32,-r*.35,r*.26,'white');
       c.lineWidth=s*1.8;c.strokeStyle='#edffff';c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
     }else star(c,0,0,r*1.4,i%2?hue:'#fff');
     c.restore();
   }
   const [x,y]=point(p);star(c,x,y,s*30,'#fff');
 }
 if(t>.53){
   const f=unit((t-.53)/.47);
   c.globalAlpha=1-f;c.shadowBlur=0;c.strokeStyle=hue;c.lineWidth=s*(10-8*f);
   c.beginPath();c.arc(x1,y1,s*(10+88*f),0,tau);c.stroke();
   for(let i=0;i<13;i++){
     const a=i*tau/13,r=s*(22+f*(80+(i%3)*18));
     star(c,x1+Math.cos(a)*r,y1+Math.sin(a)*r+f*f*35,s*(16-f*8),i%2?hue:'#fffbd1');
   }
 }
 c.restore();
}
export function attack(stage,pid,from,to,duration=660){
 if(prefersReducedMotion()||!window.requestAnimationFrame||!stage||!from||!to)return;
 const box=stage.getBoundingClientRect();
 const center=node=>{const b=node.getBoundingClientRect();return [b.left-box.left+b.width/2,b.top-box.top+b.height/2]};
 const a=center(from),b=center(to),kind=moveKind(pid);
 if(!box.width||!box.height)return;
 const layer=el('canvas',{class:'action-canvas','aria-hidden':'true',width:Math.ceil(box.width*1.5),height:Math.ceil(box.height*1.5)});
 const c=layer.getContext('2d');if(!c)return;
 c.scale(1.5,1.5);stage.append(layer);
 let start;
 function frame(now){
   if(!layer.isConnected||prefersReducedMotion()){layer.remove();return}
   start??=now;const t=(now-start)/duration;
   if(t>=1){layer.remove();return}
   c.clearRect(0,0,box.width,box.height);shot(c,kind,t,a,b);window.requestAnimationFrame(frame);
 }
 window.requestAnimationFrame(frame);
}
export const alexPath=pose=>'assets/characters/alex/alex-'+pose+'.png';
export function trainer(){
 const a=el('div',{class:'field-alex','aria-hidden':'true'},['ready','throwing','cheering'].map(p=>charImg(alexPath(p),'alex-'+p)));
 return a;
}
// Keep the ball in Alex's hand until release. A small lift and a descending
// parabolic flight lead to the wild friend's feet, then the light opens.
export function ballAt(t){
 const p=unit((t-.14)/.55);
 return {x:.292+.425*p,y:.557+.073*p-.30*arc(p),r:.035+.013*Math.sin(Math.PI*p),turn:tau*1.45*p};
}
export function throwFrame(c,t,w,h){
 if(t<.14||t>=1)return;
 c.save();
 const {x,y,r,turn}=ballAt(t),a=x*w,b=y*h;
 if(t<.69){
   for(let i=1;i<=9;i++){
     const pt=ballAt(Math.max(.14,t-i*.01));
     c.globalAlpha=(10-i)*.085;star(c,pt.x*w,pt.y*h,(11-i)*w*.0016,'#ffe072');
   }
   c.globalAlpha=1;c.translate(a,b);c.rotate(turn);c.scale(r*w,r*w);
   c.shadowColor='#ffe970';c.shadowBlur=18;dot(c,0,0,1,'#fff');c.shadowBlur=0;
   c.fillStyle='#ff4f39';c.beginPath();c.arc(0,0,1,Math.PI,tau);c.fill();
   c.strokeStyle='#2e2131';c.lineWidth=.09;c.beginPath();c.arc(0,0,1,0,tau);c.stroke();
   stroke(c,[[-1,0],[1,0]],'#2e2131',.15);dot(c,0,0,.33,'#2e2131');dot(c,0,0,.22,'#fff');
   dot(c,-.38,-.55,.14,'#ffbdb2');
 }else{
   const p=unit((t-.69)/.31);
   c.globalAlpha=1-p;
   c.lineWidth=w*(.014-.01*p);c.strokeStyle='#fff9bf';
   c.beginPath();c.arc(a,b,w*(.03+.12*p),0,tau);c.stroke();
   for(let i=0;i<14;i++){
     const theta=i*tau/14,radius=w*(.04+(.10+i%3*.033)*p);
     star(c,a+Math.cos(theta)*radius,b+Math.sin(theta)*radius,w*.018,i%2?'#ffcd26':'white');
   }
 }
 c.restore();
}
export function throwBall(meet,alex,friend,ctx){
 if(prefersReducedMotion()||!window.requestAnimationFrame){
   alex.classList.add('cheers');return;
 }
 const layer=el('canvas',{class:'action-canvas','aria-hidden':'true',width:990,height:660});
 const c=layer.getContext('2d');if(!c){alex.classList.add('cheers');return}
 meet.append(layer);alex.classList.add('throws');
 let start,landed=false;
 function frame(now){
   if(!ctx.alive()||!layer.isConnected||prefersReducedMotion()){
     alex.classList.remove('throws');alex.classList.add('cheers');layer.remove();return;
   }
   start??=now;const t=(now-start)/1010;
   c.clearRect(0,0,990,660);throwFrame(c,t,990,660);
   if(t>.24)alex.classList.remove('throws');
   if(t>=.69&&!landed){
     landed=true;alex.classList.add('cheers');friend.classList.add('welcomed');meet.classList.add('landed');
   }
   if(t>=1){layer.remove();return}
   window.requestAnimationFrame(frame);
 }
 window.requestAnimationFrame(frame);
}
export function mapWalk(map,from,to){
 if(!from||!to||prefersReducedMotion())return;
 const hero=charImg(alexPath('ready'),'trail-walker');
 map.append(hero);
 if(!hero.animate){hero.remove();return}
 const [x,y]=from,[u,v]=to;
 hero.style.left=u+'%';hero.style.top=v+'%';
 const path=Array.from({length:13},(_,i)=>{
   const f=i/12;
   return {left:x+(u-x)*smooth(f)+'%',top:y+(v-y)*smooth(f)-(i%2?3:0)+'%',transform:'translate(-50%,-88%) rotate('+(i%2?4:-4)+'deg)',opacity:i===12?0:1};
 });
 const animation=hero.animate(path,{duration:1120,easing:'ease-in-out'});
 animation.onfinish=animation.oncancel=()=>hero.remove();
}
// Scenery buttons, drawn in layers to stay crisp at iPad zoom levels.
export function landmark(id){
 const svg=art=>'<svg width="160" height="160" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" fill="none" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="80" cy="142" rx="66" ry="11" fill="#163351" opacity=".37"/>'+art+'</svg>';
 if(id==='snow')return svg('<rect x="69" y="106" width="22" height="38" rx="7" stroke="#573347" stroke-width="4" fill="#af6044"/>'+[2,1,0].map(i=>'<g transform="translate(80 '+(6+28*i)+') scale('+(.69+.19*i)+')"><path d="M-5 5Q0 -3 5 5L57 56Q65 78 24 72Q0 90 -24 72Q-65 78 -57 56Z" fill="#208e83" stroke="#193b5d" stroke-width="5"/><path d="M-6 4Q0 -4 6 4L54 53Q60 65 21 55Q4 76 -14 57Q-59 70 -53 52Z" stroke="#255d84" stroke-width="4" fill="#b3e4ff"/><path d="M-4 5Q0 -1 4 5L45 47Q28 52 18 43Q4 63 -13 45Q-31 56 -45 48Z" fill="#fffdf3"/></g>').join(''));
 if(id==='car')return svg([[50,92,34],[100,80,40],[129,112,25],[31,113,26],[77,111,36]].map(([x,y,r],i)=>'<g transform="translate('+x+' '+y+')"><circle r="'+r+'" stroke="#14493c" stroke-width="5" fill="'+(i%2?'#278450':'#4dad48')+'"/><path d="M-17 -6Q-10 -25 6 -19" stroke="#bce95b" stroke-width="10"/><path d="M-11 13Q-5 21 12 12" stroke="#23723f" stroke-width="5"/></g>').join('')+[[40,106],[100,65],[119,119],[76,116]].map(([x,y])=>'<g transform="translate('+x+' '+y+')"><path d="M0 -7C-6 -20 -19 -7 -9 0C-22 8 -6 18 0 8C8 18 20 7 9 0C20 -12 7 -16 0 -7" fill="#ff7c68" stroke="#942449" stroke-width="3"/><circle r="5" fill="#ffe475"/></g>').join(''));
 return svg('<path d="M44 120L8 85Q-1 67 19 63Q14 39 40 42Q43 24 65 31Q80 13 95 31Q117 25 120 42Q147 39 141 63Q162 67 152 85L116 120Q134 158 80 136Q26 158 44 120Z" fill="#ff996c" stroke="#89375b" stroke-width="5"/><path d="M17 79Q20 59 32 69Q23 50 45 53Q53 36 67 46Q80 30 93 46Q107 36 115 53Q137 50 128 69Q140 59 143 79L80 126Z" fill="#ffda92"/><path d="M24 70L66 118M45 51L73 111M80 42V115M115 51L87 111M136 70L94 118" stroke="#e97168" stroke-width="7"/><path d="M18 82L58 122M53 51L69 90M88 46L86 80M129 56L107 88" stroke="#fff9cd" stroke-width="5"/><circle cx="80" cy="119" r="18" stroke="#aa4270" stroke-width="4" fill="#f3daff"/><circle cx="74" cy="113" r="7" fill="white"/>');
}
