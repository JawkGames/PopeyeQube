import {openBrowser,wait} from "./browser.mjs";const b=await openBrowser(3),{page,errors}=b;
try{await page.goto(b.url);await wait(page,()=>window.__QA?.state==="home");
for(const [n,i] of [0,5,10,15,20,25,29].entries()){
 await page.evaluate(i=>{window.__QA.freeze(false);window.__QA.start(i)},i);
 await page.keyboard.press("ArrowDown");await wait(page,()=>window.__QA.run.p.x===1);
 await page.keyboard.press("ArrowLeft");await wait(page,()=>window.__QA.run.p.z===1);
 await page.keyboard.press("ArrowUp");await wait(page,()=>window.__QA.run.p.x===0);
 await wait(page,()=>!document.getElementById("toast").classList.contains("on"));
 await page.evaluate(()=>window.__QA.freeze(true));
 await page.screenshot({timeout:90000,path:"store/gameplay-"+String(n+1).padStart(2,"0")+".jpg",type:"jpeg",quality:91});
}
if(errors.length)throw Error(errors.join("\n"));console.log("7 real game captures verified");
}finally{await b.close()}
