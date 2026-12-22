import {listen} from '../../attention.js';
// The "Play & Learn" corner (Phase 8) — a calm home for standalone learning
// games that GROWS over time (the new-games cadence). Add a game = one GAMES
// entry + one scene module. Audio-first, tap-only, big targets; no scores/timers.

import { el, icon, stickerImg } from '../../ui.js';
import * as audio from '../../audio.js';
import { clip } from '../../voices.js';
import { sfx } from '../../sfx.js';
import * as music from '../../music.js';
import { readyToRead } from './readit.js';

// The corner grows by appending here (+ registering each scene in main.js).
// A tile shows either a named UI icon (`icon`) or a mini motif row (`motifs`).
const GAMES = [
  { id:'bridge', name:'Lantern Bridge',icon:'star' },
  { id:'sand', name:'Words in the sand',icon:'build-word' },
  { id: 'game-subitize', name: 'Quick Count', icon: 'game-subitize' },
  { id: 'game-tenmore', name: 'Ten & More', icon: 'train' }, // teens as "ten and some more" (bespoke ic-game-tenmore.png optional later)
  { id: 'game-whatnext', name: 'What Comes Next', icon: 'game-whatnext' },
  { id: 'game-soundmatch', name: 'Sound Match', icon: 'game-soundmatch' },
  { id: 'game-pattern', name: 'Pattern Play', // tile = a tiny ●★● pattern (bespoke ic-game-pattern.png optional later)
    motifs: ['assets/stickers/st-pokeball.png', 'assets/stickers/st-star.png', 'assets/stickers/st-pokeball.png'] },
  { id: 'game-mywords', name: 'My Words', icon: 'build-word' }, // review wall of words he's built (reuses the build-a-word icon)
  { id: 'game-stickers', name: 'Sticker Fun', icon: 'stickers' }, // the calm creative sandbox (reuses the sticker-cap icon)
];

export function renderGames(_params, ctx) {
  const root = el('div', { class: 'scene games' });
  music.play('home');

  const back = el('button', { class: 'btn btn--back', type: 'button', 'aria-label': 'Back home',
    onClick: () => { audio.play(sfx.pop()); ctx.go('home'); } }, icon('back'));

  // "Read it yourself" (Part 1) — the independent-reading milestone. It LEADS the
  // corner, but only once Alex is ready (mastery-gated; never pushed early).
  const games = readyToRead()
    ? [{ id: 'game-readit', name: 'Read It!', icon: 'build-word', lead: true }, ...GAMES]
    : GAMES;

  const grid = el('div', { class: 'games__grid' });
  games.forEach((g) => {
    const art = g.motifs
      ? el('span', { class: 'art ic game-card__icon game-card__pattern', 'aria-hidden': 'true' }, ...g.motifs.map((src) => stickerImg(src, 'game-card__patterncell')))
      : icon(g.icon, 'game-card__icon');
    const tile=el('button', { class: 'game-card' + (g.lead ? ' game-card--lead' : ''), type: 'button', 'aria-label': g.name,
      onClick: () => { audio.play(sfx.pop()); ctx.go(g.id,{from:'games'}); } },
      art, el('span', { class: 'game-card__name' }, g.name));
    const guide={'bridge':()=>clip.line('bridge-sign-14'),'sand':()=>clip.line('sand-invite'),'game-readit':clip.canYouRead,'game-subitize':clip.gQuickCount,'game-whatnext':clip.gWhatNext,'game-tenmore':()=>clip.number(15),'game-soundmatch':clip.gSoundMatch,'game-pattern':clip.whatsNext,'game-mywords':clip.myWords,'game-stickers':clip.playLearnIntro};
    listen(tile,guide[g.id]);grid.append(tile);
  });

  root.append(back, el('h1', { class: 'games__title' }, 'Play & Learn'), grid);
  ctx.after(450, () => { if (ctx.alive()) audio.speak(clip.playLearnIntro()); });
  return root;
}
