import {read} from './storage.js';
import {summary,evidence} from './learning.js';
// Grown-Up Progress View (Chapter Four, Part 2) — a detailed, READ-ONLY, all-local
// snapshot of where Alex is, behind the press-and-hold gear (NEVER shown to Alex).
// The Leitner boxes already drive his difficulty; this just surfaces that insight so
// a grown-up (and IST) can reinforce exactly what he's working on. Honest +
// encouraging: it describes growth and the next kind step, never deficit-shame.

import { el } from './ui.js';
import { NUMBERS, LETTERS, isTeen } from './data.js';
import * as mastery from './mastery.js';
import { caughtCount, getFoils, anyEvolved, getWords, getWordsRead } from './game.js';
import * as story from './story.js';
import { readyToRead } from './scenes/games/readit.js';

const BOX_LABEL = { 0: 'not yet', 1: 'learning', 2: 'getting it', 3: 'practised' };
const section = (title, body) => el('div', { class: 'progress__section' }, el('h3', { class: 'progress__h' }, title), body);
const stat = (label, val) => el('div', { class: 'progress__stat' }, el('span', { class: 'progress__statlabel' }, label), el('span', { class: 'progress__statval' }, String(val)));
const chip = (box, label) => el('span', { class: `progress__chip box-${box}` }, label);

export function openProgress(root) {
  const nums = mastery.snapshot();        // { 1..20: box }
  const letters = mastery.letterSnapshot(); // { boxes: {ch: box}, unlocked }

  const numGrid = el('div', { class: 'progress__grid progress__grid--num' });
  NUMBERS.forEach((n) => { const b = nums[n] || 1; numGrid.append(el('span', { class: `progress__cell box-${b}` + (isTeen(n) ? ' is-teen' : ''), 'aria-label': `${n}: ${BOX_LABEL[b]}` }, String(n))); });

  const letGrid = el('div', { class: 'progress__grid progress__grid--let' });
  LETTERS.forEach((ch) => { const b = letters.boxes[ch] || 0; letGrid.append(el('span', { class: `progress__cell box-${b}`, 'aria-label': `${ch}: ${BOX_LABEL[b]}` }, ch)); });

  const card = el('div', { class: 'panel progress', role: 'dialog', 'aria-label': "Alex's progress" },
    el('h2', { class: 'panel__title' }, "Alex's progress"),
    section('Numbers 1–20 (teens ringed)', numGrid),
    section('Sounds in this game', letGrid),
    el('div', { class: 'progress__legend' }, chip(1, 'learning'), chip(2, 'getting it'), chip(3, 'practised'), chip(0, 'not yet')),
    section('Reading', el('div', { class: 'progress__stats' },
      stat('Words built', getWords().length),
      stat('Reading practice',read('wordsRead',[]).length),stat('Confirmed by a grown-up',getWordsRead().length))),
    section('Collection & journey', el('div', { class: 'progress__stats' },
      stat('Pokémon met', caughtCount()),
      stat('Sparkly cards (foils)', Object.keys(getFoils()).length),
      stat('Evolved a buddy', anyEvolved() ? 'yes' : 'not yet'),
      stat('Rainbow journey', story.finaleSeen('rainbow') ? 'complete' : 'exploring'),
      stat('Wish-Star journey', story.finaleSeen('wishstar') ? 'complete' : 'exploring'),
      stat('Saving Mama',story.finaleSeen('savemama')?'reunited!':story.earnedCount('savemama')+' / '+story.totalChapters('savemama')),stat('Saving Dada', story.finaleSeen('savedada') ? 'reunited!' : 'on the way'))),
    section("Where he's at — and what's next", el('ul', { class: 'progress__next' }, ...whatsNext(nums, letters).map((t) => el('li', {}, t)))),
    el('button', { class: 'btn', type: 'button', onClick: () => overlay.remove() }, 'Done'),
  );
  const overlay = el('div', { class: 'panel-overlay progress-overlay' }, card);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  root.append(overlay);
}

// Plain-language, honest + encouraging next steps (grown-up facing; describes
// growth + a specific kind action, never the child's deficit).
function whatsNext(nums, letters) {
  const out = [];
  for(let n=11;n<=20;n++)out.push(n+' · Find the number — '+summary('recognition',n)+' · Make the set — '+summary('quantity',n));
  out.push('Try making a different number with blocks. Progress colours guide practice. A tap alone cannot confirm reading.');
  return out;
}
