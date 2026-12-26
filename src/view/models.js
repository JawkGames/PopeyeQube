// Loads web/assets/models.bin (made by tools/model) and Popeye's shared head (popeye-kafa.glb).
import * as T from "three";
import { clay } from "./clay.js";
let dir = null, blob = null;
const cache = new Map();
export const head = {};

export async function loadModels(base, step = () => {}) {
  const get = async (f) => { const r = await fetch(base + f); if (!r.ok) throw new Error("Could not load "+f); const b = await r.arrayBuffer(); step(); return b; };
  const [bin, glb] = await Promise.all([get("models.bin"), get("popeye-kafa.glb")]);
  const n = new Uint32Array(bin, 0, 2)[1];
  dir = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 8, n)));
  blob = bin.slice(8 + n);
  await loadHead(glb);
}
export const has = (name) => !!dir[name];
function geometry(name, i) {
  const key = name + i;
  if (cache.has(key)) return cache.get(key);
  const d = dir[name].nodes[i], g = new T.BufferGeometry(), k = d.k, pos = new Float32Array(k * 3), q = new Int16Array(blob, d.pos, k * 4);
  for (let a = 0; a < k; a++) for (let c = 0; c < 3; c++) pos[a * 3 + c] = (q[a * 4 + c] / 32767) * d.s;
  g.setAttribute("position", new T.BufferAttribute(pos, 3));
  const nq = new Int8Array(blob, d.nor, k * 4), nor = new Int8Array(k * 3);
  for (let a = 0; a < k; a++) for (let c = 0; c < 3; c++) nor[a * 3 + c] = nq[a * 4 + c];
  g.setAttribute("normal", new T.BufferAttribute(nor, 3, true));
  g.setAttribute("paint", new T.BufferAttribute(new Uint8Array(blob, d.col, k * 4), 4, true));
  g.setAttribute("mat", new T.BufferAttribute(new Uint8Array(blob, d.mat, k * 4), 4, true));
  if (d.jnt !== undefined) { g.setAttribute("skinIndex", new T.BufferAttribute(new Uint8Array(blob, d.jnt, k * 4), 4)); g.setAttribute("skinWeight", new T.BufferAttribute(new Uint8Array(blob, d.wgt, k * 4), 4, true)); }
  g.setIndex(new T.BufferAttribute(k < 65536 ? new Uint16Array(blob, d.idx, d.i) : new Uint32Array(blob, d.idx, d.i), 1));
  cache.set(key, g);
  return g;
}
/** The single mesh geometry of a one-node model (for instancing). */
export const shape = (name) => geometry(name, 0);
/** A fresh copy of a model: Group with .parts = {node name: mesh}. */
export function model(name, material = clay()) {
  const g = new T.Group(), nodes = dir[name].nodes; g.parts = {}; g.material = material;
  nodes.forEach((d, i) => { const m = new T.Mesh(geometry(name, i), material); m.castShadow = true; m.name = d.n; g.parts[d.n] = m; });
  nodes.forEach((d) => {
    const m = g.parts[d.n], p = d.parent && nodes.find((o) => o.n === d.parent);
    m.position.set(...d.p); if (p) { m.position.sub(new T.Vector3(...p.p)); g.parts[d.parent].add(m); } else g.add(m);
    m.userData.rest = m.position.clone();
  });
  return g;
}
export function skinned(name, material) {
  const { bones: list, nodes: [d] } = dir[name], bones = {}, order = [];
  for (const [b, parent, x, y, z] of list) { const o = new T.Bone(); o.name = b; o.position.set(x, y, z); if (parent >= 0) { const q = list[parent]; o.position.set(x - q[2], y - q[3], z - q[4]); order[parent].add(o); } o.userData.rest = o.position.clone(); order.push(o); bones[b] = o; }
  const mesh = new T.SkinnedMesh(geometry(name, 0), material), root = new T.Group();
  root.add(order[0], mesh); root.updateMatrixWorld(true); mesh.bind(new T.Skeleton(order)); mesh.frustumCulled = false; mesh.castShadow = true;
  return { root, mesh, bones };
}
// Head model: "kafa" and "pipo", textured. Kept in its own units; the hero scales it.
async function loadHead(bytes) {
  const view = new DataView(bytes), json = 20 + view.getUint32(12, true), { meshes, accessors, bufferViews, images } = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, json - 20)));
  const raw = (i) => { const from = json + 8 + (bufferViews[i].byteOffset || 0); return bytes.slice(from, from + bufferViews[i].byteLength); };
  const attribute = (i) => { const { bufferView, componentType, count, type } = accessors[i], n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[type]; return new T.BufferAttribute(new (componentType === 5123 ? Uint16Array : Float32Array)(raw(bufferView), 0, count * n), n); };
  for (const { name, primitives: [{ attributes: a, indices }] } of meshes) {
    const g = new T.BufferGeometry(); g.setAttribute("position", attribute(a.POSITION)); g.setAttribute("normal", attribute(a.NORMAL)); g.setAttribute("uv", attribute(a.TEXCOORD_0)); g.setIndex(attribute(indices)); head[name] = g;
  }
  const [map, normalMap] = await Promise.all(images.map(async ({ bufferView, mimeType }) => { const t = new T.Texture(await createImageBitmap(new Blob([raw(bufferView)], { type: mimeType }))); t.flipY = false; t.anisotropy = 4; t.generateMipmaps = true; t.needsUpdate = true; return t; }));
  map.colorSpace = T.SRGBColorSpace;
  head.material = new T.MeshStandardMaterial({ map, normalMap, normalScale: new T.Vector2(1, -1), roughness: 0.58 });
}

