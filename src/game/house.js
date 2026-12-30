// Builds everything you see: walls, floors, furniture, windows, lamps, the yard and the night sky.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { AUTO, CELL, HIGH, LAMPS, ROOMS, THINGS, WALLS, roomAt } from './map.js';
import { clay, colored, dice, looks, paint, picture, pieces, thing } from './kit.js';

const TINT = { hall: '#8ea4d6', kitchen: '#e6a878', store: '#8fb89c', yard: '#d8b48c', out: '#a58a70' };
const CREAM = '#e6d3a8', WOOD = '#5a3622', DARK = '#33231d';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- pictures drawn by the browser ---------- */
function wallPicture() {
  const r = dice(77);
  return paint(1024, 1140, (g, w, h) => {
    g.fillStyle = '#efe9dc'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, q = 30 + r() * 130, a = g.createRadialGradient(x, y, 0, x, y, q); a.addColorStop(0, r() < 0.5 ? '#fffaf012' : '#5b4a3a14'); a.addColorStop(1, '#0000'); g.fillStyle = a; g.fillRect(x - q, y - q, q * 2, q * 2); }
    const y0 = h - 262; g.fillStyle = '#a8927a'; g.fillRect(0, y0, w, 262); // the dark lower part
    g.fillStyle = '#f0dfb4'; g.fillRect(0, y0 - 14, w, 12); g.fillRect(0, y0 + 40, w, 5); g.fillStyle = '#7c4a3a'; g.fillRect(0, y0 - 2, w, 40);
    for (let i = 0; i < 16; i++) { const x = i * 64 + 32, y = y0 + 18; g.fillStyle = '#f3c65a'; for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; g.beginPath(); g.ellipse(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 7, 4, a, 0, 7); g.fill(); } g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); g.fillStyle = '#e9b04a'; g.beginPath(); g.arc(x + 32, y, 4, 0, 7); g.fill(); }
    g.strokeStyle = '#8b745e'; g.lineWidth = 5; for (let i = 0; i < 4; i++) g.strokeRect(i * 256 + 26, y0 + 74, 204, 150); // panels
    const y1 = 150; g.fillStyle = '#7c4a3a'; g.fillRect(0, y1, w, 46); g.fillStyle = '#f0dfb4'; g.fillRect(0, y1 - 8, w, 8); g.fillRect(0, y1 + 46, w, 8); // the upper border
    for (let i = 0; i < 20; i++) { const x = i * 51.2 + 25.6; g.fillStyle = i % 2 ? '#e9b04a' : '#e8e0c8'; g.beginPath(); g.moveTo(x, y1 + 5); g.quadraticCurveTo(x + 20, y1 + 23, x, y1 + 41); g.quadraticCurveTo(x - 20, y1 + 23, x, y1 + 5); g.fill(); }
    for (let i = 0; i < 9; i++) { // old paint that fell off
      const x = r() * w, y = 230 + r() * 560, q = 18 + r() * 42; g.save(); g.beginPath(); for (let k = 0; k <= 14; k++) { const a = (k / 14) * 6.283, d = q * (0.7 + r() * 0.5); g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d * 1.25, y + Math.sin(a) * d); } g.closePath(); g.fillStyle = '#b06a4a'; g.fill(); g.clip(); g.strokeStyle = '#d9c3a4'; g.lineWidth = 3; for (let b = -4; b < 5; b++) { g.strokeRect(x - 90 + (b % 2 ? 18 : 0), y + b * 16, 36, 16); g.strokeRect(x - 54 + (b % 2 ? 18 : 0), y + b * 16, 36, 16); g.strokeRect(x - 18 + (b % 2 ? 18 : 0), y + b * 16, 36, 16); g.strokeRect(x + 18 + (b % 2 ? 18 : 0), y + b * 16, 36, 16); } g.restore();
    }
    g.strokeStyle = '#6b5a4866'; for (let i = 0; i < 12; i++) { let x = r() * w, y = 210 + r() * 300; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 50; y += 12 + r() * 34; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 26; i++) { const x = r() * w, a = g.createLinearGradient(0, 190, 0, 190 + 120 + r() * 300); a.addColorStop(0, '#3a2f2a40'); a.addColorStop(1, '#3a2f2a00'); g.fillStyle = a; g.fillRect(x, 190, 6 + r() * 26, 420); }
    for (const [a, b, c] of [[h, h - 150, '#0c0a18'], [0, 210, '#0c0a18']]) { const q = g.createLinearGradient(0, a, 0, b); q.addColorStop(0, `${c}b8`); q.addColorStop(0.45, `${c}48`); q.addColorStop(1, `${c}00`); g.fillStyle = q; g.fillRect(0, Math.min(a, b), w, Math.abs(a - b)); }
  }, { repeat: [1, 1] });
}
const marble = (repeat) => { const r = dice(9); return paint(1024, 1024, (g, w) => {
  const n = 4, q = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const d = (i + j) % 2; g.fillStyle = d ? '#343b5c' : '#b9bfd6'; g.fillRect(i * q, j * q, q, q); g.save(); g.beginPath(); g.rect(i * q, j * q, q, q); g.clip(); g.strokeStyle = d ? '#5a648c60' : '#8f96b460';
    for (let k = 0; k < 7; k++) { g.lineWidth = 1 + r() * 4; g.beginPath(); let x = i * q + r() * q, y = j * q + r() * q; g.moveTo(x, y); for (let m = 0; m < 4; m++) { x += (r() - 0.5) * 150; y += (r() - 0.5) * 150; g.lineTo(x, y); } g.stroke(); } g.restore();
    const a = g.createLinearGradient(i * q, j * q, i * q + q, j * q + q); a.addColorStop(0, '#ffffff1c'); a.addColorStop(1, '#00000022'); g.fillStyle = a; g.fillRect(i * q, j * q, q, q); g.strokeStyle = '#1a2036'; g.lineWidth = 6; g.strokeRect(i * q, j * q, q, q);
  }
}, { repeat }); };
const tiles = (repeat) => { const r = dice(21); return paint(512, 512, (g, w) => { const n = 4, q = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const k = 0.8 + r() * 0.35; g.fillStyle = `rgb(${186 * k | 0},${104 * k | 0},${74 * k | 0})`; g.fillRect(i * q, j * q, q, q); if ((i + j) % 2) { g.fillStyle = '#e8cf9a55'; g.beginPath(); g.moveTo(i * q + q / 2, j * q + 24); g.lineTo(i * q + q - 24, j * q + q / 2); g.lineTo(i * q + q / 2, j * q + q - 24); g.lineTo(i * q + 24, j * q + q / 2); g.fill(); } g.strokeStyle = '#4a2a22'; g.lineWidth = 6; g.strokeRect(i * q, j * q, q, q); } }, { repeat }); };
const planks = (repeat) => { const r = dice(33); return paint(512, 512, (g, w) => { for (let i = 0; i < 6; i++) { const k = 0.75 + r() * 0.4, x = i * (w / 6); g.fillStyle = `rgb(${134 * k | 0},${92 * k | 0},${62 * k | 0})`; g.fillRect(x, 0, w / 6, w); g.strokeStyle = '#2a1a1455'; for (let m = 0; m < 9; m++) { g.lineWidth = 1 + r() * 2; const a = x + r() * 80; g.beginPath(); g.moveTo(a, 0); g.bezierCurveTo(a + 12 * (r() - 0.5), 170, a + 12 * (r() - 0.5), 340, a, 512); g.stroke(); } g.fillStyle = '#1a100c'; g.fillRect(x, 0, 4, w); g.fillRect(x, (r() * w) | 0, w / 6, 4); } }, { repeat }); };
const stones = (repeat) => { const r = dice(45); return paint(1024, 1024, (g, w) => {
  g.fillStyle = '#4c5b44'; g.fillRect(0, 0, w, w);
  for (let i = 0; i < 1500; i++) { g.strokeStyle = r() < 0.5 ? '#6f8a5a80' : '#33442f90'; g.lineWidth = 2; const x = r() * w, y = r() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 12, y - 6 - r() * 14); g.stroke(); }
  for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) { if (r() < 0.16) continue; const k = 0.8 + r() * 0.35, x = i * 128 + (j % 2) * 64 + 8, y = j * 128 + 8, d = () => (r() - 0.5) * 16; g.fillStyle = `rgb(${158 * k | 0},${148 * k | 0},${142 * k | 0})`; for (const o of [0, w]) { g.beginPath(); g.roundRect(x + d() + (x < 0 ? o : 0), y + d(), 112, 112, 22); g.fill(); } }
}, { repeat }); };
const moonGlass = () => paint(256, 384, (h) => { const cs = ['#7fb2ff', '#bcd6ff', '#9aa2ff', '#dfeaff', '#74d6ff', '#ffc98a']; for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { h.fillStyle = cs[(i * 3 + j * 2 + ((i * j) % 5 === 0 ? 1 : 0)) % 6]; h.fillRect(i * 43 + 1, j * 43 + 1, 39, 39); } h.globalCompositeOperation = 'destination-in'; h.beginPath(); h.moveTo(0, 384); h.lineTo(0, 130); h.arc(128, 130, 128, Math.PI, 0); h.lineTo(256, 384); h.fill(); });
const soft = (stops) => paint(128, 128, (g) => { const a = g.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([p, c]) => a.addColorStop(p, c)); g.fillStyle = a; g.fillRect(0, 0, 128, 128); });
const sky = () => { const r = dice(4); return paint(2048, 1024, (g, w, h) => {
  const a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, '#0a1036'); a.addColorStop(0.34, '#16225e'); a.addColorStop(0.5, '#33448f'); a.addColorStop(1, '#0a0f2a'); g.fillStyle = a; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.7})`; const q = r() < 0.1 ? 2.2 : 1.1; g.beginPath(); g.arc(r() * w, r() * h * 0.45, q, 0, 7); g.fill(); }
  const mx = 1480, my = 300, m = g.createRadialGradient(mx, my, 30, mx, my, 260); m.addColorStop(0, '#dfe9ffb0'); m.addColorStop(0.3, '#8fb0ff44'); m.addColorStop(1, '#8fb0ff00'); g.fillStyle = m; g.fillRect(mx - 260, my - 260, 520, 520); g.fillStyle = '#f6f3e2'; g.beginPath(); g.arc(mx, my, 52, 0, 7); g.fill(); g.fillStyle = '#dcd9c8'; for (const [x, y, q] of [[-16, -10, 11], [14, 12, 15], [8, -22, 7], [-20, 20, 6]]) { g.beginPath(); g.arc(mx + x, my + y, q, 0, 7); g.fill(); }
  g.fillStyle = '#2a3a80'; for (let i = 0; i < 26; i++) { const x = r() * w, y = 400 + r() * 60; g.globalAlpha = 0.25; g.beginPath(); g.ellipse(x, y, 120 + r() * 160, 10 + r() * 16, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
  g.fillStyle = '#0d1433'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, 492 - 16 * Math.sin(x * 0.011) - 9 * Math.sin(x * 0.037 + 2) - 5 * Math.abs(Math.sin(x * 0.13))); g.lineTo(w, h); g.fill();
  for (let i = 0; i < 26; i++) { const x = r() * w, s = 34 + r() * 46, y = 500; g.fillStyle = '#0d1433'; g.strokeStyle = '#0d1433'; if (i % 3) { for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(x + (r() - 0.5) * s * 1.5, y - s * 0.5 - r() * s * 0.6, s * 0.38, 0, 7); g.fill(); } } else { g.lineWidth = 5; const top = y - s * 1.7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - s, x + 4, top); g.stroke(); g.lineWidth = 4; for (let k = 0; k < 8; k++) { const b = (k / 7) * Math.PI * 1.2 - 0.3; g.beginPath(); g.moveTo(x + 4, top); g.quadraticCurveTo(x + 4 + Math.cos(b) * s * 0.4, top - Math.sin(b) * s * 0.4 - 8, x + 4 + Math.cos(b) * s * 0.75, top - Math.sin(b) * s * 0.3 + 10); g.stroke(); } } }
}); };

/* ---------- walls ---------- */
const D = 1.3, UP = 2.0;
function archLine(grow = 0, w = D, up = UP, tall = 1.24) { // the scalloped top of a haveli door
  const p = [], n = 63; for (let i = 0; i <= n; i++) { const a = Math.PI * (i / n), k = 0.86 + 0.14 * Math.abs(Math.sin(a * 3.5 + Math.PI / 2 * 0)); p.push(new THREE.Vector2(Math.cos(a) * (w * k + grow), up + Math.sin(a) * (w * tall * k + grow))); }
  p[0].x = w * 0.86 + grow; return [new THREE.Vector2(w * 0.86 + grow, 0), ...p, new THREE.Vector2(-(w * 0.86 + grow), 0)];
}
const flatUV = (g) => { const p = g.attributes.position, u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < p.count; i++) u.setXY(i, Math.abs(n.getX(i)) > 0.7 ? 0.5 + p.getZ(i) / CELL : 0.5 + p.getX(i) / CELL, p.getY(i) / HIGH); return g; };
const plain = (g) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k); return q; };
const slab = (w, h, d, x, y, z, color) => plain(colored(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color));
function ring(line, inner, depth, z, color) { const s = new THREE.Shape(line); s.holes.push(new THREE.Path(inner)); return plain(colored(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, z), color)); }

export async function build(scene, { shadows }) {
  const root = new THREE.Group(); scene.add(root);
  const walls = [], trims = [], glows = [], glasses = [], patches = [], beams = [];
  const L = CELL / 2, solid = new THREE.Shape([[-L, 0], [L, 0], [L, HIGH], [-L, HIGH]].map((q) => new THREE.Vector2(...q)));
  const door = new THREE.Shape([[-L, 0], [L, 0], [L, HIGH], [-L, HIGH]].map((q) => new THREE.Vector2(...q))); door.holes.push(new THREE.Path(archLine()));
  const cut = (s) => flatUV(new THREE.ExtrudeGeometry(s, { depth: 0.48, bevelEnabled: false }).translate(0, 0, -0.24)); const G = { solid: cut(solid), door: cut(door) }; G.window = G.solid;
  const frame = [[archLine(0.14, 0.86, 2.05, 1), archLine(0, 0.86, 2.05, 1)]].map(([a, b]) => { const f = (l) => l.map((q) => new THREE.Vector2(q.x, Math.max(q.y, l === a ? 0.98 : 1.1))); return [f(a), f(b)]; })[0];
  for (const w of WALLS) {
    const m = new THREE.Matrix4().makeRotationY(w.turn ? Math.PI / 2 : 0).setPosition(w.x, 0, w.z), g = plain(G[w.kind].clone()), n = g.attributes.normal, p = g.attributes.position, c = new Float32Array(p.count * 3);
    const look = (s) => { const d = V(0, 0, s * 0.8).applyMatrix4(m), r = roomAt(d.x, d.z); return new THREE.Color(TINT[r ? r.id : 'out']); }, a = look(1), b = look(-1);
    for (let i = 0; i < p.count; i++) { const q = (n.getZ(i) > 0.5 || (Math.abs(n.getZ(i)) < 0.5 && p.getZ(i) > 0)) ? a : b; c.set([q.r, q.g, q.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); walls.push(g.applyMatrix4(m));
    const add = (q) => trims.push(q.applyMatrix4(m));
    if (w.kind === 'door') { add(ring(archLine(0.17), archLine(-0.01), 0.58, -0.29, CREAM)); for (const s of [-1, 1]) for (const f of [-1, 1]) add(slab(0.74, 0.34, 0.1, s * 1.83, 0.17, f * 0.27, '#5d5568')); } else for (const f of [-1, 1]) add(slab(CELL, 0.34, 0.1, 0, 0.17, f * 0.27, '#5d5568'));
    for (const f of [-1, 1]) { add(slab(CELL, 0.12, 0.16, 0, HIGH - 0.34, f * 0.28, CREAM)); add(slab(CELL, 0.2, 0.26, 0, HIGH - 0.1, f * 0.3, CREAM)); }
    if (w.kind === 'window') {
      add(ring(...frame, 0.62, -0.31, CREAM)); add(slab(2.1, 0.12, 0.74, 0, 1.04, 0, CREAM));
      for (const f of [-1, 1]) { const q = new THREE.PlaneGeometry(1.5, 2.0).translate(0, 2.08, 0); if (f < 0) q.rotateY(Math.PI); q.translate(0, 0, f * 0.255); glasses.push(q.applyMatrix4(m)); }
      if (w.dir) { // moonlight on the floor and in the air
        const s = w.dir, at = (x, y, z) => V(x, y, z * s).applyMatrix4(m), quad = (a1, b1, c1, d1) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([a1, b1, c1, d1].flatMap((o) => [o.x, o.y, o.z])), 3)); q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]), 2)); q.setIndex([0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0]); return q; };
        patches.push(quad(at(-0.4, 0.016, 4.3), at(1.5, 0.016, 4.3), at(1.35, 0.016, 1.5), at(-0.55, 0.016, 1.5)));
        beams.push(quad(at(-0.7, 3.0, 0.3), at(0.7, 3.0, 0.3), at(1.5, 0.02, 4.3), at(-0.4, 0.02, 4.3)), quad(at(-0.7, 1.2, 0.3), at(0.7, 1.2, 0.3), at(1.35, 0.02, 1.5), at(-0.55, 0.02, 1.5)));
      }
    }
  }
  /* yard walls, roof edge, ceilings */
  const tint = (g, c) => { const q = colored(flatUV(g), c); return plain(q); };
  const yard = (w, d, x, z) => { const g = new THREE.BoxGeometry(w, 2.9, d), u = g.attributes.uv, p = g.attributes.position; g.translate(x, 1.45, z); for (let i = 0; i < p.count; i++) u.setXY(i, (d > w ? p.getZ(i) : p.getX(i)) / CELL, p.getY(i) / HIGH); walls.push(plain(colored(g, TINT.yard))); trims.push(slab(w + 0.2, 0.16, d + 0.2, x, 2.96, z, CREAM)); };
  yard(0.5, 13.2, -15.4, 6.6); yard(0.5, 13.2, 15.4, 6.6); yard(12.6, 0.5, -8.9, 13.2); yard(12.6, 0.5, 8.9, 13.2);
  trims.push(slab(31.4, 0.5, 0.7, 0, HIGH + 0.25, 0, TINT.yard), slab(31.7, 0.14, 0.95, 0, HIGH + 0.55, 0, CREAM));
  for (let i = 0; i < 26; i++) trims.push(slab(0.5, 0.5, 0.3, -15.2 + i * 1.216, HIGH + 0.85, 0, TINT.yard));
  const lathe = (pts, seg, x, y, z, c) => trims.push(plain(colored(new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(...q)), seg).translate(x, y, z), c)));
  for (const x of [-11, 0, 11]) { const k = x ? 1 : 1.35, y = HIGH + 0.6; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) trims.push(slab(0.16 * k, 1.3 * k, 0.16 * k, x + a * 0.75 * k, y + 0.65 * k, -0.4 + b * 0.55 * k, CREAM)); trims.push(slab(2.3 * k, 0.14, 1.9 * k, x, y + 1.35 * k, -0.4, CREAM)); lathe([[0.95 * k, 0], [1.05 * k, 0.3 * k], [0.95 * k, 0.75 * k], [0.55 * k, 1.1 * k], [0.12 * k, 1.35 * k], [0.05 * k, 1.75 * k], [0, 1.8 * k]], 18, x, y + 1.4 * k, -0.4, '#b9624a'); }
  for (const r of ROOMS.slice(0, 3)) { const w = r.x1 - r.x0, d = r.z1 - r.z0, x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2; trims.push(slab(w, 0.1, d, x, HIGH + 0.05, z, DARK)); for (let i = 1; i < d / 2.2; i++) trims.push(slab(w, 0.2, 0.2, x, HIGH - 0.1, r.z0 + i * 2.2, WOOD)); }
  // the dark door on top of the stairs
  trims.push(slab(2.2, 0.16, 1.0, 5.2, 1.83, -12.75, '#8f9ab8'), slab(1.3, 2.2, 0.12, 5.2, 2.95, -12.92, '#3b2116'), slab(1.6, 0.14, 0.16, 5.2, 4.1, -12.9, CREAM), slab(0.14, 2.2, 0.16, 4.5, 2.95, -12.9, CREAM), slab(0.14, 2.2, 0.16, 5.9, 2.95, -12.9, CREAM));

  const put = (list, mat, name, o = {}) => { const m = new THREE.Mesh(mergeGeometries(list), mat); m.name = name; m.castShadow = !!o.cast && shadows; m.receiveShadow = !!o.get && shadows; if (o.order) m.renderOrder = o.order; root.add(m); return m; };
  const wallMat = clay({ map: wallPicture() }); put(walls, wallMat, 'walls', { get: 1 }); put(trims.map((g) => { g.deleteAttribute('uv'); return g; }), looks.body, 'trims', { get: 1 });
  const glass = moonGlass(), add = (o) => new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, ...o });
  put(glasses, new THREE.MeshBasicMaterial({ map: glass, transparent: true, fog: false, color: new THREE.Color(0.95, 0.95, 1.05) }), 'glass'); put(patches, add({ map: glass, color: new THREE.Color(0.2, 0.25, 0.4) }), 'patches', { order: 2 });
  const beam = paint(32, 128, (g) => { const a = g.createLinearGradient(0, 0, 0, 128); a.addColorStop(0, '#9db8ff'); a.addColorStop(1, '#000'); g.fillStyle = a; g.fillRect(0, 0, 32, 128); const b = g.createLinearGradient(0, 0, 32, 0); b.addColorStop(0, '#000'); b.addColorStop(0.3, '#0000'); b.addColorStop(0.7, '#0000'); b.addColorStop(1, '#000'); g.fillStyle = b; g.fillRect(0, 0, 32, 128); }); put(beams, add({ map: beam, color: new THREE.Color(0.17, 0.19, 0.26) }), 'beams', { order: 5 });

  /* floors */
  const floor = (r, map) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map })); m.position.set((r.x0 + r.x1) / 2, 0, (r.z0 + r.z1) / 2); m.receiveShadow = shadows; root.add(m); return m; };
  floor(ROOMS[0], marble([3, 3])); floor(ROOMS[1], tiles([4, 6])); floor(ROOMS[2], planks([4, 6])); floor({ x0: -15.4, x1: 15.4, z0: 0, z1: 13.5 }, stones([4.6, 2]));
  const road = paint(512, 512, (g, w) => { const r = dice(5); g.fillStyle = '#5b4a40'; g.fillRect(0, 0, w, w); for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? '#6f5c4e80' : '#43363080'; g.beginPath(); g.arc(r() * w, r() * w, 2 + r() * 9, 0, 7); g.fill(); } }, { repeat: [14, 5] }); floor({ x0: -42, x1: 42, z0: 13.5, z1: 44 }, road);

  /* furniture: one mesh per room and material */
  const heap = {}, dark = [], flame = [], warm = [];
  const drop = async (t) => {
    let ps; if (t.n === 'counter') ps = [{ kind: 'body', geo: mergeGeometries([slab(2.7, 0.8, 0.8, 0, 0.42, 0, '#9a5a38'), slab(2.86, 0.1, 0.96, 0, 0.88, 0, '#d8cfbc'), slab(2.5, 0.5, 0.84, 0, 0.42, 0, '#7a4428'), slab(2.72, 0.06, 0.9, 0, 0.03, 0, '#3c241a')]) }];
    else if (t.n === 'crate') { const q = [slab(0.98, 0.98, 0.98, 0, 0.5, 0, '#a06a3c')]; for (const s of [-1, 1]) for (const f of [-1, 1]) q.push(slab(1.06, 0.13, 0.13, 0, 0.5 + s * 0.45, f * 0.47, '#7a4a28'), slab(0.13, 0.13, 1.06, s * 0.47, 0.5 + f * 0.45, 0, '#7a4a28'), slab(0.13, 1.0, 0.13, s * 0.47, 0.5, f * 0.47, '#7a4a28')); ps = [{ kind: 'body', geo: mergeGeometries(q) }]; }
    else if (t.n === 'well') { const q = [], s = 14; for (let j = 0; j < 3; j++) for (let i = 0; i < s; i++) { const a = ((i + (j % 2) * 0.5) / s) * 6.283, k = 0.75 + (((i * 7 + j * 5) % 9) / 9) * 0.35; q.push(plain(colored(new THREE.BoxGeometry(0.46, 0.27, 0.3).rotateY(-a + Math.PI / 2).translate(Math.cos(a) * 1.0, 0.15 + j * 0.28, Math.sin(a) * 1.0), new THREE.Color('#9a94a0').multiplyScalar(k)))); } for (const d of [-1, 1]) q.push(slab(0.14, 2.3, 0.14, d * 1.0, 1.15, 0, WOOD)); q.push(slab(2.4, 0.14, 0.14, 0, 2.2, 0, WOOD), plain(colored(new THREE.CylinderGeometry(0.88, 0.88, 0.02, 20).translate(0, 0.5, 0), '#050713')), slab(0.03, 1.3, 0.03, 0.2, 1.5, 0, '#c9b48a'), plain(colored(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 12).translate(0.2, 0.86, 0), '#8a5a3a'))); ps = [{ kind: 'body', geo: mergeGeometries(q) }]; }
    else ps = (await pieces(t.n)).map((p) => ({ kind: p.kind, geo: plain(p.geo) }));
    const m = new THREE.Matrix4().compose(V(t.x, t.y || 0, t.z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), t.r || 0), V(t.k || 1, t.ky || t.k || 1, t.k || 1)), room = roomAt(t.x, Math.min(13, t.z)).id;
    for (const p of ps) { const g = p.geo.clone(); g.deleteAttribute('uv'); (heap[`${room} ${p.kind}`] ||= []).push(g.applyMatrix4(m)); }
    if (t.w && !t.y) dark.push(new THREE.PlaneGeometry(t.w + 0.9, t.d + 0.9).rotateX(-Math.PI / 2).translate(t.x, 0.012, t.z2 ?? t.z));
  };
  await Promise.all(THINGS.map(drop));
  await Promise.all(LAMPS.map(([x, y, z]) => drop({ n: 'lantern', x, y, z, r: x })));
  for (const [x, y, z, k] of LAMPS) { warm.push(new THREE.PlaneGeometry(5.4 * k, 5.4 * k).rotateX(-Math.PI / 2).translate(x, 0.02, z)); flame.push([x, y + 0.27, z, k]); }
  for (const [k, list] of Object.entries(heap)) { const type = k.split(' ')[1]; put(list, looks[type], k, { cast: type === 'body', get: type === 'body', order: type === 'glass' ? 4 : 0 }); }
  put(dark, new THREE.MeshBasicMaterial({ map: soft([[0, '#04061ae0'], [0.55, '#04061a90'], [1, '#04061a00']]), transparent: true, depthWrite: false }), 'dark', { order: 1 });
  const fire = soft([[0, '#ffb35a'], [0.25, '#c96a24'], [0.6, '#4a1f0c'], [1, '#000000']]); put(warm, add({ map: fire, color: new THREE.Color(0.55, 0.5, 0.45) }), 'warm', { order: 2 });
  const halo = soft([[0, '#fff0c0'], [0.12, '#ffb04a'], [0.4, '#6a2e0e'], [1, '#000000']]), halos = flame.map(([x, y, z, k]) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0.8 })); s.position.set(x, y, z); s.scale.setScalar(1.5 * k); s.userData.k = k; root.add(s); return s; });

  /* pictures on the walls */
  const face = await Promise.all(['uncle', 'daadi', 'raju'].map((n) => picture(`things/old-${n}.jpg`).catch(() => null)));
  const hang = [[0, -6.33, 2.75, -8.6, Math.PI / 2, 1.15], [1, 6.33, 2.75, -6.6, -Math.PI / 2, 1.2], [2, -6.33, 2.7, -4.7, Math.PI / 2, 0.95], [0, 15.12, 3.2, -6.7, -Math.PI / 2, 1.0], [1, -15.12, 2.8, -11, Math.PI / 2, 1.0]];
  for (const [i, x, y, z, a, k] of hang) if (face[i]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(k, k * 1.25), new THREE.MeshLambertMaterial({ map: face[i] })); m.position.set(x, y, z); m.rotation.y = a; m.rotateZ(0.03 * (i - 1)); root.add(m); }

  /* sky and far night */
  const dome = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 16), new THREE.MeshBasicMaterial({ map: sky(), side: THREE.BackSide, fog: false, depthWrite: false })); dome.rotation.y = 2.2; dome.renderOrder = -5; root.add(dome);

  /* the auto, with one wheel missing */
  const auto = new THREE.Group(), body = await thing('auto'), wheel = await thing('wheel'); body.add(wheel); wheel.position.set(-0.86, 0, -1.02); wheel.visible = false; auto.add(body); auto.position.set(AUTO.x, 0, AUTO.z); root.add(auto);
  auto.userData = { body, wheel };
  const under = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 4.4).rotateX(-Math.PI / 2), root.getObjectByName('dark').material); under.position.y = 0.014; auto.add(under);
  return { root, auto, halos, flames: flame };
}
