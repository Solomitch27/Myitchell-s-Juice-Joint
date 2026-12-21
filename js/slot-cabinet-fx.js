/* MIDNIGHT LOUNGE — SHARED SLOT CABINET FX
 * Presentation controller for branded slot engines. Game math/outcomes remain
 * owned by each game; this module only handles motion, sound and celebration.
 */
(()=>{"use strict";
const PREF="jj_slot_fx_v1";let prefs={sound:true,turbo:false};
try{prefs={...prefs,...JSON.parse(localStorage.getItem(PREF)||"{}")}}catch(_){}
let audio=null;
const persist=()=>{try{localStorage.setItem(PREF,JSON.stringify(prefs))}catch(_){}};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,prefs.turbo?Math.min(ms,45):ms));
function context(){if(!prefs.sound)return null;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;audio=audio||new C();if(audio.state==="suspended")audio.resume();return audio}catch(_){return null}}
function tone(freq,duration=.09,type="sine",gain=.035,delay=0){const c=context();if(!c)return;const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+delay;o.type=type;o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+duration+.02)}
function spinSound(){tone(170,.16,"sawtooth",.018);tone(240,.16,"triangle",.012,.08)}
function stopSound(index){tone(330+index*65,.1,"triangle",.028)}
function winSound(level="small"){const notes=level==="mega"?[523,659,784,1046,1318]:level==="big"?[440,554,659,880]:[392,494,587];notes.forEach((n,i)=>tone(n,.2,"sine",.045,i*.095))}
async function spin(reels,options={}){const list=[...(reels||[])];if(!list.length)return;const duration=Number(options.duration)||760;list.forEach(r=>{r.classList.remove("is-stopping");r.classList.add("is-spinning")});spinSound();const stagger=prefs.turbo?55:Math.max(130,Math.floor(duration/Math.max(1,list.length)));for(let i=0;i<list.length;i++){await wait(stagger);list[i].classList.remove("is-spinning");list[i].classList.add("is-stopping");stopSound(i);if(typeof options.onStop==="function")options.onStop(i,list[i])}await wait(340);list.forEach(r=>r.classList.remove("is-stopping"));if(typeof options.onComplete==="function")options.onComplete()}
function celebrate(root,amount,level="small"){if(!root)return;root.classList.remove("jj-slot-win-flash");void root.offsetWidth;root.classList.add("jj-slot-win-flash");root.querySelectorAll(".jj-slot-symbol.is-winning").forEach(n=>n.classList.remove("is-winning"));root.querySelectorAll(".jj-slot-symbol").forEach(n=>n.classList.add("is-winning"));winSound(level);let banner=root.querySelector(".jj-slot-win-banner");if(banner){banner.textContent=(level==="mega"?"MEGA WIN · ":level==="big"?"BIG WIN · ":"WIN · ")+String(amount??"");banner.hidden=false}setTimeout(()=>root.querySelectorAll(".jj-slot-symbol.is-winning").forEach(n=>n.classList.remove("is-winning")),prefs.turbo?350:1800)}
function clearWin(root){if(!root)return;root.querySelectorAll(".jj-slot-symbol.is-winning").forEach(n=>n.classList.remove("is-winning"));const b=root.querySelector(".jj-slot-win-banner");if(b)b.hidden=true}
window.JJ_SLOT_FX={spin,celebrate,clearWin,soundOn:()=>prefs.sound,turboOn:()=>prefs.turbo,setSound(v){prefs.sound=!!v;persist();return prefs.sound},setTurbo(v){prefs.turbo=!!v;persist();return prefs.turbo},toggleSound(){return this.setSound(!prefs.sound)},toggleTurbo(){return this.setTurbo(!prefs.turbo)},playTone:tone};
})();
