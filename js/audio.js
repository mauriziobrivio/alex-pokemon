// Audio engine (Phase 0 spine, extended for the game).
//
// URL-based: callers pass a resolved URL (voices.js for speech, sfx.js for SFX).
// Web Audio with a master gain (volume/mute), an <audio> fallback, and the iOS
// unlock kept intact — resume() inside the first gesture, recovery from the
// iOS-only 'interrupted' state on every play and on return-to-foreground.

let ctx = null;
let master = null;
let voiceGain = null;        // Dada's voice — sits a notch ABOVE SFX so a spoken prompt always reads
let sfxGain = null;          // the juice — a notch below voice
let unlocked = false;
let useWebAudio = true;
let volume = 1;
let muted = false;

// Voice rides clearly above the sound effects (brief 023, item 1a). Clips are
// loudness-normalized to a consistent target, so this relative balance holds
// across all of them; music ducks under voice separately (music.js).
const VOICE_GAIN = 1.0;
const SFX_GAIN = 0.6;        // ≈ -4.4 dB under the voice
let duckHook = null;         // { start, end } registered by music.js — engine stays music-agnostic
const buffers = new Map();   // url -> AudioBuffer
const pending = new Map();   // url -> Promise<AudioBuffer|null>
const elements = new Map();  // url -> HTMLAudioElement (fallback)

function getCtx() {
  if (!ctx && useWebAudio) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : volume;
      master.connect(ctx.destination);
      // Voice + SFX get their own gains under the master (volume/mute still gate both),
      // so Dada's voice sits clearly above the effects.
      voiceGain = ctx.createGain(); voiceGain.gain.value = VOICE_GAIN; voiceGain.connect(master);
      sfxGain = ctx.createGain(); sfxGain.gain.value = SFX_GAIN; sfxGain.connect(master);
    } else {
      useWebAudio = false;
    }
  }
  return ctx;
}

function resumeIfNeeded() {
  if (!useWebAudio || !ctx) return;
  if (ctx.state !== 'running' && typeof ctx.resume === 'function') {
    ctx.resume().catch(() => {});
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (!document.hidden) resumeIfNeeded(); });
}

function decode(audioCtx, data) {
  try {
    const p = audioCtx.decodeAudioData(data);
    if (p && typeof p.then === 'function') return p;
  } catch (_) {}
  return new Promise((resolve, reject) => audioCtx.decodeAudioData(data, resolve, reject));
}

// Fetch + decode a clip ahead of time. Safe before any gesture. Never throws.
export function preload(url) {
  if (!useWebAudio) {
    if (!elements.has(url)) { const el = new Audio(url); el.preload = 'auto'; elements.set(url, el); }
    return Promise.resolve(null);
  }
  const c = getCtx();
  if (!c) return Promise.resolve(null);
  if (buffers.has(url)) return Promise.resolve(buffers.get(url));
  if (pending.has(url)) return pending.get(url);
  const job = (async () => {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${res.status}`);
      const buf = await decode(c, await res.arrayBuffer());
      buffers.set(url, buf);
      return buf;
    } catch (_) {
      return null; // missing clip (e.g. not yet recorded) — silently skip
    } finally {
      pending.delete(url);
    }
  })();
  pending.set(url, job);
  return job;
}

export function preloadAll(urls) { return Promise.all(urls.map(preload)); }

// MUST be called synchronously inside a user-gesture handler (the first tap).
export function unlock() {
  if (unlocked) return;
  unlocked = true;
  getCtx();
  resumeIfNeeded();
}

function startBuffer(c, buf, node) {
  const src = c.createBufferSource();
  src.buffer = buf;
  src.connect(node || master || c.destination);
  src.start(0);
  return src;
}

// Music routing (music.js) shares this one iOS-unlocked AudioContext, and registers
// a duck hook so the bed dips under Dada's voice. SFX never duck (too brief).
export function getContext() { return getCtx(); }
export function setDuckHook(h) { duckHook = h; }
const isVoiceUrl = (url) => typeof url === 'string' && !url.includes('/sfx/');
// Every queued item resolves on actual completion, cancellation or failure.
let generation=0,chain=Promise.resolve(),active=null;
const pendingStops=new Set();
export function clearVoice(){
 generation++;for(const stop of [...pendingStops])stop();
 chain=Promise.resolve();active=null;
}
function wait(ms){return new Promise(resolve=>{
 const done=()=>{clearTimeout(timer);pendingStops.delete(done);resolve()};
 const timer=setTimeout(done,ms);pendingStops.add(done)
})}
function sound(url,voice,gen){
 if(!url||muted||!volume)return Promise.resolve(0);
 return new Promise(resolve=>{
   let source,element,duck=false,ended=false,timer,launched=false;
   const finish=(seconds=0)=>{
    if(ended)return;ended=true;clearTimeout(timer);pendingStops.delete(cancel);
    if(voice&&active===cancel)active=null;
    if(duck)duckHook?.end();
    resolve(seconds);
   };
   const cancel=()=>{finish();try{source?.stop();element?.pause()}catch{}};
   const stale=()=>ended||gen!==generation;
   const start=dur=>{
    launched=true;clearTimeout(timer);
    timer=setTimeout(cancel,Math.max(8000,1000*((dur||60)+2)));
    if(voice&&duckHook){duck=true;duckHook.start()}
   };
   if(voice){active?.();active=cancel;pendingStops.add(cancel)}
   timer=setTimeout(cancel,5500);
   const fallback=()=>{
     if(stale()){finish();return}
     try{
       element=new Audio(url);element.volume=Math.min(1,volume*(voice?VOICE_GAIN:SFX_GAIN));
       element.onended=()=>finish(element.duration||1);element.onerror=()=>finish();
       element.onplaying=()=>{if(!launched&&!ended)start(element.duration)};
       element.play()?.catch(()=>finish());
     }catch{finish()}
   };
   (async()=>{
    const c=getCtx();if(!c)return fallback();
    if(c.state!=='running')await c.resume();
    if(stale()){cancel();return}
    const buf=buffers.get(url)||await preload(url);
    if(stale()){cancel();return}
    if(!buf)return fallback();
    source=c.createBufferSource();source.buffer=buf;source.connect(voice?voiceGain:sfxGain);
    source.onended=()=>finish(buf.duration);source.start(0);start(buf.duration);
   })().catch(fallback)
 });
}
export function play(url){return isVoiceUrl(url)?playExclusive(url):sound(url,false,generation)}
export function playExclusive(url){clearVoice();return speak(url,0)}
export function speak(url,after=.18){return speakSequence([url],0,after)}
export function speakSequence(urls,between=.12,after=.18){
 const gen=generation;
 const job=chain.then(async()=>{
   let dur=0;
   for(let i=0;i<urls.length&&gen===generation;i++){
    const length=await sound(urls[i],true,gen);
    if(gen!==generation)return 0;
    if(!length)return 0;
    dur+=length;
    const gap=i===urls.length-1?after:between;
    if(gap)await wait(gap*1000)
   }
   return dur;
 });
 chain=job.catch(()=>0);return chain;
}
export function playSequence(urls,gap=.12){return speakSequence(urls,gap)}
export function idle(){return chain}
export function setVolume(v){volume=Math.max(0,Math.min(1,v));if(!volume)clearVoice();if(master)master.gain.value=muted?0:volume}
export function setMuted(v){muted=!!v;if(muted)clearVoice();if(master)master.gain.value=muted?0:volume}
export const isMuted=()=>muted||volume===0;
export function __gains(){return {voice:voiceGain?.gain.value,sfx:sfxGain?.gain.value,master:master?.gain.value}}
