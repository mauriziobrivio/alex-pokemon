// All in-story detours use Alex and the same large arrow. Never require reading.
import {el,charImg} from './ui.js';
import * as audio from './audio.js';
import {listen} from './attention.js';
export const cue65=key=>'playtest-f8c42/audio/cue-'+key+'.mp3';
export const alexFace=()=>el('span',{class:'alex-face','aria-hidden':'true'},charImg('assets/characters/alex/alex-ready.png','face-photo','Alex'));
export function arrowButton(action,label='Back to adventure',caption='Keep going'){
 const arrow=el('span',{class:'road-arrow','aria-hidden':'true',html:'<svg viewBox="0 0 64 64" width="100%" height="100%"><circle cx="32" cy="32" r="31" fill="#163354"/><path d="M13 25H32V13L53 32 32 51V39H13Z" stroke="#fff6d2" fill="#ffda38" stroke-width="2.5" stroke-linejoin="round"/></svg>'});
 const btn=el('button',{class:'club-key gold-go road-go',type:'button','aria-label':label,onClick:action},alexFace(),el('span',{class:'road-label'},caption),arrow);
 listen(btn,()=>cue65('tap'));
 return btn;
}
export function pointArrow(button){
 if(!button)return;
 button.classList.remove('show-guide');void button.offsetWidth;button.classList.add('show-guide');
 audio.playExclusive(cue65('tap'));
}
