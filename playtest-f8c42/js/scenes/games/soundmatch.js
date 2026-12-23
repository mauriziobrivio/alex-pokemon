// Pick a pair by ear. Reveal the spelling on request, on a miss or if sound fails.
import { el, spriteImg } from '../../ui.js';
import * as audio from '../../audio.js';
import { clip } from '../../voices.js';
import * as mastery from '../../mastery.js';
import { ROSTER } from '../../data.js';
import { isCaught } from '../../game.js';
import { gameShell, wrongTap, win, shuffle } from './_common.js';

// These recorded names have an audible initial matching the printed letter.
// Save silent initials such as the P in Psyduck for a later lesson.
const initials = {7:'s',21:'s',27:'s',79:'s',80:'s',25:'p',16:'p',60:'p',
  19:'r',20:'r',50:'d',51:'d',56:'m',66:'m'};
const pool = ROSTER.filter(p => initials[p.id]);
const handId = cards => cards.map(p => p.id).sort((a,b) => a-b).join('-');

function deal(previous) {
  const available = mastery.unlockedLetters().filter(ch => pool.filter(p => initials[p.id] === ch).length >= 2);
  if (available.length < 2) return null;
  // With only s and p unlocked, forbidding every repeat gives away the answer.
  const targets = available.filter(ch => previous.streak < 2 || ch !== previous.target);
  const target = shuffle(targets)[0];
  const starters = pool.filter(p => initials[p.id] === target);
  const others = pool.filter(p => initials[p.id] !== target && available.includes(initials[p.id]));
  const hands = [];
  for (const [i,a] of starters.entries()) {
    for (const b of starters.slice(i+1)) {
      for (const other of others) {
        const cards = [a,b,other];
        if (handId(cards) === previous.id) continue;
        hands.push(cards);
        // Keep familiar friends in the mix without always using the same two.
        if (isCaught(a.id) || isCaught(b.id)) hands.push(cards);
      }
    }
  }
  if (!hands.length) return null;
  const cards = shuffle(hands[Math.floor(Math.random()*hands.length)]);
  return { target, cards, id:handId(cards), streak:target === previous.target ? previous.streak+1 : 1 };
}

export function renderSoundMatch(_params, ctx) {
  const { root, panel, setPrompt } = gameShell(ctx, 'game-soundmatch');
  const replay = root.querySelector('.replay-btn');
  let previous = { streak:0 };
  function round() {
    const hand = deal(previous);
    if (!hand) {
      // A partial roster or older save can still practise the same skill.
      setPrompt(() => audio.speak(clip.whichSays()));
      panel.replaceChildren(el('h2',{class:'game__title'},'Let’s try a sound!'),
        el('button',{class:'lit-action gold-go',type:'button',onClick:()=>ctx.go('literacy',{mode:'sound'})},'Find the sound'));
      return;
    }
    previous = hand;
    const { target, cards } = hand;
    const sound = clip.phoneme(target);
    const row = el('div', {class:'soundmatch__cards'});
    const status = el('p',{class:'soundmatch__prompt','aria-live':'polite'},'Tap two names with the same first sound.');
    const hint = el('button',{type:'button',class:'soundmatch__hint',onClick:() => {
      if (busy) return;
      reveal();
      listen();
    }},el('strong',{'aria-hidden':'true'},'Aa'),'Show names');
    const chosen = [];
    let cue = 0, busy = false, missed = false, assisted = false, heard = false;
    function reveal() {
      assisted = true;
      row.classList.add('show-names');
      hint.hidden = true;
      status.textContent = chosen.length ? 'Find one more starting with '+target+'.' : 'Find two starting with '+target+'.';
    }
    // A replay, a tap or a new hand always supersedes the earlier playback.
    function interrupt() {
      cue++;
      audio.clearVoice();
      for (const card of row.children) card.classList.remove('previewing');
      return cue;
    }
    async function play(lines, full = false) {
      const current = interrupt();
      const live = () => ctx.alive() && previous === hand && current === cue;
      if (audio.isMuted()) { if (!busy) reveal(); return; }
      for (const [url, index] of lines) {
        const card = row.children[index];
        card?.classList.add('previewing');
        const ok = await audio.speak(url,.09);
        if (!live()) return;
        card?.classList.remove('previewing');
        if (!ok) { if (!busy) reveal(); return; }
      }
      if (full) heard = true;
      if (!busy) ctx.after(7500, () => {
        if (live() && !busy) audio.speak(sound);
      });
    }
    function listen() {
      if (busy) return;
      const names = cards.map((p,i) => [clip.name(p.id),i]);
      play([[clip.whichStartSame()],[sound],...names,[sound]],true);
    }
    cards.forEach((mon,i) => {
      const name = el('span',{class:'soundmatch__name'},
        el('strong',{},mon.name[0]),mon.name.slice(1));
      const card = el('button',{class:'soundmatch__card',type:'button','aria-label':mon.name,
        'aria-pressed':'false',onClick:() => {
          if (busy || card.disabled) return;
          if (!heard) assisted = true;
          if (initials[mon.id] !== target) {
            missed = true;
            wrongTap(card,ctx);
            reveal();
            play([[clip.name(mon.id),i],[clip.phoneme(initials[mon.id])],[sound]]);
            return;
          }
          card.disabled = true;
          card.classList.add('is-locked');
          card.setAttribute('aria-pressed','true');
          chosen.push(i);
          if (chosen.length === 1) {
            status.textContent = 'One more starting with '+target+'.';
            play([[clip.name(mon.id),i],[sound]]);
            return;
          }
          busy = true;
          interrupt();
          hint.hidden = true;
          replay.disabled = true;
          status.textContent = 'Both start with '+target+'!';
          win(root,ctx,{
            record:() => mastery.record(target,!missed,3,'matchName',hand.id,assisted),
            say:() => play([...chosen.map(j => [clip.name(cards[j].id),j]),[sound]]),
            next:round
          });
        }},spriteImg(mon),name);
      row.append(card);
    });
    panel.replaceChildren(el('h2',{class:'game__title'},'Sound Match'),status,row,
      el('div',{class:'soundmatch__tools'},hint));
    replay.disabled = false;
    setPrompt(listen);
    listen();
  }
  round();
  return root;
}
