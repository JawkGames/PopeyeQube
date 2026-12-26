import {Capacitor} from "@capacitor/core";
const native=Capacitor.isNativePlatform();
const byId=id=>document.getElementById(id);
let count=0,button;
export const soundSymbol=m=>["🔊","🔉","🔇"][m]||"🔊";
export function loadingStep(){count++;setProgress(Math.min(.85,count*.42))}
function setProgress(value){const node=byId("jawk-loading-cover");if(node){node.style.setProperty("--load",(value*100)+"%");node.setAttribute("aria-valuenow",String(Math.round(value*100)));}}
export async function loadingDone(){const image=byId("jawk-loading-cover")?.querySelector("img");if(image?.decode)await image.decode().catch(()=>{});setProgress(1);await new Promise(resolve=>{let id=setTimeout(resolve,130);requestAnimationFrame(()=>requestAnimationFrame(()=>{clearTimeout(id);resolve()}))})}
function update(){if(!button)return;const full=!!(document.fullscreenElement||document.webkitFullscreenElement);button.setAttribute("aria-pressed",String(full));button.textContent=full?"⊡":"⛶";button.title=full?"Exit fullscreen (O)":"Fullscreen (O)";
 const hud=byId("hud"),top=Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--banner-height"))||0;
 const rect=hud&&!hud.hidden?hud.getBoundingClientRect():null;
 button.style.top=rect&&rect.top<innerHeight/3?Math.max(top+8,rect.bottom+6)+"px":"calc(max(8px,env(safe-area-inset-top)) + "+top+"px)";
}
async function fullscreen(){if(native)return;try{if(document.fullscreenElement||document.webkitFullscreenElement){await (document.exitFullscreen?.()??document.webkitExitFullscreen?.());return}
 const root=document.documentElement,request=root.requestFullscreen||root.webkitRequestFullscreen;
 if(!request){button.title="Fullscreen is unavailable in this browser";return}await request.call(root);try{await screen.orientation?.lock?.("portrait")}catch{} }catch{}update()}
export function initUI(){document.documentElement.classList.toggle("jawk-native",native);
 if(native)return;button=document.createElement("button");button.id="jawk-fullscreen";button.type="button";button.setAttribute("aria-label","Fullscreen (O)");button.addEventListener("click",fullscreen);document.body.append(button);update();
 document.addEventListener("fullscreenchange",update);document.addEventListener("webkitfullscreenchange",update);window.addEventListener("resize",update);window.addEventListener("keydown",e=>{if(e.code==="KeyO"&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();fullscreen()}});
 if(typeof ResizeObserver!=="undefined"){const observer=new ResizeObserver(update);observer.observe(byId("hud"));const banner=byId("banner-slot");if(banner)observer.observe(banner)}
 if(typeof MutationObserver!=="undefined")new MutationObserver(update).observe(byId("hud"),{attributes:true,attributeFilter:["hidden"]});
}
