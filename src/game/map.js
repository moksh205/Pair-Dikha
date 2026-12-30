// The plan of the haveli: rooms, walls, furniture and useful places. Only numbers, no 3D here.
// x goes right, z goes towards the gate, everything is in meters.
export const CELL = 4.4;
export const HIGH = 4.9; // height of the rooms
const T = 0.24; // half of a wall
const DOOR = 1.3; // half of a door

export const ROOMS = [
  { id: 'hall', name: 'the hall', x0: -6.6, x1: 6.6, z0: -13.2, z1: 0 },
  { id: 'kitchen', name: 'the kitchen', x0: 6.6, x1: 15.4, z0: -13.2, z1: 0 },
  { id: 'store', name: 'the store room', x0: -15.4, x1: -6.6, z0: -13.2, z1: 0 },
  { id: 'yard', name: 'the yard', x0: -15.4, x1: 15.4, z0: 0, z1: 13.2 },
];
export const roomAt = (x, z) => ROOMS.find((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);

// Every wall piece is one cell long. kind: 'solid', 'window' or 'door'.
export const WALLS = [];
const row = (kinds, z, dir) => kinds.forEach((kind, i) => WALLS.push({ kind, x: -13.2 + i * CELL, z, turn: 0, dir }));
row(['solid', 'window', 'window', 'solid', 'window', 'window', 'solid'], -13.2, 1);
row(['window', 'door', 'window', 'door', 'window', 'door', 'window'], 0, -1);
const side = (kinds, x, dir) => kinds.forEach((kind, i) => WALLS.push({ kind, x, z: -11 + i * CELL, turn: 1, dir }));
side(['solid', 'window', 'solid'], -15.4, 1);
side(['door', 'solid', 'door'], -6.6, 0);
side(['door', 'solid', 'door'], 6.6, 0);
side(['solid', 'window', 'solid'], 15.4, -1);

// n: model, w and d: size on the floor for walking, h: height (over 1.5 hides people)
export const THINGS = [
  // hall
  { n: 'sofa', x: -3.7, z: -10.6, r: 0.5, w: 2.3, d: 1.7, h: 1.2 },
  { n: 'sofa', x: 4.3, z: -2.3, r: Math.PI - 0.35, w: 2.4, d: 1.5, h: 1.2 },
  { n: 'table', x: 0, z: -6.6, r: 0, w: 1.1, d: 1.1, h: 0.7 },
  { n: 'column', x: -2.9, z: -8.2, r: 0, k: 1.3, ky: 1.78, w: 0.86, d: 0.86, h: 5 },
  { n: 'column', x: 2.9, z: -8.2, r: 0, k: 1.3, ky: 1.78, w: 0.86, d: 0.86, h: 5 },
  { n: 'column', x: -2.9, z: -4.4, r: 0, k: 1.3, ky: 1.78, w: 0.86, d: 0.86, h: 5 },
  { n: 'column', x: 2.9, z: -4.4, r: 0, k: 1.3, ky: 1.78, w: 0.86, d: 0.86, h: 5 },
  { n: 'clock', x: -6.05, z: -6.6, r: Math.PI / 2, w: 0.7, d: 1.0, h: 3 },
  { n: 'trunk', x: -5.55, z: -0.9, r: 0.1, w: 1.35, d: 0.95, h: 0.95 },
  { n: 'stairs', x: 5.2, z: -10.15, r: 0, w: 2.2, d: 3.3, z2: -11.55, h: 2.4 },
  { n: 'chandelier', x: 0, z: -6.6, y: HIGH - 0.05, r: 0.2, k: 1.15 },
  // kitchen
  { n: 'stove', x: 11, z: -12.5, r: 0, w: 2.6, d: 0.95, h: 1 },
  { n: 'counter', x: 10.6, z: -3.5, r: 0, w: 2.8, d: 0.95, h: 1 },
  { n: 'shelf', x: 14.88, z: -9.2, r: -Math.PI / 2, w: 0.55, d: 1.75, h: 2.1 },
  { n: 'shelf', x: 14.88, z: -4.4, r: -Math.PI / 2, w: 0.55, d: 1.75, h: 2.1 },
  { n: 'table', x: 11.2, z: -7.9, r: 0, k: 1.25, w: 1.45, d: 1.45, h: 0.88 },
  { n: 'pot', x: 7.45, z: -12.5, r: 0, k: 1.3, w: 0.9, d: 0.8, h: 0.8 },
  { n: 'pot', x: 8.35, z: -12.6, r: 1, k: 1.0, w: 0.7, d: 0.7, h: 0.6 },
  // store room
  { n: 'shelf', x: -11.6, z: -9.05, r: 0, w: 1.75, d: 0.55, h: 2.1 },
  { n: 'shelf', x: -11.6, z: -9.6, r: Math.PI, w: 1.75, d: 0.55, h: 2.1 },
  { n: 'shelf', x: -10.0, z: -4.3, r: Math.PI / 2, w: 0.55, d: 1.75, h: 2.1 },
  { n: 'bed', x: -13.9, z: -2.4, r: 0, w: 1.4, d: 2.3, h: 0.65 },
  { n: 'trunk', x: -7.6, z: -6.4, r: -Math.PI / 2, w: 0.95, d: 1.35, h: 0.95 },
  { n: 'crate', x: -14.6, z: -7.0, r: 0.1, w: 1.1, d: 1.1, h: 1.0 },
  { n: 'crate', x: -14.5, z: -8.2, r: -0.15, w: 1.1, d: 1.1, h: 1.0 },
  { n: 'crate', x: -14.6, z: -7.5, y: 1.0, r: 0.5 },
  // yard
  { n: 'tree', x: -9.6, z: 7.4, r: 0.4, k: 1.5, w: 1.6, d: 1.6, h: 5 },
  { n: 'tulsi', x: -3.6, z: 5.0, r: 0, w: 1.15, d: 1.15, h: 1.2 },
  { n: 'well', x: 9.4, z: 6.6, r: 0, w: 2.3, d: 2.3, h: 1 },
  { n: 'pot', x: 5.2, z: 0.75, r: 0, k: 1.4, w: 0.9, d: 0.8, h: 0.8 },
  { n: 'pot', x: -5.4, z: 0.75, r: 2, k: 1.4, w: 0.9, d: 0.8, h: 0.8 },
  { n: 'gate', x: 0, z: 13.2, r: Math.PI },
];
export const AUTO = { x: 0, z: 9.3 }; // it looks to the gate
export const STOVE = { x: 10.4, z: -12.5 };
export const LAMPS = [
  // x, height, z, strength
  [-6.05, 1.02, -0.95, 1], [2.05, 0.02, -11.9, 1], [11.6, 0.98, -3.45, 0.9], [13.9, 0.02, -12.3, 0.9],
  [-7.9, 0.02, -11.8, 1], [-13.0, 0.02, -4.9, 0.8], [-2.2, 0.02, 0.75, 0.9], [3.3, 0.02, 12.2, 1], [-3.3, 0.02, 12.2, 1],
];

// Boxes nobody can walk through.
export const BOXES = [];
const box = (x, z, w, d, h) => BOXES.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h });
for (const w of WALLS) {
  const L = CELL / 2, m = (a, b) => (w.turn ? box(w.x, w.z + (a + b) / 2, T * 2, b - a, HIGH) : box(w.x + (a + b) / 2, w.z, b - a, T * 2, HIGH));
  if (w.kind === 'door') { m(-L, -DOOR); m(DOOR, L); } else m(-L, L);
}
for (const t of THINGS) if (t.w) box(t.x, t.z2 ?? t.z, t.w, t.d, t.h);
box(-15.4, 6.6, 0.5, 13.2, 3); box(15.4, 6.6, 0.5, 13.2, 3);
box(-9.05, 13.2, 13.2, 0.6, 3); box(9.05, 13.2, 13.2, 0.6, 3); box(0, 13.5, 6, 0.4, 0.4);
box(AUTO.x, AUTO.z, 2.1, 3.5, 1.4);

// Things you can search. big: also large parts fit in here.
export const SPOTS = [
  { room: 'hall', n: 'the old trunk', x: -5.55, z: -0.9, big: 1 }, { room: 'hall', n: 'the sofa', x: -3.7, z: -10.6, r: 2.2, big: 1 }, { room: 'hall', n: 'the sofa', x: 4.3, z: -2.3, r: 2.2, big: 1 }, { room: 'hall', n: 'the big clock', x: -6.05, z: -6.6 },
  { room: 'kitchen', n: 'the stove', x: 12.0, z: -12.4, r: 1.8 }, { room: 'kitchen', n: 'the counter', x: 10.6, z: -3.5, r: 2.2, big: 1 }, { room: 'kitchen', n: 'the masala shelf', x: 14.88, z: -9.2, big: 1 }, { room: 'kitchen', n: 'the pickle shelf', x: 14.88, z: -4.4, big: 1 }, { room: 'kitchen', n: 'the plants', x: 7.8, z: -12.5 },
  { room: 'store', n: 'the dusty shelf', x: -11.6, z: -9.0, big: 1 }, { room: 'store', n: 'the back shelf', x: -11.6, z: -9.7, big: 1 }, { room: 'store', n: 'the lone shelf', x: -10.0, z: -4.3, big: 1 }, { room: 'store', n: 'the bed', x: -13.9, z: -2.4, r: 2.2, big: 1 }, { room: 'store', n: 'the locked trunk', x: -7.6, z: -6.4, big: 1 }, { room: 'store', n: 'the crates', x: -14.5, z: -7.6, big: 1 },
  { room: 'yard', n: 'the well', x: 9.4, z: 6.6, r: 2.5 }, { room: 'yard', n: 'the tulsi', x: -3.6, z: 5.0 },
];
export const STARTS = [[-1.1, 5.4], [1.1, 5.4], [-2.1, 6.4], [2.1, 6.4], [-0.4, 4.2], [0.9, 4.2]];
export const PUSH = [[-0.62, 6.9], [0.62, 6.9], [-1.5, 7.3], [1.5, 7.3], [0, 6.4], [-2.0, 8.2], [2.0, 8.2]]; // behind the auto

// Good places for a bhoot who does not want to show its feet: it stands behind something low.
export const COVERS = [
  { x: -4.35, z: -11.85, tx: -3.1, tz: -9 }, { x: 4.75, z: -1.0, tx: 3.6, tz: -4 }, { x: 10.6, z: -2.55, tx: 10.6, tz: -6 }, { x: 10.6, z: -4.5, tx: 10.6, tz: -1 },
  { x: 11.2, z: -9.15, tx: 11.2, tz: -5.6 }, { x: -12.8, z: -2.2, tx: -15, tz: -2.2 }, { x: 9.4, z: 8.3, tx: 9.4, tz: 4 }, { x: 9.4, z: 4.95, tx: 9.4, tz: 9 }, { x: 0, z: -7.7, tx: 0, tz: -4 },
];
// Places to come from and to go to.
export const CORNERS = [[-13.6, -11.6], [13.6, -11], [-8, -2.6], [8.2, -1.6], [-12, 2.4], [12.6, 2.4], [0, -11.4], [-13, 11.4], [13, 11.4], [5.4, -7.2], [-5.2, -3.4], [13.4, -6.6]];

/* ---------- walking and looking ---------- */
export function bump(p, r = 0.32) {
  // push a round person out of all boxes
  for (let k = 0; k < 2; k++) {
    for (const b of BOXES) {
      const cx = Math.max(b.x0, Math.min(p.x, b.x1)), cz = Math.max(b.z0, Math.min(p.z, b.z1));
      let dx = p.x - cx, dz = p.z - cz; const d = Math.hypot(dx, dz);
      if (d >= r) continue;
      if (d > 1e-5) { dx /= d; dz /= d; p.x = cx + dx * r; p.z = cz + dz * r; } else {
        const l = p.x - b.x0, rr = b.x1 - p.x, u = p.z - b.z0, dn = b.z1 - p.z, m = Math.min(l, rr, u, dn);
        if (m === l) p.x = b.x0 - r; else if (m === rr) p.x = b.x1 + r; else if (m === u) p.z = b.z0 - r; else p.z = b.z1 + r;
      }
    }
  }
  p.x = Math.max(-15, Math.min(15, p.x)); p.z = Math.max(-12.8, Math.min(12.7, p.z));
  return p;
}
export function clear(ax, az, bx, bz, tall = 1.5) {
  // can you see from a to b?
  const dx = bx - ax, dz = bz - az;
  for (const b of BOXES) {
    if (b.h < tall) continue;
    let t0 = 0, t1 = 1, hit = true;
    for (const [o, d, lo, hi] of [[ax, dx, b.x0, b.x1], [az, dz, b.z0, b.z1]]) {
      if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) hit = false; continue; }
      let a = (lo - o) / d, c = (hi - o) / d; if (a > c) [a, c] = [c, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) hit = false;
    }
    if (hit) return false;
  }
  return true;
}

/* ---------- finding the way ---------- */
const S = 0.35, X0 = -15.4, Z0 = -13.2, W = Math.ceil(30.8 / S), H = Math.ceil(26.4 / S);
const free = new Uint8Array(W * H);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const x = X0 + (i + 0.5) * S, z = Z0 + (j + 0.5) * S;
  free[j * W + i] = BOXES.every((b) => Math.hypot(x - Math.max(b.x0, Math.min(x, b.x1)), z - Math.max(b.z0, Math.min(z, b.z1))) > 0.4) ? 1 : 0;
}
const at = (x, z) => [Math.max(0, Math.min(W - 1, Math.floor((x - X0) / S))), Math.max(0, Math.min(H - 1, Math.floor((z - Z0) / S)))];
function near(i, j) {
  if (free[j * W + i]) return j * W + i;
  for (let r = 1; r < 8; r++) { let best = -1, bd = 99; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= W || y >= H || !free[y * W + x]) continue; const d = a * a + b * b; if (d < bd) { bd = d; best = y * W + x; } } if (best >= 0) return best; }
  return j * W + i;
}
const open = (a, b) => { // straight way without a bump
  let x = a % W, y = (a / W) | 0; const X = b % W, Y = (b / W) | 0, n = Math.max(Math.abs(X - x), Math.abs(Y - y)) * 2;
  for (let k = 0; k <= n; k++) if (!free[Math.round(y + ((Y - y) * k) / (n || 1)) * W + Math.round(x + ((X - x) * k) / (n || 1))]) return false;
  return true;
};
export function way(ax, az, bx, bz) {
  const s = near(...at(ax, az)), e = near(...at(bx, bz)); if (s === e) return [[bx, bz]];
  const g = new Float32Array(W * H).fill(1e9), from = new Int32Array(W * H).fill(-1), shut = new Uint8Array(W * H), heap = [[0, s]]; g[s] = 0;
  const h = (c) => Math.hypot((c % W) - (e % W), ((c / W) | 0) - ((e / W) | 0));
  const push = (v) => { heap.push(v); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return t; };
  while (heap.length) {
    const c = pop()[1]; if (c === e) break; if (shut[c]) continue; shut[c] = 1; const x = c % W, y = (c / W) | 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      if (!a && !b) continue; const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const n = Y * W + X;
      if (!free[n] || (a && b && (!free[y * W + X] || !free[Y * W + x]))) continue; const q = g[c] + (a && b ? 1.414 : 1); if (q < g[n]) { g[n] = q; from[n] = c; push([q + h(n), n]); }
    }
  }
  if (from[e] < 0) return [[bx, bz]];
  const line = [e]; while (line.at(-1) !== s) line.push(from[line.at(-1)]); line.reverse();
  const out = []; let i = 0; while (i < line.length - 1) { let j = line.length - 1; while (j > i + 1 && !open(line[i], line[j])) j--; out.push([X0 + ((line[j] % W) + 0.5) * S, Z0 + (((line[j] / W) | 0) + 0.5) * S]); i = j; }
  return out;
}
export const reachable = (x, z) => { const [i, j] = at(x, z); return !!free[j * W + i]; };
