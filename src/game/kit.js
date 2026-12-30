// Loading, materials and small drawing helpers.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader(), kept = {};
export const glb = (path) => (kept[path] ||= loader.loadAsync(`${import.meta.env.BASE_URL}${path}.glb`));
export const picture = (path) => (kept[path] ||= new THREE.TextureLoader().loadAsync(`${import.meta.env.BASE_URL}${path}`).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }));

export function paint(w, h, draw, { repeat, color = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
export function dice(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// How a clay thing reacts to light. Lambert is cheap, so it also runs on a slow PC.
export const clay = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
export const looks = {
  body: clay(), shiny: clay({ emissive: '#30343f', emissiveIntensity: 0.25 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.2, 2, 1.8), fog: false }),
  glass: new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false }),
};
const kind = (m) => { const k = m.name.split('.')[0]; return looks[k] ? k : 'body'; };

// Turns a loaded model into plain pieces: position, normal and color only.
export async function pieces(name) {
  const g = await glb(`things/${name}`); g.scene.updateMatrixWorld(true); const out = [];
  g.scene.traverse((m) => {
    if (!m.isMesh) return; const s = m.geometry, q = new THREE.BufferGeometry(), n = s.attributes.position.count, c = s.attributes.color, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.getX(i); col[i * 3 + 1] = c.getY(i); col[i * 3 + 2] = c.getZ(i); }
    q.setAttribute('position', s.attributes.position.clone()); q.setAttribute('normal', s.attributes.normal.clone()); q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.setIndex(s.index ? s.index.clone() : null); q.applyMatrix4(m.matrixWorld); out.push({ kind: kind(m), geo: q });
  });
  return out;
}
export async function thing(name, { shadow = true } = {}) {
  const g = new THREE.Group(); g.name = name;
  for (const p of await pieces(name)) { const m = new THREE.Mesh(p.geo, looks[p.kind]); m.castShadow = shadow && (p.kind === 'body' || p.kind === 'shiny'); m.receiveShadow = p.kind === 'body'; g.add(m); }
  return g;
}
export function colored(geo, color) { // gives a simple shape one color
  const g = geo.index ? geo : geo, n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
