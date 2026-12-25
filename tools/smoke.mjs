import assert from "node:assert/strict";import {openBrowser,wait} from "./browser.mjs";
const b=await openBrowser(),{page,errors}=b;
try{
 await page.goto(b.url);await wait(page,()=>window.__QA?.state==="home");await page.getByRole("button",{name:"Play",exact:true}).click();await page.getByRole("button",{name:"Play",exact:true}).click();await wait(page,()=>window.__QA.state==="playing");
 await page.keyboard.press("ArrowDown");await wait(page,()=>window.__QA.run.p.x===1);assert.equal(await page.evaluate(()=>window.__QA.run.complete),2);await page.getByRole("button",{name:"Jump southwest"}).tap();await wait(page,()=>window.__QA.run.p.z===1);await page.keyboard.press("Space");await wait(page,()=>window.__QA.run.p.golden>0);
 await page.keyboard.press("Escape");await wait(page,()=>window.__QA.state==="pause");await page.getByRole("button",{name:"Resume",exact:true}).click();await wait(page,()=>window.__QA.state==="playing");
 for(const i of [0,5,10,15,20,25,29]){await page.evaluate(i=>window.__QA.start(i),i);await wait(page,i=>window.__QA.run.index===i&&window.__QA.run.time>.1,i);assert.equal(await page.evaluate(()=>window.__QA.view.renderer.info.render.calls>0),true)}
 await page.evaluate(()=>window.__QA.forceLost());await wait(page,()=>window.__QA.state==="lost");await page.getByRole("button",{name:/Watch ad.*Continue/}).click();await wait(page,()=>window.__QA.state==="playing");assert.equal(await page.evaluate(()=>window.__QA.run.continues),1);
 if(errors.length)throw Error(errors.join("\n"));console.log("Browser smoke: tutorial, jump keys, touch, power, pause, seven scenes and rewarded continue passed.");
}finally{await b.close()}
