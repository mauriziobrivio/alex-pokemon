// Sound Match — phonological awareness. "Which two start the same?" Show three
// Pokémon; tap the two whose names begin with the target sound. Reuses the 19
// recorded phonemes + the name clips (NO new record items). Rides the letter
// Leitner. Errorless: the odd-one-out just dims; the matching pair always stays.

import { el, clear, spriteImg } from '../../ui.js';
import * as audio from '../../audio.js';
import { clip } from '../../voices.js';
import * as mastery from '../../mastery.js';
import { ROSTER, LETTER_SOUND } from '../../data.js';
import { isCaught } from '../../game.js';
import { gameShell, wrongTap, win, shuffle, gateAnswers } from './_common.js';

// A name's initial SOUND. Kept name-INITIAL-letter based (not digraph-aware): the
// digraphs unlock last, and re-keying e.g. Charizard under /ch/ would hide it from
// Sound Match's /k/ pairs for most of the game. Digraph letters simply have no
// name-pairs here, so they're gracefully absent from Sound Match (no dead-end).
// Reviewed by ear, keyed by ID. Both targets and distractors come from this list.
const sounds={7:'s',21:'s',27:'s',25:'p',16:'p',19:'r',20:'r',50:'d',51:'d',56:'m',66:'m',79:'s',80:'s',54:'s',60:'p'};
const INDEX={};
for(const p of ROSTER)if(sounds[p.id])(INDEX[sounds[p.id]]??=[]).push(p);
export function renderSoundMatch(_params, ctx) {
  const { root, panel, setPrompt } = gameShell(ctx, 'game-soundmatch');
  let last = null;
  let token = 0;

  function pickLetter() {
    const unlocked = mastery.unlockedLetters();
    const ok = unlocked.filter((ch) => (INDEX[LETTER_SOUND[ch]] || []).length >= 2); // ≥2 starters for a pair
    if (!ok.length) return null;
    let t = mastery.pickLetterTarget(last);
    if (!ok.includes(t)) { const pool = ok.filter((c) => c !== last); t = (pool.length ? pool : ok)[Math.floor(Math.random() * (pool.length ? pool.length : ok.length))]; }
    return t;
  }

  function round() {
    const myToken = ++token;
    const target = pickLetter();
    clear(panel);
    if (!target) { panel.append(el('h2', { class: 'game__title' }, 'Catch more Pokémon to play this!')); setPrompt(() => audio.speak(clip.questCatch())); ctx.after(450, () => { if (ctx.alive()) audio.speak(clip.questCatch()); }); return; } // audio-first even when empty
    last = target;
    const tSound = LETTER_SOUND[target];
    let firstTry = true,help=false;
    let busy = false;
    let matched = 0;

    // matching pair (prefer caught, so they're recognisable) + one different-sound distractor
    const starters = shuffle((INDEX[tSound] || []).slice()).sort((a, b) => (isCaught(b.id) ? 1 : 0) - (isCaught(a.id) ? 1 : 0));
    const pair = starters.slice(0, 2);
    const otherSounds = shuffle([...new Set(mastery.unlockedLetters().map((c) => LETTER_SOUND[c]))].filter((s) => s !== tSound));
    let distractor = null;
    for (const s of otherSounds) { const list = (INDEX[s] || []).filter((p) => !pair.includes(p)); if (list.length) { distractor = shuffle(list)[0]; break; } }
    if(!distractor){ctx.after(0,()=>ctx.go('sand'));return}
    const cards = shuffle([...pair, distractor].filter(Boolean));

    const speak = () => audio.playSequence([clip.whichStartSame(), clip.phoneme(target)]);
    setPrompt(()=>{if(!busy&&!row.inert)audio.speakSequence([...cards.map(m=>clip.name(m.id)),clip.whichStartSame(),clip.phoneme(target)])}); // "hear it again" re-asks (carrier + the pure sound)
    const row = el('div', { class: 'soundmatch__cards' });
    cards.forEach((mon) => {
      const isMatch = sounds[mon.id] === tSound;
      const card = el('button', { class: 'soundmatch__card', type: 'button', 'aria-label': mon.name });
      card.addEventListener('click', () => {
        if (busy || card.disabled || card.classList.contains('is-locked')) return;
        if (isMatch) {
          card.classList.add('is-locked');
          matched += 1;
          const readout = () => audio.playSequence([clip.name(mon.id), clip.phoneme(target)]);
          if (matched >= 2) { busy = true; win(root, ctx, { record: () => mastery.record(target,firstTry,3,'matchName',cards.map(p=>p.id).join('-'),help), next: round, say: readout }); }
          else readout();
        } else { firstTry = false; wrongTap(card, ctx, speak); }
      });
      card.append(spriteImg(mon), el('span',{class:'soundmatch__name'},''));
      row.append(card);
    });
    panel.append(el('h2', { class: 'game__title' }, 'Sound Match'), row);
    gateAnswers(row,ctx,async()=>{
     row.style.opacity='1';row.inert=true;[...row.children].forEach(c=>c.classList.remove('previewing'));
     for(let i=0;i<cards.length;i++){
       if(!ctx.alive())return;
       row.children[i].classList.add('previewing');
       if(!await audio.speak(clip.name(cards[i].id)))return 0;
       row.children[i].classList.remove('previewing');
     }
     if(ctx.alive())return speak();
    },()=>{help=true;firstTry=false;[...row.children].forEach((el,i)=>{el.classList.remove('previewing');if(pair.includes(cards[i]))el.classList.add('previewing')})});
    const idle = () => ctx.after(7000, () => { if (myToken === token && !busy) { speak(); idle(); } });
    idle();
  }

  round();
  return root;
}
