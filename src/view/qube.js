import {T} from "./core.js";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import {Hero} from "./hero.js";
const SP=1.28,STEP=.77,TAU=Math.PI*2;
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a));
const C=(v)=>new T.Color(v);
const mat=(color,roughness=.65,metalness=.1)=>new T.MeshStandardMaterial({color,roughness,metalness});
const geometry={box:new T.BoxGeometry(1,1,1),cube:new RoundedBoxGeometry(1,1,1,3,.055),cyl:new T.CylinderGeometry(1,1,1,16),cone:new T.ConeGeometry(1,1,12),ball:new T.SphereGeometry(1,16,12),ring:new T.TorusGeometry(1,.09,8,24)};
function mesh(g,m,p,x,y,z,sx=1,sy=1,sz=1){const o=new T.Mesh(geometry[g]||g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
function rand(s){return()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296}
function texture(theme){
 const c=document.createElement("canvas");c.width=c.height=256;const g=c.getContext("2d"),r=rand(841+theme.base),b="#"+theme.base.toString(16).padStart(6,"0");g.fillStyle=b;g.fillRect(0,0,256,256);
 for(let i=0;i<500;i++){g.strokeStyle="rgba("+(i%2?"255,226,192":"12,18,28")+","+(r()*.12)+")";g.lineWidth=r()*2+1;const x=r()*256,y=r()*256;g.beginPath();g.moveTo(x,y);g.lineTo(theme.kind==="ice"?x+r()*25:x+r()*88,y+r()*3);g.stroke()}
 g.strokeStyle="rgba(16,20,31,.32)";g.lineWidth=5;g.strokeRect(2,2,252,252);g.lineWidth=2;for(let x=64;x<256;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,256);g.stroke()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function waterTexture(theme){
 const c=document.createElement("canvas");c.width=c.height=512;const g=c.getContext("2d"),r=rand(1266+theme.sea);g.fillStyle="#"+theme.sea.toString(16).padStart(6,"0");g.fillRect(0,0,512,512);
 for(let j=0;j<950;j++){const x=r()*512,y=r()*512,w=12+r()*55;g.strokeStyle=j%3===0?"rgba(196,241,237,.16)":"rgba(6,31,62,.11)";g.lineWidth=.7+r()*1.7;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+w*.32,y-2,x+w*.65,y+3,x+w,y);g.stroke()}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(10,10);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function emblemTexture(){
 const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d");g.clearRect(0,0,128,128);g.strokeStyle="#fff3b9";g.lineWidth=9;g.lineCap="round";g.beginPath();g.arc(64,28,11,0,TAU);g.moveTo(64,40);g.lineTo(64,99);g.moveTo(46,51);g.lineTo(82,51);g.arc(64,70,29,0.2,Math.PI-.2);g.stroke();g.fillStyle="#fff3b9";for(const q of [-1,1]){g.beginPath();g.moveTo(64+34*q,64);g.lineTo(64+18*q,83);g.lineTo(64+36*q,85);g.fill()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
export class QubeView{
 constructor(canvas,skin){
  this.canvas=canvas;this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.18;
  this.scene=new T.Scene();this.camera=new T.OrthographicCamera(-5,5,6,-6,.1,110);
  this.ambient=new T.HemisphereLight(0xf2f3ff,0x4d4a5a,2.3);this.scene.add(this.ambient);
  this.sun=new T.DirectionalLight(0xffd8ad,3.1);this.sun.position.set(-8,15,10);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024);Object.assign(this.sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.5,far:36});this.sun.shadow.bias=-.0007;this.scene.add(this.sun,this.sun.target);
  this.rim=new T.DirectionalLight(0x7ecbff,1.05);this.rim.position.set(8,5,-10);this.scene.add(this.rim);
  this.hero=new Hero(skin);this.hero.root.scale.setScalar(.95);this.scene.add(this.hero.root);
  this.emblem=new T.MeshBasicMaterial({map:emblemTexture(),transparent:true,depthWrite:false,opacity:.75});
  this.shadowMat=new T.MeshBasicMaterial({color:0x172037,transparent:true,opacity:.28,depthWrite:false});this.heroShadow=new T.Mesh(new T.CircleGeometry(.34,24),this.shadowMat);this.heroShadow.rotation.x=-Math.PI/2;this.scene.add(this.heroShadow);
  this.board=new T.Group();this.scene.add(this.board);this.owned=[];this.time=0;this.fps=0;this.frames=0;this.quality=2;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.resize();
  window.addEventListener("resize",()=>this.resize());
 }
 resize(){const w=this.canvas.clientWidth||innerWidth,h=this.canvas.clientHeight||innerHeight;this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,[1,1.25,1.65][this.quality]));this.renderer.setSize(w,h,false);if(this.run)this.frameCamera()}
 frameCamera(){
  const n=this.run.level.n,mid=(n-1)*SP*.38,targetY=(n-1)*STEP*.48+1;
  const center=new T.Vector3(mid,targetY,mid);this.camera.position.copy(center).add(new T.Vector3(13,14.3,13));this.camera.lookAt(center);const aspect=this.canvas.clientWidth/Math.max(1,this.canvas.clientHeight);const halfWidth=(n-1)*SP*.73+1.3,halfHeight=Math.max(4.5,halfWidth/Math.max(.32,aspect));this.camera.left=-halfHeight*aspect;this.camera.right=halfHeight*aspect;this.camera.top=halfHeight;this.camera.bottom=-halfHeight;this.camera.updateProjectionMatrix();
 }
 pos(x,z){const n=this.run.level.n;return new T.Vector3(x*SP,(n-1-x-z)*STEP+1.08,z*SP)}
 own(m){this.owned.push(m);return m}
 clear(){this.scene.remove(this.board);for(const m of this.owned)m.dispose?.();this.owned=[];this.board=new T.Group();this.scene.add(this.board)}
 build(run){
  this.run=run;this.clear();const {theme,n}=run.level;this.scene.background=C(theme.sky);this.scene.fog=new T.Fog(theme.fog,15,65);this.sun.color.set(theme.kind==="storm"?0xa7c9ff:0xffdfb8);this.sun.intensity=theme.kind==="storm"?2.0:3.1;this.sun.target.position.set(n*SP*.37,1,n*SP*.37);
  this.tiles=new Map();const tex=this.own(texture(theme)),body=this.own(new T.MeshStandardMaterial({map:tex,roughness:theme.kind==="ice"?.33:.65,metalness:theme.kind==="forge"?.3:.04})),brass=this.own(mat(theme.accent,.42,.52)),trim=this.own(mat(0x28364b,.7,.25)),dark=this.own(mat(theme.base,.8,.12)),white=this.own(mat(0xfff1d1,.48)),green=this.own(mat(0x429954,.43)),red=this.own(mat(0xd85a42,.4));
  // Offsets are true stacked blocks; alignment and clear gaps preserve the puzzle silhouette.
  for(const t of run.tiles){
   const p=this.pos(t.x,t.z),g=new T.Group();g.position.copy(p);this.board.add(g);
   const depth=p.y-.31;mesh("cube",body,g,0,-depth/2,0,1.14,depth,1.14);
   mesh("cube",trim,g,0,-.10,0,1.20,.23,1.20);
   const topmat=this.own(mat(theme.base,.48,.18));const lid=mesh("cube",topmat,g,0,.025,0,1.11,.18,1.11);
   for(const x of [-.48,.48])for(const z of [-.48,.48])mesh("cyl",brass,g,x,.14,z,.048,.04,.048);
   const stamp=new T.Mesh(new T.PlaneGeometry(.70,.70),this.emblem);stamp.rotation.x=-Math.PI/2;stamp.position.y=.125;g.add(stamp);this.owned.push(stamp.geometry);stamp.visible=false;
   const pip=[];for(let j=0;j<t.hits;j++){const q=mesh("ball",white,g,(j-(t.hits-1)/2)*.19,.15,.36,.04,.025,.04);pip.push(q)}
   let seal=null,hazard=null,bonus=null;
   if(t.seal){seal=mesh("ring",brass,g,0,.18,0,.32,.32,.32);seal.rotation.x=Math.PI/2;mesh("ball",brass,g,0,.24,0,.14,.11,.14)}
   if(t.kind==="hazard"){hazard=mesh("ring",red,g,0,.19,0,.41,.41,.41);hazard.rotation.x=Math.PI/2;hazard.visible=false;}
   if(t.bonus){bonus=new T.Group();bonus.position.set(0,.34,0);g.add(bonus);if(t.bonus==="spinach"){mesh("cyl",green,bonus,0,0,0,.18,.32,.18);for(const y of [-.16,.16])mesh("cyl",brass,bonus,0,y,0,.185,.04,.185);mesh("cube",white,bonus,0,0,.175,.15,.14,.025)}else{mesh("cyl",brass,bonus,0,0,0,.17,.065,.17).rotation.x=Math.PI/2;mesh("ring",white,bonus,0,0,.041,.103,.103,.103)}}
   // Readable corner details and a thin ring on a correctly stamped crate.
   const glowMat=this.own(new T.MeshBasicMaterial({color:theme.accent,transparent:true,opacity:0,depthWrite:false}));
   const glow=mesh("ring",glowMat,g,0,.16,0,.48,.48,.48);glow.rotation.x=Math.PI/2;glow.castShadow=false;
   this.tiles.set(t.id,{g,lid,topmat,stamp,pip,hazard,bonus,seal,glow,glowMat});
  }
  // Ocean, foamy wave lines and themed harbour silhouettes around the board.
  this.scenery(theme,n,body,brass,trim,dark,white);
  this.enemyMeshes=run.enemies.map(e=>this.enemy(e,theme,brass,trim,red,white));
  this.boss=run.level.boss?this.makeBoss(theme,brass,trim,red,white):null;
  this.frameCamera();this.sync(0,run);
 }
 scenery(theme,n,body,brass,trim,dark,white){
  const r=rand(340+this.run.level.world*77);this.waterTex=this.own(waterTexture(theme));this.waterMat=this.own(new T.MeshStandardMaterial({map:this.waterTex,color:0xffffff,roughness:.42,metalness:.14}));const water=mesh("box",this.waterMat,this.board,n*SP*.5,-.29,n*SP*.5,100,.2,100);water.castShadow=false;
  const foam=this.own(new T.MeshBasicMaterial({color:0xc3e8e7,transparent:true,opacity:.26}));this.waves=[];
  for(let i=0;i<32;i++){const x=(r()-.5)*38,z=(r()-.5)*34;if(x>-1&&x<n*SP+2&&z>-1&&z<n*SP+2)continue;const q=mesh("box",foam,this.board,x,-.16,z,1+r()*3,.012,.05+r()*.08);q.rotation.y=r()*.42;this.waves.push([q,x,z,r()*8])}
  const mountain=this.own(mat(theme.fog,.9,.02)),light=this.own(mat(theme.accent,.5)),stone=this.own(mat(theme.kind==="ice"?0xc7edf3:0x665b5d,.9));
  for(let i=0;i<13;i++){const a=i/13*TAU,rr=15+r()*8,x=Math.cos(a)*rr,z=Math.sin(a)*rr;if(x>0&&z>0)continue;const h=1.5+r()*4;mesh("cone",mountain,this.board,x,h*.15,z,2+r()*4,h,2+r()*3);}
  const dock=(x,z,w=5,d=2)=>{mesh("cube",body,this.board,x,.28,z,w,.55,d);for(const a of [-1,1])for(const b of [-1,1])mesh("cyl",trim,this.board,x+a*w*.43,.3,z+b*d*.42,.13,1.3,.13);for(let a=-w*.4;a<w*.4;a+=.45)mesh("box",trim,this.board,x+a,.58,z,.035,.02,d)};
  dock(-3.8,1.5,4.8,2.4);dock(2.0,-4.0,4.0,2.3);dock(-5.2,-4.9,4.2,3);
  for(let i=0;i<10;i++){const x=-2.2-r()*4,z=(r()-.1)*4;mesh("cube",body,this.board,x,.9,z,.6,.66,.6);if(i%3===0)mesh("cube",body,this.board,x,1.55,z,.55,.62,.55);}
  if(theme.kind==="forge"){for(let i=0;i<4;i++){const x=-3-i*.9,z=-4-r()*2,h=2+r()*3;mesh("cyl",dark,this.board,x,h/2,z,.4,h,.4);mesh("cyl",brass,this.board,x,h,z,.49,.2,.49);for(let k=0;k<3;k++)mesh("ball",mountain,this.board,x+.18*k,h+.6+k*.6,z,.4+k*.13,.36,.4+k*.13);}}
  else if(theme.kind==="jungle"){const leaf=this.own(mat(0x357647,.9));for(let i=0;i<5;i++){const x=-6+r()*3,z=-3+r()*4,h=2+r()*2;mesh("cyl",dark,this.board,x,h*.5,z,.14,h,.16);for(let j=0;j<7;j++){const a=j/7*TAU,o=mesh("cone",leaf,this.board,x+Math.sin(a)*.45,h,z+Math.cos(a)*.45,.27,1.2,.33);o.rotation.z=Math.sin(a)*1.25;o.rotation.x=Math.cos(a)*1.25}}}
  else if(theme.kind==="ice"){for(let i=0;i<7;i++){const x=-4-r()*3,z=-4+r()*5;mesh("cone",stone,this.board,x,.95+r(),z,.9,2+r()*1.5,1.1)}}
  else { // lighthouses, mast and shipping crane silhouettes
   const x=-5,z=-3.6;mesh("cyl",stone,this.board,x,2.25,z,.8,4.5,.8);mesh("cyl",trim,this.board,x,3.1,z,.84,.65,.84);mesh("cyl",brass,this.board,x,4.7,z,1,.35,1);mesh("cyl",light,this.board,x,5.05,z,.6,.5,.6);mesh("cone",trim,this.board,x,5.6,z,1,0.8,1);
  }
  const crane=new T.Group();crane.position.set(2,-.05,-4.1);this.board.add(crane);mesh("box",trim,crane,0,2,0,.37,4,.37);mesh("box",brass,crane,1,4,0,2.6,.23,.24);mesh("box",trim,crane,2.2,2.95,0,.04,2,.04);mesh("cube",body,crane,2.2,1.9,0,.58,.52,.58);
  const boat=new T.Group();boat.position.set(4,.05,-7);boat.rotation.y=-.4;this.board.add(boat);mesh("cube",body,boat,0,.14,0,2.4,.55,1.0);mesh("cube",white,boat,-.3,.72,0,.96,.7,.7);mesh("cyl",trim,boat,.15,1.6,0,.06,1.45,.06);mesh("box",brass,boat,.46,2,.05,.65,.38,.04);
 }
 enemy(e,theme,brass,trim,red,white){
  const g=new T.Group();this.board.add(g);let body=this.own(mat(e.kind==="crab"?0xae5441:e.kind==="roller"?0x9a602c:0x61768c,.42,.33));
  if(e.kind==="crab"){mesh("ball",body,g,0,.24,0,.35,.2,.26);for(const s of [-1,1]){mesh("ball",red,g,s*.39,.21,.08,.18,.11,.17);for(let i=0;i<3;i++){const leg=mesh("box",trim,g,s*.36,.10,(i-1)*.15,.32,.06,.06);leg.rotation.z=s*.19;}}}
  else if(e.kind==="roller"){const o=mesh("cyl",body,g,0,.29,0,.26,.47,.26);o.rotation.z=Math.PI/2;for(const s of [-1,1])mesh("cyl",brass,g,s*.23,.29,0,.27,.055,.27).rotation.z=Math.PI/2;}
  else{mesh("cube",body,g,0,.29,0,.53,.43,.48);mesh("cube",trim,g,0,.53,.03,.32,.25,.29);for(const s of [-1,1])mesh("cube",brass,g,s*.33,.22,0,.13,.24,.15);}
  for(const s of [-1,1]){mesh("ball",white,g,s*.12,.39,.22,.082,.086,.055);mesh("ball",trim,g,s*.12,.39,.267,.035,.038,.022)}
  return g;
 }
 makeBoss(theme,brass,trim,red,white){
  const g=new T.Group();const metal=this.own(mat(theme.accent,.35,.5));const base=this.own(mat(theme.base,.46,.38));this.board.add(g);
  mesh("cube",base,g,0,.73,0,.98,.69,.82);mesh("ball",metal,g,0,1.18,.08,.43,.35,.42);
  for(const q of [-1,1]){mesh("cyl",trim,g,q*.57,.35,0,.19,.53,.19);mesh("ball",base,g,q*.68,.83,.05,.28,.31,.24);mesh("cube",red,g,q*.91,.78,.1,.3,.2,.35);mesh("ball",white,g,q*.15,1.22,.41,.12,.12,.07);mesh("ball",trim,g,q*.15,1.22,.47,.05,.05,.03)}
  // A world-specific crown and shoulder assembly, not simply recolored.
  if(theme.kind==="crate"){for(const q of [-1,1])mesh("ball",red,g,q*1.02,.83,.2,.3,.18,.28);}
  if(theme.kind==="forge"){for(const q of [-1,1])mesh("cyl",trim,g,q*.29,1.57,-.14,.14,.64,.14);mesh("cube",red,g,0,.74,.43,.45,.29,.09)}
  if(theme.kind==="ice"){for(let j=-1;j<=1;j++)mesh("cone",white,g,j*.25,1.63,.03,.17,.4,.2)}
  if(theme.kind==="jungle"){for(let j=-2;j<=2;j++){const leaf=mesh("cone",metal,g,j*.17,1.55,.06,.12,.5,.13);leaf.rotation.z=-j*.35}}
  if(theme.kind==="storm"){for(const q of [-1,1]){mesh("cyl",metal,g,q*.27,1.57,0,.045,.52,.045);mesh("ball",white,g,q*.27,1.88,0,.1,.1,.1)}}
  if(theme.kind==="lantern"){mesh("cyl",metal,g,0,1.59,0,.25,.25,.25);mesh("ball",white,g,0,1.81,0,.18,.21,.18);mesh("cone",trim,g,0,2.06,0,.26,.22,.26)}
  const ring=mesh("ring",red,g,0,1.8,0,.47,.47,.47);ring.rotation.x=Math.PI/2;g.userData.ring=ring;return g
 }
 equip(id){this.hero.wear(id)}
 sync(dt,run=this.run){
  this.time+=dt;if(!run)return;const th=run.level.theme;
  for(const t of run.tiles){const v=this.tiles.get(t.id);if(!v)continue;const k=t.paint/t.hits;const color=C(th.base).lerp(C(th.target),k);v.topmat.color.copy(color);v.topmat.emissive.copy(C(th.target));v.topmat.emissiveIntensity=t.flash*.55+(k===1?.075:0);v.stamp.visible=k===1;v.glow.visible=t.flash>0;v.glowMat.opacity=t.flash*1.9;v.glow.scale.setScalar(.35+(1-t.flash/.35)*.21);for(let j=0;j<v.pip.length;j++)v.pip[j].visible=j>=t.paint;
   if(v.seal){v.seal.visible=!t.charged;v.seal.rotation.z+=dt*.8} if(v.hazard){v.hazard.visible=run.hazard(t);v.hazard.scale.setScalar(.4+.06*Math.sin(this.time*12))}
   if(v.bonus){v.bonus.visible=!t.claimed;v.bonus.rotation.y+=dt*2.4;v.bonus.position.y=.38+.08*Math.sin(this.time*5+t.x)}
  }
  const p=run.p,v=this.pos(p.rx,p.rz);this.hero.root.position.set(v.x,v.y+.13+p.ry,v.z);this.hero.root.rotation.y=p.yaw-(p.state==="jump"?1.02:.72);this.hero.update(Math.max(.001,dt),{...p,dir:1,yaw:.72,vs:0},p.state);this.heroShadow.position.set(v.x,v.y+.125,v.z);this.heroShadow.scale.setScalar(1-p.ry*.3);this.heroShadow.visible=run.status!=="lost";
  for(let i=0;i<run.enemies.length;i++){let e=run.enemies[i],g=this.enemyMeshes[i];const a=this.pos(e.rx,e.rz);g.position.set(a.x,a.y+.14+(e.moving?Math.sin(Math.min(1,e.elapsed/.42)*Math.PI)*.27:0),a.z);if(e.moving)g.rotation.y=Math.atan2(e.toX-e.fromX,e.toZ-e.fromZ);g.scale.setScalar(p.golden>0?.85:1)}
  if(this.boss){const n=run.level.n,angle=this.time*.22;this.boss.position.set((n-1)*SP*.53+Math.cos(angle)*1.4,(n-1)*STEP+2.2+Math.sin(this.time*2)*.12,(n-1)*SP*.53+Math.sin(angle)*1.4);this.boss.rotation.y=Math.PI*.25+Math.sin(this.time)*.1;this.boss.visible=run.bossHP>0;this.boss.userData.ring.scale.setScalar(.46+run.bossFlash*.22)}
  if(this.waterTex){this.waterTex.offset.x=this.time*.006;this.waterTex.offset.y=this.time*.002}for(const [q,x,z,phase] of this.waves){q.position.x=x+Math.sin(this.time*.55+phase)*.65;q.position.z=z+Math.cos(this.time*.33+phase)*.4}
 }
 render(dt,run){
  this.sync(dt,run);this.renderer.render(this.scene,this.camera);if(dt>0){this.fps+=dt;this.frames++;if(this.fps>=2.5){if(this.frames/this.fps<24&&this.quality>0){this.quality--;if(this.quality===0)this.renderer.shadowMap.enabled=false;this.resize()}this.fps=0;this.frames=0;}}
 }
}
