import {read,write} from './storage.js';
import {ROSTER,LEGENDARY_IDS} from './data.js';
import {getPokedex,recordCatch,markFoil} from './game.js';
export const packs=()=>read('packs',{waiting:1,opened:0,cursor:0,hand:[],fresh:[],wins:0,rewards:[]});
export function award(key){
 const state=packs();
 if(state.rewards.includes(key))return false;
 if(key.startsWith('win-')){if(key!=='win-'+state.wins)return false;state.wins++}
 else state.rewards.push(key);
 state.waiting++;write('packs',state);return true;
}
export function bridgeCheck(count,target){return count===target?'win':count===target-1?'up-one':count===target+1?'down-one':'check'}
export function draw(state,dex){
 const choices=ROSTER.filter(p=>p.zones.length&&!LEGENDARY_IDS.has(p.id));
 const pick=(n)=>choices[(state.opened*3+n)*137%choices.length].id;
 const ordered=Array.from(choices,(_,index)=>pick(index));
 return [...new Set([...ordered.filter(id=>!dex[id]),...ordered])].slice(0,3)
}
export function openReward(){
 let state=packs();if(state.hand.length||!state.waiting)return state;
 const dex=getPokedex();
 state.hand=draw(state,dex);state.cursor=0;state.fresh=state.hand.filter(id=>!dex[id]);
 state.waiting--;state.opened++;
 write('packs',state);return state;
}
export function turnCard(index){
 const state=packs();
 if(state.cursor!==index||!state.hand[index])return state;
 const id=state.hand[index];
 if(!getPokedex()[id])recordCatch(id);
 else if(!state.fresh.includes(id))markFoil(id);
 state.cursor++;write('packs',state);return state;
}
export function putAway(){
 const state=packs();if(state.cursor!==3)return;
 state.latest=state.hand.slice();state.hand=[];state.fresh=[];state.cursor=0;write('packs',state);
}
