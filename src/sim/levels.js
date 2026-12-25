export const WORLDS=[
{en:"Sunlit docks",tr:"Güneşli liman",sky:0x86cbe1,fog:0xa4dce7,sea:0x177e9c,base:0x9a6035,target:0x3abb93,accent:0xf5ca63,kind:"crate"},
{en:"Brass foundry",tr:"Pirinç dökümhane",sky:0xb4704b,fog:0x81482f,sea:0x5b2820,base:0x774c3f,target:0xf1af45,accent:0xffd26d,kind:"forge"},
{en:"Polar cargo",tr:"Kutup yükleri",sky:0xc0e6f4,fog:0xa4d6e8,sea:0x2c6191,base:0x4b748d,target:0x8fe4fc,accent:0xf5ed9f,kind:"ice"},
{en:"Mangrove bay",tr:"Mangrov koyu",sky:0x80cdb8,fog:0x86c4a0,sea:0x1f8172,base:0x755c3d,target:0xa8d466,accent:0xfad077,kind:"jungle"},
{en:"Thunder docks",tr:"Fırtına limanı",sky:0x586986,fog:0x5f7392,sea:0x233850,base:0x536077,target:0xa1b7f7,accent:0xffd775,kind:"storm"},
{en:"Lantern island",tr:"Fener adası",sky:0x585e94,fog:0x766d94,sea:0x344a78,base:0x644f71,target:0xf2a365,accent:0xfee18e,kind:"lantern"}];
export const TOTAL=30;
export const DIRS=[[1,0],[0,1],[-1,0],[0,-1]]; // SE, SW, NW, NE in the isometric camera
const rand=s=>()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;
export const key=(x,z)=>x+","+z;
export function level(i){
 if(!Number.isInteger(i)||i<0||i>=TOTAL)throw RangeError("stage");
 const world=Math.floor(i/5),step=i%5,n=4+(world>1?1:0)+(i>=25?1:0),rng=rand(31337+i*931),tiles=[];
 for(let x=0;x<n;x++)for(let z=0;z<n-x;z++){
  const edge=x+z===n-1,apex=x===0&&z===0;
  const hits=apex?1:1+(i>=5&&rng()<(.18+step*.08+world*.045)?1:0)+(i>=20&&edge&&rng()<.3?1:0);
  tiles.push({x,z,id:key(x,z),hits,kind:!apex&&i>=3&&rng()<.12+world*.018?"hazard":"normal",seal:false,bonus:null});
 }
 const all=tiles.filter(t=>t.x+t.z>0),pick=()=>all[Math.floor(rng()*all.length)];
 const bonuses=i<5?2:3;for(let j=0;j<bonuses;j++){const t=pick();if(!t.bonus)t.bonus=j===0?"spinach":"coin";}
 if(!all.some(t=>t.bonus==="spinach"))all[0].bonus="spinach";
 const boss=step===4;
 if(boss){const seals=[all.find(t=>t.x===n-1),all.find(t=>t.z===n-1),all.find(t=>t.x===1&&t.z===1)];for(const t of seals){t.seal=true;t.kind="normal";}}
 const enemyCount=i<2?0:i<10?1:i<20?2:3;
 const enemies=Array.from({length:enemyCount},(_,j)=>({id:j,kind:j===0?"crab":j===1?"roller":"warden",x:j%2===0?n-1:0,z:j%2===0?0:n-1,period:Math.max(.9,2.2-world*.16-step*.10+j*.2),phase:2+j*1.1,reset:i>=12&&j>0}));
 const time=72+tiles.reduce((s,t)=>s+t.hits*4,0)+world*5+(boss?20:0);
 return {i,world,step,n,theme:WORLDS[world],tiles,enemies,boss,time,title:boss?["Dock Crab","Furnace King","Frost Keeper","Mangrove Guard","Thunder Warden","Lantern Captain"][world]:["First stamp","Cargo lanes","Tide shift","Color relay"][step]};
}
export const neighbors=(t,m)=>DIRS.map(([x,z])=>m.get(key(t.x+x,t.z+z))).filter(Boolean);
export function pathTo(map,start,goal){const q=[start],prev=new Map([[start.id,null]]);while(q.length){const u=q.shift();if(u.id===goal.id){const p=[];for(let v=u;prev.get(v.id);v=prev.get(v.id))p.unshift(v);return p;}for(const v of neighbors(u,map))if(!prev.has(v.id)){prev.set(v.id,u);q.push(v);}}return null;}
