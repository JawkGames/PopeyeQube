import { level,DIRS,key,neighbors,pathTo } from "./levels.js";
const lerp=(a,b,t)=>a+(b-a)*t;
export class Run{
 constructor(index,opts={}){
  this.level=level(index);this.index=index;this.tiles=this.level.tiles.map(t=>({...t,paint:0,flash:0,charged:false,claimed:false}));this.map=new Map(this.tiles.map(t=>[t.id,t]));
  const apex=this.tiles[0];this.p={x:0,z:0,rx:0,rz:0,ry:0,dir:1,yaw:.75,inv:0,hurt:0,golden:0,state:"idle",hearts:3,maxHearts:3+(opts.hearts||0),combo:0,punch:0};
  this.p.hearts=this.p.maxHearts;this.maxTime=this.level.time;this.remaining=this.maxTime;this.time=0;this.score=0;this.coins=0;this.spins=1;this.moves=0;this.streak=0;this.status="play";this.events=[];this.continues=0;this.jump=null;this.enemies=this.level.enemies.map(e=>({...e,rx:e.x,rz:e.z,fromX:e.x,fromZ:e.z,toX:e.x,toZ:e.z,elapsed:0,moving:false,next:e.phase}));this.bossHP=this.level.boss?3:0;this.bossFlash=0;this.bossTimer=11;this.hazardTimer=0;this.anchor=apex.id;this.stamp(apex);
 }
 get complete(){return this.tiles.reduce((s,t)=>s+(t.paint===t.hits?1:0),0)}
 get ready(){return this.status==="play"&&!this.jump&&!this.p.hurt}
 get progress(){return this.complete/this.tiles.length}
 get tile(){return this.map.get(key(this.p.x,this.p.z))}
 event(name,meta){this.events.push({name,...meta})}
 stamp(t,fromPower=false){
  if(!t)return;
  if(t.paint<t.hits){t.paint++;t.flash=.35;this.streak++;this.score+=100+Math.min(100,this.streak*5);this.event("stamp",{tile:t.id});if(t.paint===t.hits){this.score+=75;this.event("paint",{tile:t.id});}}
  if(t.paint===t.hits&&t.seal&&!t.charged){t.charged=true;this.bossHP=Math.max(0,this.bossHP-1);this.score+=350;this.bossFlash=1.3;this.event("seal",{tile:t.id});}
  if(!fromPower&&!t.claimed&&t.bonus){t.claimed=true;if(t.bonus==="spinach"){this.spins=Math.min(3,this.spins+1);this.event("spinach")}else{this.coins+=3;this.score+=150;this.event("coin")}}
  if(this.complete===this.tiles.length&&this.bossHP===0&&this.status==="play"){this.status="won";this.score+=Math.floor(this.remaining)*10+this.p.hearts*250;this.coins+=8+this.level.world*2;this.p.state="win";this.event("win")}
 }
 move(dir){
  if(!this.ready||!Number.isInteger(dir)||dir<0||dir>3)return false;const [dx,dz]=DIRS[dir],p=this.p,x=p.x+dx,z=p.z+dz;
  this.jump={x0:p.x,z0:p.z,x,z,t:0,duration:.26,valid:this.map.has(key(x,z))};this.moves++;p.state="jump";p.yaw=[Math.PI/2,0,-Math.PI/2,Math.PI][dir];p.dir=1;p.vy=8;this.event("jump");return true;
 }
 power(){if(this.status!=="play"||this.spins<1||this.jump)return false;this.spins--;this.p.golden=5;this.p.inv=5;this.event("power");const t=this.tile;for(const v of [t,...neighbors(t,this.map)])this.stamp(v,true);return true}
 harm(kind){
  if(this.status!=="play"||this.p.inv>0&&kind!=="fall")return;
  this.p.hearts--;this.streak=0;this.p.hurt=.52;this.p.inv=2.7;this.p.state=kind==="fall"?"fall":"hurt";this.event(kind);
  if(this.p.hearts<=0){this.status="lost";this.p.state="dead";this.event("lost");return}
  if(kind==="fall"){const t=this.map.get(this.anchor)||this.tiles[0];this.p.x=t.x;this.p.z=t.z;this.p.rx=t.x;this.p.rz=t.z;this.p.ry=0}
 }
 hazard(t){return t&&t.kind==="hazard"&&((this.time+ t.x*.7+t.z*.53)%5.5)>4.25}
 step(dt){
  this.events=[];if(this.status!=="play")return;dt=Math.min(.1,Math.max(0,dt));this.time+=dt;this.remaining-=dt;const p=this.p;
  this.bossFlash=Math.max(0,this.bossFlash-dt);p.inv=Math.max(0,p.inv-dt);p.golden=Math.max(0,p.golden-dt);p.hurt=Math.max(0,p.hurt-dt);for(const t of this.tiles)t.flash=Math.max(0,t.flash-dt);
  if(this.remaining<=0){this.remaining=0;this.status="lost";p.state="dead";this.event("timeout");return}
  if(this.jump){const j=this.jump;j.t+=dt;const q=Math.min(1,j.t/j.duration);p.rx=lerp(j.x0,j.x,q);p.rz=lerp(j.z0,j.z,q);p.ry=Math.sin(q*Math.PI)*.88; if(q===1){this.jump=null;p.ry=0;if(j.valid){p.x=j.x;p.z=j.z;const t=this.tile;if(t.kind==="normal")this.anchor=t.id;this.stamp(t);if(this.hazard(t))this.harm("shock");if(this.status==="play")p.state=p.hurt?"hurt":"idle"}else{this.harm("fall");if(this.status==="play"){const t=this.map.get(this.anchor)||this.tiles[0];p.x=t.x;p.z=t.z;p.rx=t.x;p.rz=t.z;}}}}
  else if(!p.hurt)p.state="idle";
  if(this.status!=="play")return;
  if(p.golden<=0){
   for(const e of this.enemies){if(e.moving){e.elapsed+=dt; const q=Math.min(1,e.elapsed/.42);e.rx=lerp(e.fromX,e.toX,q);e.rz=lerp(e.fromZ,e.toZ,q);if(q===1){e.moving=false;e.x=e.toX;e.z=e.toZ;const t=this.map.get(key(e.x,e.z));if(e.reset&&t&&!t.seal&&t.paint>0&&t.id!==this.anchor){t.paint--;this.event("reset",{tile:t.id})}}}
   else if(this.time>=e.next){const t=this.map.get(key(e.x,e.z)),ns=neighbors(t,this.map);let dest; if(e.kind==="crab")dest=[...ns].sort((a,b)=>Math.abs(a.x-p.x)+Math.abs(a.z-p.z)-(Math.abs(b.x-p.x)+Math.abs(b.z-p.z)))[0];else if(e.kind==="roller")dest=ns[Math.floor((this.time*3+e.id)%ns.length)];else dest=[...ns].sort((a,b)=>b.paint-a.paint)[0]; if(dest){e.fromX=e.x;e.fromZ=e.z;e.toX=dest.x;e.toZ=dest.z;e.moving=true;e.elapsed=0} e.next=this.time+e.period;}
   if(!this.jump&&Math.abs(e.rx-p.x)+Math.abs(e.rz-p.z)<.23)this.harm("enemy");}
  }
  if(this.level.boss&&this.bossHP>0){this.bossTimer-=dt;if(this.bossTimer<0){this.bossTimer=10.5-this.level.world*.6;const ring=this.tiles.filter(t=>t.seal&&t.charged);const t=ring[ring.length-1];if(t&&p.golden<=0){t.charged=false;t.paint=Math.max(0,t.paint-1);this.bossHP++;this.event("bossReset",{tile:t.id});this.bossFlash=1.2;}}}
 }
 continueRun(){if(this.status!=="lost"||this.continues>=1)return false;this.continues++;this.remaining=Math.max(50,this.remaining+30);this.p.hearts=this.p.maxHearts;this.p.inv=3;this.p.hurt=0;this.jump=null;this.p.state="idle";const t=this.map.get(this.anchor)||this.tiles[0];this.p.x=t.x;this.p.z=t.z;this.p.rx=t.x;this.p.rz=t.z;this.p.ry=0;this.spins=Math.max(1,this.spins);this.status="play";return true}
 stars(){return this.continues?1:this.p.hearts===this.p.maxHearts&&this.remaining>this.maxTime*.3?3:2}
}
