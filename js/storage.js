// Start this edition in its own save slot. Leave all earlier v1 progress untouched.
// Practice links run in memory and never open or write either saved game.
const trial=typeof location!=='undefined'&&['https:','http:'].includes(location.protocol)&&new URLSearchParams(location.search).get('trial');
export const tripTrial=trial==='family';
export const rehearsal=trial==='bridge'||tripTrial;
const sandbox=new Map();
const prefix='dada.v2.', shadow=new Map();
if(rehearsal){
 const sample={starter:25,companion:25,pokedex:{1:1,4:1,25:1},lastArc:'savemama',mamaPath:'river',questTeamMama:[25,4,1],savedMamaOpened:true,savedMamaMid:true,savemamaQuestReady:true,mamaSteps:['meadow','forest','beach','fork','desert','snowfield','volcano','grove'],packs:{waiting:0,opened:0,cursor:0,hand:[],fresh:[],wins:0,rewards:[]}};
 if(tripTrial){
   for(const k of Object.keys(sample))if(!['starter','companion','pokedex','packs'].includes(k))delete sample[k];
 }
 for(const [k,v] of Object.entries(sample))sandbox.set(k,JSON.stringify(v))
}
export function read(k,fallback){
  try{const v=rehearsal?sandbox.get(k):shadow.has(k)?shadow.get(k):localStorage.getItem(prefix+k);
    return v==null?fallback:JSON.parse(v);
  }catch{return fallback}
}
function warn(){
  if(typeof document==='undefined'||!document.body||document.querySelector('.save-warning'))return;
  const b=document.createElement('button');b.className='save-warning';b.textContent='Grown-ups · Save paused. Tap to retry';
  b.onclick=()=>{for(const [k,v] of [...shadow])if(v==null)remove(k);else write(k,JSON.parse(v));if(!shadow.size)b.remove()};
  document.body.append(b);
}
export function write(k,v){
  const raw=JSON.stringify(v);
  if(rehearsal){sandbox.set(k,raw);return true}
  try{localStorage.setItem(prefix+k,raw);shadow.delete(k);return true}
  catch{shadow.set(k,raw);warn();return false}
}
export function remove(k){if(rehearsal){sandbox.delete(k);return}try{localStorage.removeItem(prefix+k);shadow.delete(k)}catch{shadow.set(k,null);warn()}}
export function clearAll(){if(rehearsal){sandbox.clear();return}for(const k of Object.keys(localStorage))if(k.startsWith(prefix))remove(k.slice(prefix.length));shadow.clear();localStorage.removeItem('dada.restore.v2.previous')}
export const pending=()=>shadow.size;
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const all=(v,test)=>Array.isArray(v)&&v.every(test);
const int=v=>Number.isSafeInteger(v)&&v>=0;
const id=x=>int(x)&&x>0&&x<=493;
const simple=s=>typeof s==='string'&&/^[a-zA-Z0-9._-]{1,60}$/.test(s);
const sticker=s=>typeof s==='string'&&/^assets\/stickers\/st-[a-z0-9-]+\.png$/.test(s);
const flags='anyEvolved firstReadDone finaleSeen jirachiSeen savedDadaSeen savedDadaOpened savedDadaMid savedMamaSeen savedMamaOpened savedMamaMid savedadaQuestReady savemamaQuestReady'.split(' ');
const arrays='feathers wishStars dadaWords mamaSteps words wordsRead confirmedRead creditedSounds'.split(' ');
function item(o){return isObj(o)&&[o.x,o.y].every(n=>Number.isFinite(n)&&n>=0&&n<=100)&&
 (o.t==='p'?id(o.r):o.t==='r'?simple(o.r):o.t==='s'&&sticker(o.r))}
function valid(k,v){
 if(/^scouts\.(snow|car|sea)$/.test(k))return isObj(v)&&int(v.lap)&&all(v.found,i=>int(i)&&i<20)&&v.found.length<=20&&new Set(v.found).size===v.found.length;
 if(/^route\.(snow|car|sea)$/.test(k))return isObj(v)&&int(v.step)&&v.step<=30&&int(v.lap)&&
   (!('help' in v)||typeof v.help==='boolean')&&(!('catching' in v)||typeof v.catching==='boolean'&&(!v.catching||v.step%3===2));
 if(/^assisted\.(5|10|15|20)\.(plus|minus)$/.test(k))return typeof v==='boolean';
 if(k==='drillStars')return int(v);
 if(/^journey\.(snow|car|sea)$/.test(k))return int(v)&&v<=3;
 if(/^guest\.(snow|car|sea)$/.test(k))return id(v);
 if(k==='sumRange')return [10,15,20].includes(v);
 if(/^turn\.(5|10|15|20)\.(plus|minus)$/.test(k))return int(v)&&v<=100000;
 if(/^sums\.(5|10|15|20)\.(plus|minus)$/.test(k))return all(v,x=>isObj(x)&&/^\d{4}-\d{2}-\d{2}$/.test(x.day)&&/^\d{1,2},-?\d{1,2}$/.test(x.pair)&&typeof x.ok==='boolean'&&typeof x.helped==='boolean')&&v.length<=10;
 if(flags.includes(k))return typeof v==='boolean';
 if(arrays.includes(k))return all(v,simple);
 if(['questTeam','questTeamMama'].includes(k))return all(v,id)&&v.length<=3;
 if(['lossStreak','patternWins','milestone'].includes(k))return int(v);
 if(['pokedex','foils','bonds'].includes(k))return isObj(v)&&Object.entries(v).every(([i,c])=>id(Number(i))&&int(c));
 if(['mastery.letters','mastery.numbers'].includes(k))return isObj(v)&&Object.entries(v).every(([i,c])=>simple(i)&&int(c)&&c<=3);
 switch(k){
 case 'mastery.lettersUnlocked':return int(v)&&v>=6&&v<=23;
 case 'starter': case 'companion':return id(v);
 case 'lastArc':return ['savedada','savemama','rainbow','wishstar'].includes(v);
 case 'mamaPath':return [null,'mountain','river'].includes(v);
 case 'quest':return isObj(v)&&['catch-any','catch-in-zone','evolve'].includes(v.kind)&&int(v.need)&&int(v.progress)&&typeof v.done==='boolean'&&typeof v.prompt==='string'&&(!v.reward||sticker(v.reward))&&(!v.zone||simple(v.zone));
 case 'settings':return isObj(v)&&Object.entries(v).every(([n,a])=>['volume','music'].includes(n)?Number.isFinite(a)&&a>=0&&a<=1:['muted','musicMuted'].includes(n)&&typeof a==='boolean');
 case 'stickers':return all(v,sticker);
 case 'room':return isObj(v)&&['wall','floor','rug','bed','curtain'].every(p=>int(v[p]))&&all(v.items,item);
 case 'board':return isObj(v)&&simple(v.bg)&&all(v.items,item);
 case 'learning':return isObj(v)&&Object.entries(v).every(([t,x])=>simple(t)&&isObj(x)&&int(x.tries)&&int(x.days)&&typeof x.help==='boolean'&&typeof x.correct==='boolean'&&typeof x.varied==='boolean'&&typeof x.last==='string'&&typeof x.example==='string');
 case 'packs':return isObj(v)&&int(v.waiting)&&int(v.opened)&&int(v.cursor)&&v.cursor<=3&&all(v.hand,id)&&[0,3].includes(v.hand.length)&&new Set(v.hand).size===v.hand.length&&v.cursor<=v.hand.length&&all(v.fresh,id)&&(!('latest' in v)||(all(v.latest,id)&&v.latest.length===3))&&int(v.wins)&&all(v.rewards,simple);
 default:return false;
 }}
export function validate(data){
 if(!isObj(data)||data.app!=='dada'||data.version!==1||!isObj(data.values)||!Object.keys(data.values).length)throw Error('Choose an Academy backup.');
 for(const [k,v] of Object.entries(data.values))if(!valid(k,v))throw Error('Unrecognised or damaged field: '+k);
 if(!data.values.starter||!data.values.pokedex?.[data.values.starter])throw Error('The starter is missing from the collection.');
 const x=data.values;
 if(x.companion&&!x.pokedex[x.companion])throw Error('Missing companion.');
 if(x.packs&&((x.packs.latest||[]).some(id=>!x.pokedex[id])||!x.packs.fresh.every(id=>x.packs.hand.includes(id))||!x.packs.hand.slice(0,x.packs.cursor).every(id=>x.pokedex[id])))throw Error('Incomplete pack.');
 return data.values;
}
function rawState(){if(rehearsal)return Object.fromEntries(sandbox);return Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith(prefix)).map(k=>[k.slice(prefix.length),localStorage.getItem(k)]))}
export function snapshot(){
 let raw;try{raw=rawState()}catch{raw={}}const state=new Map(Object.entries(raw));
 for(const [k,v] of shadow)if(v==null)state.delete(k);else state.set(k,v);
 return {app:'dada',version:1,values:Object.fromEntries([...state].map(([k,v])=>[k,JSON.parse(v)]))};
}
function replace(raw){
 for(const k of Object.keys(rawState()))if(!Object.hasOwn(raw,k))localStorage.removeItem(prefix+k);
 for(const [k,v] of Object.entries(raw))if(localStorage.getItem(prefix+k)!==v)localStorage.setItem(prefix+k,v);
}
export function restore(data){
 if(rehearsal)throw Error('Return to the game to use save files.');
 const incoming=validate(data);if(shadow.size)throw Error('Save the current game before restoring.');
 const before=rawState();
 if(Object.keys(before).length){validate(snapshot());localStorage.setItem('dada.restore.v2.previous',JSON.stringify(snapshot()))}
 try{replace(Object.fromEntries(Object.entries(incoming).map(([k,v])=>[k,JSON.stringify(v)])))}
 catch(error){replace(before);throw error}
}
export function tools(panel){
 const box=document.createElement('section');box.className='backup';
 const msg=document.createElement('p');msg.setAttribute('role','status');
 const button=(name,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=()=>{try{fn()}catch(e){msg.textContent=e.message}};box.append(b);return b};
 const download=()=>{const a=document.createElement('a');const file=snapshot();validate(file);
 a.href=URL.createObjectURL(new Blob([JSON.stringify(file)],{type:'application/json'}));a.download='Academy-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)};
 if(typeof location!=='undefined'&&['https:','http:'].includes(location.protocol)){
   if(rehearsal){
    button('Exit practice',()=>location.assign(location.pathname));
    panel.prepend(box);return
   }
   button('Try the adventures without saving',()=>location.assign(location.pathname+'?trial=family'));
   button('Practice Lantern Bridge',()=>location.assign(location.pathname+'?trial=bridge'));
 }
 if(typeof location!=='undefined'){
   const note=document.createElement('p');
   const standalone=globalThis.navigator?.standalone||globalThis.matchMedia?.('(display-mode: standalone)').matches;
   note.textContent=location.protocol==='http:'?'Temporary Mac link. Wait for the permanent address before adding a Home Screen icon.':
    standalone?'Home Screen game. Progress stays on this iPad. Export a save before changing devices.':
     'In Safari, tap Share → Add to Home Screen → Open as Web App. Export progress here and import it in the new app if needed.';
   box.append(note);
 }
 button('Export save',download);
 const file=document.createElement('input');file.type='file';file.accept='application/json,.json';file.hidden=true;box.append(file);
 let chosen;
 function preview(data){apply.hidden=true;const x=validate(data);chosen=data;msg.textContent='Replace progress with '+Object.keys(x.pokedex||{}).length+' friends and '+(x.words||[]).length+' words? The current save will be backed up.';apply.hidden=false}
 file.onchange=async()=>{apply.hidden=true;try{const f=file.files[0];if(!f||f.size>3000000)throw Error('Invalid file');preview(JSON.parse(await f.text()))}catch(e){msg.textContent=e.message}file.value=''};
 button('Import save',()=>file.click());
 button('Previous save',()=>preview(JSON.parse(localStorage.getItem('dada.restore.v2.previous'))));
 box.append(msg);const apply=button('Confirm restore',()=>{restore(chosen);location.reload()});apply.hidden=true;
 if(typeof navigator!=='undefined'&&navigator.serviceWorker?.controller){
  const download=button('Store extra art and sound offline',()=>{
   download.disabled=true;msg.textContent='Saving optional files…';
   navigator.serviceWorker.controller.postMessage('store-extras')
  });
  const reply=({data})=>{
   if(!box.isConnected){navigator.serviceWorker.removeEventListener('message',reply);return}
   if(data?.kind!=='offline')return;
   msg.textContent=data.done?(data.failed?'Some files are missing. Tap to retry.':'Extra files saved.'):data.n+' / '+data.total;
   if(data.done)download.disabled=false;
  };
  navigator.serviceWorker.addEventListener('message',reply)
 }
 panel.append(box);
}
