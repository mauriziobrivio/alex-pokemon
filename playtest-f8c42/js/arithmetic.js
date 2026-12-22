// Each entry is one narrated stop. The last painting in each book is the finale.
// Painting, caption, counting token, local species, first operation.
import {read,write} from './storage.js';
import {getPokedex} from './game.js';
export const adventures={
 snow:{title:'Find Santa!',place:'Christmas',team:[25,4,393],pages:[
  [1,'The lost bell','bell',225,'+'],
  [5,'Ring the tower bell','bell',433,'-'],
  [6,'Tracks in the snow','star',220,'-'],
  [7,'Build the star compass','star',436,'+'],
  [8,'Lower the bridge','bell',234,'+'],
  [2,'The secret tunnel','bell',361,'-'],
  [9,'A tune in the ice','note',363,'+'],
  [10,'Clear the star door','star',459,'-'],
  [11,'Free the runner','star',215,'-'],
  [3,'Pull the sleigh!','star',427,'+'],
  [4,'Christmas is saved!']]},
 car:{title:'Lelo & Lela',place:'Caracas',team:[1,441,133],pages:[
  [1,'A macaw brings a letter','feather',441,'+'],
  [5,'Through the plaza','feather',16,'-'],
  [6,'Light the signal','star',179,'+'],
  [2,'Up El Ávila','feather',276,'-'],
  [7,'Catch the letter!','feather',187,'-'],
  [8,'The cloud forest','feather',252,'+'],
  [9,'Together at the lookout','feather',152,'+'],
  [10,'Ride down to the city','feather',190,'-'],
  [11,'Lelo’s basket','arepa',357,'-'],
  [3,'Arepas for everyone','arepa',387,'+'],
  [4,'A hug in Caracas']]},
 sea:{title:'The missing song',place:'Cap Cana',team:[7,131,393],pages:[
  [1,'The singing shell','note',418,'+'],
  [5,'Follow the shells','note',90,'-'],
  [2,'Pop the bubbles','bubble',183,'-'],
  [6,'The humming fountain','bubble',54,'+'],
  [7,'Through the mangroves','bubble',116,'-'],
  [8,'Ring the marina bell','bell',170,'+'],
  [9,'Dig out the music box','note',120,'-'],
  [10,'Play with the band','note',456,'+'],
  [11,'Guide the song home','note',458,'-'],
  [3,'Sing with the waves','note',258,'+'],
  [4,'The whole bay sings!']]}
};
export const artPath=(id,n)=>'assets/screens/trip-'+id+adventures[id].pages[n][0]+'.webp';
export const stages=[5,10,15,20];
export function question(a,b,limit=10){
 const total=a+b;
 if(![a,b,limit].every(Number.isInteger)||a<1||b===0||total<0||Math.max(a,total)>limit||limit>20)
   throw RangeError('Outside the current number range');
 return {a,b,total,limit,op:b<0?'minus':'plus'};
}

// Full ordered facts. Include zero as an answer to taking all away.
// Put every fact once in a loop, interleaving easier and harder facts.
export function facts(limit,op){
 const bank=[];
 for(let a=1;a<=limit;a++){
   for(let b=1;b<=(op==='plus'?limit-a:a);b++){
     const q=question(a,op==='plus'?b:-b,limit);
     if(limit<=10||Math.max(a,q.total)>limit-5)bank.push(q);
   }
 }
 return bank;
}
function shuffle(items,seed){
 const a=items.slice();
 let x=(seed+14973)>>>0;
 for(let i=a.length-1;i>0;i--){
   x=(Math.imul(x,1664525)+1013904223)>>>0;
   const j=x%(i+1);
   [a[i],a[j]]=[a[j],a[i]];
 }
 return a;
}
function lead(deck,index,a,b){
 const pos=deck.findIndex(q=>q.a===a&&q.b===b);
 if(pos>=0)[deck[index],deck[pos]]=[deck[pos],deck[index]];
}
export function example(limit,op,turn){
 const bank=facts(limit,op),cycle=Math.floor(turn/bank.length);
 const deck=shuffle(bank,limit*97+cycle+(op==='plus'?23:0));
 if(cycle===0&&limit===10){
   if(op==='minus'){lead(deck,0,6,-3);lead(deck,1,10,-2);lead(deck,2,5,-2)}
   else {lead(deck,0,2,8);lead(deck,1,3,2)}
 }
 return deck[turn%deck.length];
}
// One problem using the clue, then a group arriving and a group leaving.
// The first pass of the three routes uses 90 distinct ordered facts.
export function problems(id,lap=0){
 const plus=shuffle(facts(10,'plus'),337+lap*1109);
 const minus=shuffle(facts(10,'minus'),741+lap*1123);
 if(lap===0){
   for(const [i,a,b] of [[0,3,2],[1,2,8],[15,4,2],[30,1,3]])lead(plus,i,a,b);
   for(const [i,a,b] of [[0,6,-3],[1,5,-2],[2,10,-2]])lead(minus,i,a,b);
 }
 const start=Object.keys(adventures).indexOf(id)*15;
 let p=start,m=start;
 const out=[];
 for(const [i,page] of adventures[id].pages.slice(0,10).entries()){
   const plusFirst=page[4]==='+';
   const clues=plusFirst?plus[p++]:minus[m++];
   const join=plus[p++],leave=minus[m++];
   out.push(clues,...(i%2?[leave,join]:[join,leave]));
 }
 return out;
}
const key=q=>'sums.'+q.limit+'.'+q.op;
export const historyFor=q=>read(key(q),[]);
export function recordAttempt(q,correct,helped,day=new Date().toLocaleDateString('sv-SE')){
 const h=historyFor(q);
 h.push({day,pair:q.a+','+q.b,ok:!!correct&&!helped,helped:!!helped});
 write(key(q),h.slice(-10));
}
export function steady(limit,op){
 const h=historyFor({limit,op}).slice(-6),good=h.filter(x=>x.ok);
 return h.length===6&&good.length>=5&&new Set(good.map(x=>x.day)).size>=2&&new Set(good.map(x=>x.pair)).size>=4;
}
export function unlocked(){
 return read('sumRange',10);
}
export function promote(limit){
 if(limit===unlocked()&&limit<20&&steady(limit,'plus')&&steady(limit,'minus')){
   write('sumRange',limit+5);
   return true;
 }
 return false;
}

export const helperOptions=id=>[...new Set([...adventures[id].team,...Object.keys(getPokedex()).map(Number)])];
export const helper=id=>{const v=read('guest.'+id,null);return helperOptions(id).includes(v)?v:null};
export const journey=id=>read('route.'+id,{step:0,lap:0});
export const completed=id=>Math.floor(journey(id).step/3);
export const chapterCount=10;
export const nextPractice=(level,op)=>read('turn.'+level+'.'+op,0);
export const progressKey=(level,op)=>'turn.'+level+'.'+op;
export function choices(q,seed){
 const nums=new Set([q.total]);
 for(const d of [1,-1,2,-2])if(nums.size<3&&q.total+d>=0&&q.total+d<=q.limit)nums.add(q.total+d);
 const values=[...nums].sort((a,b)=>a-b);
 const pos=(seed+q.a+Math.abs(q.b))%3;
 return values.slice(pos).concat(values.slice(0,pos));
}
