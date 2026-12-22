// Each spot has a story friend and two optional finds. On replay keep the
// story friend and deal a new, stable selection across all three regions.
import {ROSTER,LEGENDARY_IDS,STARTER_IDS,pokemonById} from './data.js';
import {journey,adventures} from './arithmetic.js';
import {getPokedex,recordCatch} from './game.js';
import {read,write} from './storage.js';
import {award} from './rewards.js';
export const hidden={
 snow:[175,238,163,164,221,473,81,311,86,87,362,478,364,365,460,471,461,448,395,149],
 car:[177,178,396,397,180,405,333,334,188,189,253,286,154,267,56,214,287,352,389,416],
 sea:[98,222,91,366,184,194,55,60,117,230,171,279,121,370,457,318,226,320,260,350]
};
const reserved=new Set([...LEGENDARY_IDS,...STARTER_IDS,...Object.values(adventures).flatMap(a=>[...a.team,...a.pages.slice(0,10).map(p=>p[3])])]);
const first=new Set(Object.values(hidden).flat());
export const battleStops=[3,6,9];
export function deck(lap=0){
 if(!lap)return hidden;
 const used=new Set([...reserved,...first]);
 const pools={snow:['ice','steel','rock','electric','normal','fire'],car:['grass','bug','flying','poison','ground'],sea:['water']};
 const out={};
 for(const place of ['sea','car','snow']){
   const eligible=ROSTER.filter(p=>p.zones.length&&!used.has(p.id)&&p.types.some(t=>pools[place].includes(t)));
   const start=((lap-1)*20)%eligible.length;
   out[place]=Array.from({length:20},(_,i)=>eligible[(start+i)%eligible.length].id);
   out[place].forEach(id=>used.add(id));
 }
 return out;
}
export function spots(id,lap){
 const game=read('scouts.'+id);
 return game?.lap===lap?game.found:[];
}
export const packKey=(id,lap,n)=>'route-'+id+'-'+n+(lap?'-run'+lap:'');
export function grantStop(id,lap,n){
 const key=packKey(id,lap,n);
 let added=Number(award(key));
 if(battleStops.includes(n))added+=Number(award(key+'-duel'));
 if(n===10)added+=Number(award(key+'-finish'));
 return added;
}
// The previous preview awarded just the five even-numbered stops. Reuse
// those same keys so opening an older route only adds missing milestones.
export function reconcile(id,state){
 const completed=Math.floor(state.step/3);
 for(let n=1;n<=completed;n++)grantStop(id,state.lap,n);
 if(spots(id,state.lap).length===20)award(packKey(id,state.lap,'scouts'));
}
export function discover(id,lap,slot){
 const current=journey(id);
 if(current.lap!==lap||!Number.isInteger(slot)||slot<0||slot>=20||Math.floor(slot/2)>=Math.floor(current.step/3))return null;
 const found=spots(id,lap);
 if(found.includes(slot))return null;
 const pid=deck(lap)[id][slot];
 const fresh=!getPokedex()[pid];
 if(fresh)recordCatch(pid);
 found.push(slot);write('scouts.'+id,{lap,found});
 const bonus=found.length===20&&award(packKey(id,lap,'scouts'));
 return {pid,fresh,bonus};
}
export function moveKind(id){
 const types=pokemonById(id)?.types||[];
 if(types.includes('electric'))return 'bolt';
 if(types.includes('ice'))return 'frost';
 if(types.includes('water'))return 'wave';
 if(types.includes('grass')||types.includes('bug'))return 'leaf';
 if(types.includes('fire'))return 'fire';
 if(types.includes('flying'))return 'gust';
 return 'star';
}
