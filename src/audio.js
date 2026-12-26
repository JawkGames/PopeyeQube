// Original procedural cargo-puzzle jingle and sounds. No external soundtrack.
let ctx,master,music,fx,mode=0,timer,step=0,duck=false;
const seq=[0,7,4,9,2,5,11,7,0,3,8,10,5,2,7,4],roots=[48,53,50,55];
function note(m,len=.14,vol=.09,type="triangle",gain=fx,when=0){if(!ctx||!gain||blocked()||mode===2||(gain===music&&mode!==0)||ctx.state!=="running")return;let t=ctx.currentTime+when,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(440*2**((m-69)/12),t);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g);g.connect(gain);track(o,gain);o.start(t);o.stop(t+len+.012)}
function tick(){if(!ctx||mode)return;const r=roots[Math.floor(step/8)%4];note(r+seq[step%16]+12,.16,.045,"triangle",music);if(step%4===0)note(r-12,.27,.05,"sine",music);step++}

const voices=new Map();
let hidden=typeof document!=="undefined"&&document.hidden,blurred=false,nativeInactive=false,pageAway=false,interval=null;
const blocked=()=>hidden||blurred||nativeInactive||pageAway||duck;
function stopVoices(onlyMusic=false){for(const [o,bus] of voices)if(!onlyMusic||bus===music){try{o.stop()}catch{}try{o.disconnect()}catch{}voices.delete(o)}}
function track(o,bus){voices.set(o,bus);o.addEventListener("ended",()=>voices.delete(o),{once:true})}
function refresh(){if(!ctx||!master||!music||!fx)return;const mute=blocked()||mode===2;
 master.gain.value=mute?0:.72;music.gain.value=mode===0&&!mute?.24:0;fx.gain.value=!mute?.7:0;
 if(mute)stopVoices();else if(mode===1)stopVoices(true);
 if(!mute&&mode===0&&interval===null)interval=setInterval(tick,265);
 else if((mute||mode!==0)&&interval!==null){clearInterval(interval);interval=null}
 if(!mute&&ctx.state==="suspended")ctx.resume().catch(()=>{});
}
function lifecycle(){if(typeof window==="undefined")return;
 document.addEventListener("visibilitychange",()=>{hidden=document.hidden;refresh()});
 window.addEventListener("blur",()=>{blurred=true;refresh()});
 window.addEventListener("focus",()=>{blurred=false;refresh()});
 window.addEventListener("pagehide",()=>{pageAway=true;refresh()});
 window.addEventListener("pageshow",()=>{pageAway=false;hidden=document.hidden;refresh()});
 window.addEventListener("jawk-app-inactive",()=>{nativeInactive=true;refresh()});
 window.addEventListener("jawk-app-active",()=>{nativeInactive=false;blurred=false;hidden=document.hidden;refresh()});
 document.addEventListener("pause",()=>{nativeInactive=true;refresh()});
 document.addEventListener("resume",()=>{nativeInactive=false;blurred=false;hidden=document.hidden;refresh()});
}
lifecycle();
export function audioStart(){if(blocked())return;if(!ctx){try{ctx=new(window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();music=ctx.createGain();fx=ctx.createGain();music.connect(master);fx.connect(master);master.connect(ctx.destination)}catch{return}}refresh()}
export function audioMode(m){mode=[0,1,2].includes(m)?m:0;refresh()}
export function audioDuck(v){duck=!!v;refresh()}
export const audioStatus=()=>({mode,blocked:blocked(),music:music?.gain.value??0,fx:fx?.gain.value??0,master:master?.gain.value??0,voices:voices.size,timer:interval!==null});
export function cue(k){if(mode===2)return;switch(k){case"jump":note(57,.13,.09);break;case"stamp":note(68,.15,.11);break;case"paint":note(81,.13,.1);break;case"coin":note(84,.18,.09,"sine");break;case"spinach":case"power":note(60,.22,.12);note(72,.25,.08,"triangle",fx,.12);break;case"seal":note(50,.22,.12);note(70,.25,.1,"triangle",fx,.1);break;case"enemy":case"fall":case"shock":note(36,.24,.16,"sawtooth");break;case"win":[60,65,69,74].forEach((n,i)=>note(n,.34,.13,"triangle",fx,i*.1));break;case"lost":note(43,.35,.1);note(34,.5,.1,"triangle",fx,.25);break;}}
