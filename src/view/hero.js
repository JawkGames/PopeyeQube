// Popeye: skinned body, shared head, outfit hat, tattoos, and all his moves as poses blended every frame.
import { T } from "./core.js";
import { clay } from "./clay.js";
import { head, model, skinned } from "./models.js";
import { OUTFITS } from "../config.js";
import { sin, cos, abs, max, min, clamp, PI, TAU, smooth, mix } from "../sim/util.js";

const E = new T.Euler(), QT = new T.Quaternion(), HEAD = { s: 0.45, p: [0.012, -0.262, 0.085] };
const AX = { L: new T.Vector3(-0.717, -0.697, 0).normalize(), R: new T.Vector3(-0.717, 0.697, 0).normalize() }; // elbow axes in the bind pose
let ink = null;
function tattoo() {
  if (ink) return ink;
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  g.strokeStyle = "#1f3f66"; g.fillStyle = "#1f3f66"; g.lineCap = "round"; g.lineWidth = 9; g.beginPath(); g.arc(64, 24, 10, 0, 7); g.moveTo(64, 36); g.lineTo(64, 104); g.moveTo(42, 50); g.lineTo(86, 50); g.stroke(); g.beginPath(); g.arc(64, 66, 38, 0.35, PI - 0.35); g.stroke();
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 + s * 46, 62); g.lineTo(64 + s * 26, 82); g.lineTo(64 + s * 48, 88); g.fill(); }
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  const geo = new T.CylinderGeometry(0.1235, 0.1235, 0.15, 14, 1, true, -0.62, 1.24);
  return (ink = { geo, mat: new T.MeshStandardMaterial({ map, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -4, opacity: 0.88 }) });
}
export class Hero {
  constructor(outfit) {
    this.mat = clay({ skin: true }); this.headMat = head.material.clone();
    this.root = new T.Group(); this.turn = new T.Group(); this.flip = new T.Group(); this.root.add(this.turn); this.turn.add(this.flip); this.flip.position.y = 0.82;
    const h = skinned("hero", this.mat); this.bones = h.bones; this.mesh = h.mesh; h.root.position.y = -0.82; this.flip.add(h.root); this.body = h.root; h.mesh.receiveShadow = false;
    this.skull = new T.Group(); this.skull.scale.setScalar(HEAD.s); this.skull.position.set(...HEAD.p); this.bones.head.add(this.skull);
    this.face = new T.Mesh(head.kafa, this.headMat); this.pipe = new T.Mesh(head.pipo, this.headMat); this.face.castShadow = true; this.skull.add(this.face, this.pipe);
    const t = tattoo();
    for (const s of ["L", "R"]) { const k = s === "L" ? 1 : -1, u = new T.Vector3(0.16 * k, -0.22, 0.055).normalize(), z = new T.Vector3(0.55 * k, 0, 1).addScaledVector(u, -new T.Vector3(0.55 * k, 0, 1).dot(u)).normalize(), y = u.clone().negate(), x = y.clone().cross(z), m = new T.Mesh(t.geo, t.mat); m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); m.position.copy(u).multiplyScalar(0.125); this.bones["fore" + s].add(m); }
    this.pose = {}; for (const b in this.bones) this.pose[b] = new T.Quaternion();
    this.t = 0; this.phase = 0; this.yaw = 1; this.spin = 0; this.grow = [1, 1]; this.blink = 2;
    this.wear(outfit);
  }
  wear(id) {
    const o = OUTFITS.find((x) => x.id === id) || OUTFITS[0]; if (this.outfit === o.id) return; this.outfit = o.id;
    o.c.forEach((c, i) => this.mat.userData.uni.uSlot.value[i + 1].set(c));
    if (this.hat) this.skull.remove(this.hat); this.hat = model("hat_" + o.hat, this.mat); this.skull.add(this.hat); this.pipe.visible = o.hat !== "helmet";
  }
  /** Joint target: Euler for shoulders, hips, spine; a single bend angle for elbows and knees. */
  set(b, x = 0, y = 0, z = 0) { this.pose[b].setFromEuler(E.set(x, y, z)); }
  arm(s, swing, out = 0, bend = 0.3, twist = 0) { const k = s === "L" ? 1 : -1; this.set("arm" + s, swing, twist * k, k * (-0.62 + out)); this.pose["fore" + s].setFromAxisAngle(AX[s], bend); this.pose["hand" + s].identity(); }
  leg(s, swing, bend = 0.05, out = 0, foot = 0) { const k = s === "L" ? 1 : -1; this.set("leg" + s, -swing, 0, k * out); this.set("shin" + s, bend); this.set("foot" + s, foot); }
  /** st: state name, h: hero of the world (or a stand-in in the menu) */
  update(dt, h, st = h.state) {
    this.t += dt;
    const t = this.t, v = abs(h.vs || 0); let rate = 16, lift = 0, spin = 0, yaw = 1.02, sq = 1, lean = 0;
    this.phase += dt * (3.6 + v * 1.75); const p = this.phase, S = sin(p), Co = cos(p);
    this.set("hips"); this.set("spine"); this.set("chest"); this.set("neck"); this.set("head");
    switch (st) {
      case "run": {
        const k = clamp(v / 5.7, 0.35, 1.15);
        this.leg("L", S * 0.95 * k + 0.12, max(0, -Co) * 1.45 * k + 0.12, 0, S * -0.25); this.leg("R", -S * 0.95 * k + 0.12, max(0, Co) * 1.45 * k + 0.12, 0, S * 0.25);
        this.arm("L", S * 0.95 * k, 0.12, 1.25 + S * 0.25); this.arm("R", -S * 0.95 * k, 0.12, 1.25 - S * 0.25);
        this.set("hips", 0.1, S * 0.2 * k); this.set("spine", 0.12, -S * 0.18 * k); this.set("chest", 0.06, -S * 0.22 * k); this.set("head", -0.2, S * 0.16 * k, 0); lift = abs(Co) * 0.075 * k; rate = 26; break; }
      case "jump": this.leg("L", 1.05, 1.35, 0.08, 0.3); this.leg("R", -0.35, 0.5, 0.05, 0.5); this.arm("L", -0.6, 0.35, 0.9); this.arm("R", -2.75, 0.2, 0.35); this.set("spine", -0.08); this.set("head", -0.28); rate = 22; break;
      case "fall": { const w = sin(t * 17) * 0.2; this.leg("L", 0.55, 0.75, 0.14, 0.4); this.leg("R", -0.15, 0.55, 0.14, 0.4); this.arm("L", -0.4 + w, 1.75, 0.5); this.arm("R", -0.4 - w, 1.75, 0.5); this.set("spine", 0.14); this.set("head", 0.24); break; }
      case "float": { const w = sin(t * 9) * 0.25; this.leg("L", 0.3 + w, 0.5, 0.3, 0.6); this.leg("R", 0.1 - w, 0.7, 0.3, 0.6); this.arm("L", -0.2, 2.1 + w, 0.3); this.arm("R", -0.2, 2.1 - w, 0.3); this.set("head", -0.3); break; }
      case "spin": this.leg("L", 1.9, 2.1, 0.1); this.leg("R", 1.9, 2.1, 0.1); this.arm("L", -1.2, 0, 1.7); this.arm("R", -1.2, 0, 1.7); this.set("spine", 0.5); this.set("head", 0.4); rate = 30; spin = 1; break;
      case "punch": {
        const k = clamp((0.27 - h.punch) / 0.27, 0, 1), hit = k < 0.18 ? k / 0.18 : 1 - smooth((k - 0.45) / 0.55) * 0.75; rate = 48;
        const a = h.combo === 2 ? "L" : "R", b = a === "L" ? "R" : "L", sg = a === "L" ? -1 : 1;
        if (h.combo === 3) { this.arm(a, mix(0.6, -2.7, hit), 0.1, mix(1.9, 0.75, hit)); this.arm(b, 0.5, 0.2, 1.5); this.set("hips", mix(0.25, -0.12, hit), sg * 0.5 * hit); this.set("chest", -0.1, sg * 0.75 * hit); this.leg("L", 0.55, 0.8); this.leg("R", -0.5, 0.25, 0, 0.5); lift = 0.13 * hit; this.set("head", -0.35 * hit, -sg * 0.7 * hit); }
        else { this.arm(a, mix(0.5, -1.52, hit), mix(0.25, 0.02, hit), mix(2, 0.04, hit)); this.arm(b, -0.35, 0.1, 1.95); this.set("hips", 0.16, sg * 0.35 * hit); this.set("spine", 0.1, sg * 0.3 * hit); this.set("chest", 0.06, sg * 0.45 * hit); this.set("head", -0.2, -sg * 0.8 * hit); this.leg("L", h.combo === 2 ? -0.55 : 0.7, h.combo === 2 ? 0.3 : 0.7); this.leg("R", h.combo === 2 ? 0.7 : -0.55, h.combo === 2 ? 0.7 : 0.3); }
        lean = 0.1; break; }
      case "hurt": this.leg("L", 0.9, 0.5, 0.2); this.leg("R", 0.4, 0.9, 0.2); this.arm("L", -1, 1.3, 0.4); this.arm("R", -1, 1.3, 0.4); this.set("spine", -0.35); this.set("head", 0.45, 0, 0.2); rate = 30; break;
      case "dead": this.leg("L", 0.6, 0.6, 0.4); this.leg("R", 0.2, 0.9, 0.4); this.arm("L", -0.5, 2.2, 0.3); this.arm("R", -0.5, 2.2, 0.3); this.set("head", 0.5, 0, 0.3); spin = -0.55; yaw = 0; break;
      case "climb": { const c = sin(t * 13); this.arm("L", -2.55 + c * 0.4, -0.05, 0.75 - c * 0.45); this.arm("R", -2.55 - c * 0.4, -0.05, 0.75 + c * 0.45); this.leg("L", 0.9 + c * 0.35, 1.4 + c * 0.3, 0.2); this.leg("R", 0.9 - c * 0.35, 1.4 - c * 0.3, 0.2); this.set("head", -0.45); yaw = 2.6; lift = abs(c) * 0.04; break; }
      case "load": this.leg("L", 2, 2.2); this.leg("R", 2, 2.2); this.arm("L", -2.9, 0, 0.2); this.arm("R", -2.9, 0, 0.2); this.set("head", -0.3); break;
      case "gate": { yaw = 3.14; const k = p * 0.55; this.leg("L", sin(k) * 0.7, max(0, -cos(k)) * 0.9); this.leg("R", -sin(k) * 0.7, max(0, cos(k)) * 0.9); this.arm("L", sin(k) * 0.6, 0, 0.5); this.arm("R", -sin(k) * 0.6, 0, 0.5); break; }
      case "win": { const c = sin(t * 5.5), up = 0.5 + 0.5 * c; yaw = 0.1; this.arm("L", -0.25, 1.75 + c * 0.08, 1.9 + up * 0.35); this.arm("R", -0.25, 1.75 + c * 0.08, 1.9 + up * 0.35); this.leg("L", 0.1, 0.16 + up * 0.12, 0.24); this.leg("R", 0.1, 0.16 + up * 0.12, 0.24); this.set("chest", -0.14, sin(t * 2.7) * 0.2); this.set("head", -0.1, sin(t * 2.7) * 0.15, c * 0.06); lift = -up * 0.03; this.grow = [1 + up * 0.28, 1 + up * 0.28]; break; }
      default: { const b = sin(t * 2.3); this.arm("L", 0.06 + b * 0.05, 0.16, 0.5 + b * 0.05); this.arm("R", 0.02 - b * 0.05, 0.16, 0.5 + b * 0.05); this.leg("L", 0.14, 0.2, 0.1); this.leg("R", -0.05, 0.14, 0.1); this.set("spine", 0.02 + b * 0.02); this.set("chest", b * 0.025, 0, sin(t * 1.1) * 0.03); this.set("head", -0.03, sin(t * 0.7) * 0.22 - 0.1, sin(t * 1.1) * 0.05); lift = b * 0.006; yaw = h.yaw ?? 0.72; rate = 12; }
    }
    // holding the punch button: the arm winds up like a propeller and the forearm swells
    const ch = h.charge || 0;
    if (ch > 0.02 && st !== "hurt" && st !== "climb") { const a = t * (9 + ch * 16); this.arm("R", -PI / 2 - a, 0.35, 0.5); this.pose.armR.setFromEuler(E.set(-(a % TAU), 0, 0.35)); this.set("chest", 0.05, -0.35); }
    if (st !== "win") this.grow[1] += ((ch > 0.02 ? 1 + ch * 0.55 : h.golden > 0 ? 1.22 : 1) - this.grow[1]) * min(1, dt * 10), (this.grow[0] += ((h.golden > 0 ? 1.22 : 1) - this.grow[0]) * min(1, dt * 10));
    this.bones.foreL.scale.setScalar(this.grow[0]); this.bones.foreR.scale.setScalar(this.grow[1]);
    const k = 1 - Math.exp(-rate * dt), kr = 1 - Math.exp(-60 * dt);
    for (const b in this.bones) this.bones[b].quaternion.slerp(this.pose[b], b === "armR" && ch > 0.02 ? kr : k);
    // whole body: facing, somersault, squash
    const dir = h.dir || 1, want = yaw * dir; let d = want - this.yaw; this.yaw += d * min(1, dt * 15); this.turn.rotation.y = this.yaw;
    if (spin === 1) this.spin += dt * 15.5; else if (spin) this.spin += spin * dt * 9; else { this.spin = this.spin % TAU; if (this.spin > PI) this.spin -= TAU; this.spin *= Math.exp(-16 * dt); }
    this.flip.rotation.x = this.spin + lean;
    if (h.squash > 0) sq = 1 - 0.2 * sin((h.squash / 0.15) * PI); else if (st === "jump" && h.vy > 7) sq = 1.07;
    this.flip.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); this.flip.position.y = 0.82 * sq + lift;
    const f = this.mat.userData.uni.uFlash.value, on = h.inv > 0 && h.hurt <= 0 && !h.dead;
    this.root.visible = !(on && sin(t * 46) > 0.45 && !h.golden && st !== "win");
    if (h.golden > 0) { const g = 0.16 + 0.1 * sin(t * 14); f.set(1, 0.82, 0.3, h.golden < 2 && sin(t * 26) > 0 ? 0 : g); } else f.set(1, 1, 1, ch === 1 ? 0.16 + 0.14 * sin(t * 40) : 0);
    this.headMat.emissive.setRGB(f.x * f.w, f.y * f.w, f.z * f.w * 0.6);
  }
}

