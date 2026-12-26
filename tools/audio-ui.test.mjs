import test from "node:test";
import assert from "node:assert/strict";
const windowFake=new EventTarget(),docFake=new EventTarget();docFake.hidden=false;
class Osc extends EventTarget {frequency={value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}};connect(){} disconnect(){} start(){} stop(){}}
class Context {currentTime=1;state="running";createGain(){return {gain:{value:1,setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}}createOscillator(){return new Osc}destination={};resume(){this.state="running";return Promise.resolve()}}
globalThis.document=docFake;globalThis.window=Object.assign(windowFake,{AudioContext:Context});
const {audioMode,audioStart,audioDuck,audioStatus,cue}=await import("../src/audio.js");
const fire=(emitter,name)=>emitter.dispatchEvent(new Event(name));
test("saved three-state preference, complete background and ad silence",()=>{
 try{
  audioMode(2);audioStart();assert.equal(audioStatus().master,0);assert.equal(audioStatus().timer,false);
  audioMode(0);assert.ok(audioStatus().music>0&&audioStatus().fx>0);assert.equal(audioStatus().timer,true);
  audioMode(1);assert.equal(audioStatus().music,0);assert.ok(audioStatus().fx>0);assert.equal(audioStatus().timer,false);
  audioMode(2);assert.equal(audioStatus().master,0);assert.equal(audioStatus().fx,0);
  audioMode(0);audioDuck(true);assert.equal(audioStatus().master,0);assert.equal(audioStatus().timer,false);
  cue("power");assert.equal(audioStatus().voices,0);audioDuck(false);assert.ok(audioStatus().music>0);
  docFake.hidden=true;fire(docFake,"visibilitychange");assert.equal(audioStatus().master,0);
  docFake.hidden=false;fire(docFake,"visibilitychange");assert.ok(audioStatus().music>0);
  fire(windowFake,"blur");assert.equal(audioStatus().master,0);fire(windowFake,"focus");assert.ok(audioStatus().music>0);
  fire(windowFake,"jawk-app-inactive");assert.equal(audioStatus().master,0);
  fire(windowFake,"focus");assert.equal(audioStatus().master,0);
  fire(windowFake,"jawk-app-active");assert.ok(audioStatus().master>0);
  fire(windowFake,"pagehide");assert.equal(audioStatus().master,0);
  fire(windowFake,"pageshow");assert.ok(audioStatus().master>0);
 }finally{audioMode(2)}
});
