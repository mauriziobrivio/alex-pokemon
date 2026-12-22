// Preview only. No persistent browser storage, restore points, or production saves.
export const tripTrial=true;
export const rehearsal=true;
const sandbox=new Map();
const seed={starter:25,companion:25,pokedex:{1:1,4:1,25:1},packs:{waiting:1,opened:0,cursor:0,hand:[],fresh:[],wins:0,rewards:[]}};
for(const [k,v] of Object.entries(seed))sandbox.set(k,JSON.stringify(v));
export function read(k,fallback){try{const v=sandbox.get(k);return v==null?fallback:JSON.parse(v)}catch{return fallback}}
export function write(k,v){sandbox.set(k,JSON.stringify(v));return true}
export function remove(k){sandbox.delete(k)}
export function clearAll(){sandbox.clear()}
export const pending=()=>0;
export function snapshot(){return {app:'dada',version:1,values:Object.fromEntries([...sandbox].map(([k,v])=>[k,JSON.parse(v)]))}}
export function restore(){throw Error('Restoring saves is disabled in this practice build.')}
export function tools(panel){const box=document.createElement('section');box.className='backup';
 const note=document.createElement('p');note.textContent='Practice only. Your main game and save are not accessed. Reloading starts a new practice session.';
 const b=document.createElement('button');b.type='button';b.textContent='Restart practice';b.onclick=()=>location.reload();box.append(note,b);panel.prepend(box);}
