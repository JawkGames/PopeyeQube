import test from "node:test";import assert from "node:assert/strict";
import {Run} from "../src/sim/game.js";import {level,TOTAL,DIRS,pathTo,neighbors} from "../src/sim/levels.js";
const advance=(r,t)=>{for(let n=0;n<Math.ceil(t*60)&&r.status==="play";n++)r.step(1/60)};
function moveTo(r,t){const dx=t.x-r.p.x,dz=t.z-r.p.z;const d=DIRS.findIndex(([x,z])=>dx===x&&dz===z);assert(d>=0);assert(r.move(d));advance(r,.28)}
for(let i=0;i<TOTAL;i++)test("stage "+(i+1)+" legal connected layout and stamp solver",()=>{
 const l=level(i),r=new Run(i);assert.equal(new Set(l.tiles.map(t=>t.id)).size,l.tiles.length);assert.equal(l.tiles.filter(t=>t.seal).length,l.boss?3:0);
 for(const t of r.tiles)assert(pathTo(r.map,r.tiles[0],t)!==null);
 let c=0;while(r.status==="play"&&c++<1600){
  if(r.p.hurt>0){advance(r,.55);continue}
  let incomplete=r.tiles.filter(t=>t.paint<t.hits);const nonSeals=incomplete.filter(t=>!t.seal);
  if(nonSeals.length>2)incomplete=nonSeals;
  let near=incomplete.map(t=>({t,path:pathTo(r.map,r.tile,t)})).sort((a,b)=>a.path.length-b.path.length||a.t.paint-b.t.paint)[0];if(!near)break;
  const enemyNear=r.enemies.some(e=>Math.abs(e.rx-r.p.x)+Math.abs(e.rz-r.p.z)<1.5);
  const useful=[r.tile,...neighbors(r.tile,r.map)].filter(t=>t.paint<t.hits).length;
  if(r.spins>0&&(enemyNear&&r.p.inv<1||useful>=3||r.p.hearts===1&&r.p.inv<1)){r.power();advance(r,.02);continue}
  const next=near.path[0]||neighbors(r.tile,r.map).sort((a,b)=>a.paint-b.paint)[0];
  if(r.hazard(next)&&r.p.inv<=0){advance(r,.35);continue}
  moveTo(r,next);
  if(r.status==="lost"&&r.continues===0)assert(r.continueRun());
 }
 assert.equal(r.status,"won",JSON.stringify({stage:i+1,paint:r.complete,total:r.tiles.length,life:r.p.hearts,remaining:r.remaining,moves:r.moves,seal:r.bossHP}));
 assert.equal(r.complete,r.tiles.length);assert.equal(r.bossHP,0);assert(r.remaining>0);
});
test("fall costs a life and returns to a valid crate",()=>{const r=new Run(0);assert(r.move(2));advance(r,.4);assert.equal(r.p.hearts,2);assert.equal(r.tile.id,"0,0");assert(r.p.inv>0)});
test("spinach stamps neighboring crates and is consumed",()=>{const r=new Run(0);assert(r.power());assert.equal(r.spins,0);assert.equal(r.complete,3);assert(r.p.golden>0);assert.equal(r.power(),false)});
test("time out and reward resume preserve board and cap one continue",()=>{const r=new Run(0);r.move(0);advance(r,.3);assert(r.complete>=2);const count=r.complete;r.remaining=.02;advance(r,.1);assert.equal(r.status,"lost");assert(r.continueRun());assert.equal(r.complete,count);assert.equal(r.p.hearts,r.p.maxHearts);r.remaining=.01;advance(r,.1);assert.equal(r.status,"lost");assert.equal(r.continueRun(),false)});
