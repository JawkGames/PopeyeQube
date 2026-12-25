import { TOTAL } from "./sim/levels.js";
const base=()=>({open:0,stars:{},score:{},coins:0,skin:"sailor",owned:["sailor"],hearts:0,audio:0,language:"en",daily:""});
let s=base();try{const x=JSON.parse(localStorage.getItem("popeye-qube-save-v1")||"null");if(x&&typeof x==="object")s={...s,...x}}catch{}
export const SAVE=s;
export function save(){try{localStorage.setItem("popeye-qube-save-v1",JSON.stringify(SAVE))}catch{}}
export function win(idx,score,stars,cargo){SAVE.stars[idx]=Math.max(SAVE.stars[idx]||0,stars);SAVE.score[idx]=Math.max(SAVE.score[idx]||0,score);SAVE.open=Math.min(TOTAL-1,Math.max(SAVE.open,idx+1));SAVE.coins+=cargo;save()}
