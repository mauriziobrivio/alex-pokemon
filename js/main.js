import {renderTrips} from './scenes/trips.js';
import {rehearsal,tripTrial} from './storage.js';
import {renderFriends} from './scenes/friends.js';
import {renderBridge} from './scenes/bridge.js';
import {renderSand} from './scenes/sand.js';
// Entry point: audio unlock on the splash, a tiny scene router with a lifecycle,
// and SW registration.
//
// Scene lifecycle: each navigation bumps an epoch. Scenes receive a ctx with
// ctx.after(ms, fn) (a setTimeout that no-ops if the scene is no longer current)
// and ctx.alive() — so deferred audio/timers never bleed into the next scene.

import * as audio from './audio.js';
import * as music from './music.js';
import { clip } from './voices.js';
import { SFX_URLS } from './sfx.js';
import { ROSTER, CVC_WORDS } from './data.js';
import { getStarterId, getSettings } from './game.js';
import { renderStarter } from './scenes/starter.js';
import { renderStory } from './scenes/story.js';
import { renderHome } from './scenes/home.js';
import { renderWorldmap } from './scenes/worldmap.js';
import { renderCatch } from './scenes/catch.js';
import { renderPokedex } from './scenes/pokedex.js';
import { renderTrain } from './scenes/train.js';
import { renderBattle } from './scenes/battle.js';
import { renderGames } from './scenes/games/index.js';
import { renderSubitize } from './scenes/games/subitize.js';
import { renderWhatNext } from './scenes/games/whatnext.js';
import { renderSoundMatch } from './scenes/games/soundmatch.js';
import { renderMyWords } from './scenes/games/mywords.js';
import { renderStickers } from './scenes/games/stickerscene.js';
import { renderPattern } from './scenes/games/pattern.js';
import { renderReadIt } from './scenes/games/readit.js';
import { renderRoom } from './scenes/room.js';
import { renderTenMore } from './scenes/games/tenmore.js';

const app = document.getElementById('app');
const scenes = { trips:renderTrips, friends:renderFriends, bridge:renderBridge, sand:renderSand,
  starter: renderStarter, story: renderStory, home: renderHome, worldmap: renderWorldmap, catch: renderCatch,
  pokedex: renderPokedex, train: renderTrain, battle: renderBattle,
  games: renderGames, 'game-subitize': renderSubitize, 'game-whatnext': renderWhatNext, 'game-soundmatch': renderSoundMatch,
  'game-pattern': renderPattern, 'game-readit': renderReadIt, 'game-mywords': renderMyWords, 'game-stickers': renderStickers,
  'game-tenmore': renderTenMore, room: renderRoom,
};

let epoch = 0;

function go(name, params = {}) {
  const render = scenes[name];
  if (!render) return;
  const myEpoch = ++epoch; // anything from the previous scene is now stale
  audio.clearVoice();      // drop the leaving scene's pending voice so it can't bleed forward
  let onMount;
  const ctx = {
    onMount: fn=>{onMount=fn},
    go:(n,p)=>{if(myEpoch===epoch)go(n,p)},
    alive: () => myEpoch === epoch,
    after: (ms, fn) => setTimeout(() => { if (myEpoch === epoch) fn(); }, ms),
  };
  const node = render(params, ctx);
  node.classList.add('scene');
  // Cross-fade out the current scene; drop any already-leaving scene from a
  // faster-than-fade navigation immediately, so scenes never stack or leak.
  [...app.children].forEach((child) => {
    if (child.classList.contains('scene-leave')) child.remove();
    else { child.classList.add('scene-leave'); setTimeout(() => child.remove(), 320); }
  });
  app.append(node);
  onMount?.();
  node.classList.add('scene-enter');
  requestAnimationFrame(() => node.classList.add('scene-enter-active'));
}

function boot() {
  const s = getSettings();
  audio.setVolume(typeof s.volume === 'number' ? s.volume : 1);
  audio.setMuted(!!s.muted);
  music.setVolume(typeof s.music === 'number' ? s.music : 0.5);
  music.setMuted(!!s.musicMuted);

  // Create the audio context inside Play. iOS may suspend contexts made at page load.

  const splash = document.getElementById('splash');
  if(rehearsal){
    splash.querySelector('.splash__label').textContent=tripTrial?'Practice · Tap to Play':'Lantern Bridge · Practice';
    const end=document.createElement('button');end.className='exit-test';end.textContent='Exit practice';
    end.onclick=()=>location.assign(location.pathname);document.body.append(end);
  }
  let entered = false;
  const enter = () => {
    if (entered) return;
    entered = true;
    audio.unlock();
    music.unlock();
    audio.preloadAll([tripTrial ? clip.line('trip-map') : clip.greeting(), ...SFX_URLS]).catch(() => {});
    // The Story journey is the new front door; first-timers choose a starter first.
    const landing = getStarterId() ? 'story' : 'starter';
    go(tripTrial?'trips':landing,rehearsal?{arc:'savemama'}:{});                                  // clears the (empty) queue
    if (landing === 'starter') audio.speak(clip.greeting()); // Story owns its own warm welcome

  };
  splash.addEventListener('pointerup', enter);
  splash.addEventListener('touchend', enter, {passive:true});
  splash.addEventListener('click', enter);
  splash.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); enter(); }
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js',{updateViaCache:'none'}).catch((err) => console.warn('[sw] registration failed', err));
  });
}
