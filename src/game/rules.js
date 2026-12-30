// The rules of one night. This runs only on the computer of the person who made the room.
// It knows nothing about pictures: it gets inputs, moves the bhoot and says what happened.
import { AUTO, CORNERS, COVERS, PUSH, ROOMS, SPOTS, STARTS, STOVE, bump, clear, roomAt, way } from './map.js';

export const NIGHT = 360; // seconds from midnight to 4 AM
export const PARTS = { can: 'petrol can', battery: 'battery', wheel: 'spare wheel', laddoo: 'laddoo box' };
export const REACH = { part: 1.75, spot: 1.95, auto: 3.1, stove: 2.1, chai: 2.0, push: 3.4 };
const DIG = 1.5, CHICKEN = 45, PUSHING = 9, DANCE = 3, DARK = 5;
const pick = (a) => a[(Math.random() * a.length) | 0], dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), span = (a, b) => a + Math.random() * (b - a);
const turnTo = (a, b, k) => { let d = (b - a) % 6.28318; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; return a + d * Math.min(1, k); };
const toAuto = (p) => { const dx = Math.max(0, Math.abs(p.x - AUTO.x) - 1.05), dz = Math.max(0, Math.abs(p.z - AUTO.z) - 1.75); return Math.hypot(dx, dz) + 1.4; };

// What the Hand button does right now. The screen uses the same answer for its hint.
export function hand(g, me) {
  if (!me || g.over) return null;
  if (me.chick) return null;
  if (me.carry === 'chai') { const f = g.players.find((p) => p.id !== me.id && p.chick && dist(p, me) < REACH.chai); return f ? { do: 'chai', to: f.id, text: `Give chai to ${f.name}` } : { do: 'drop', text: 'Put the chai away', quiet: 1 }; }
  if (me.carry !== null && me.carry !== undefined) return toAuto(me) < REACH.auto ? { do: 'fit', text: `Put the ${PARTS[g.parts[me.carry].k]} in the auto` } : { do: 'drop', text: 'Put it down', quiet: 1 };
  if (g.parts.every((p) => p.in) && toAuto(me) < REACH.push && me.z < AUTO.z + 0.4) return { do: 'push', text: 'Hold to push the auto' };
  let best = null; g.parts.forEach((p, i) => { const d = dist(p, me); if (!p.in && !p.by && p.spot < 0 && d < REACH.part && (!best || d < best.d)) best = { d, i, k: p.k }; });
  if (best) return { do: 'take', i: best.i, text: `Pick up the ${PARTS[best.k]}` };
  if (!best && !(g.players.some((p) => p.id !== me.id && p.chick) && dist(STOVE, me) < REACH.stove)) {
    SPOTS.forEach((p, i) => { const d = dist(p, me); if (!g.opened[i] && d < (p.r || REACH.spot) && (!best || d < best.d)) best = { d, i, n: p.n }; });
    if (best) return { do: 'search', i: best.i, text: `Hold to search ${best.n}` };
  }
  if (g.players.some((p) => p.id !== me.id && p.chick) && dist(STOVE, me) < REACH.stove) return { do: 'brew', text: 'Take chai for your friend' };
  return null;
}

export class Rules {
  constructor(people, say) { // say(event) tells everybody what happened
    this.say = say; this.t = 0; this.over = null; this.push = 0; this.hour = 0;
    this.players = people.map((p, i) => ({ id: p.id, name: p.name, who: p.who, lines: p.lines, bot: !!p.bot, x: STARTS[i][0], y: 0, z: STARTS[i][1], ry: Math.PI, rx: 0, v: 0, torch: true, hold: false, carry: null, chick: 0, dance: 0, dark: 0, dig: 0, digs: -1, trail: [], brain: p.bot ? { wait: 9 } : null }));
    // hide the four things in four places, never two in one room of the house
    const mix = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((v) => v[1]), rooms = [...mix(['hall', 'kitchen', 'store']), pick(['hall', 'kitchen', 'store', 'yard'])], used = [];
    this.opened = SPOTS.map(() => 0); this.parts = [...mix(['can', 'battery', 'wheel']), 'laddoo'].map((k, i) => { const big = k === 'wheel' || k === 'battery', c = mix(SPOTS.map((q, n) => ({ q, n })).filter((o) => o.q.room === rooms[i] && !used.includes(o.n) && (!big || o.q.big)))[0]; used.push(c.n); return { k, x: c.q.x, y: 0, z: c.q.z, by: null, in: false, spot: c.n }; });
    this.b = { on: false, x: 0, z: 0, ry: 0, v: 0, y: 0, torch: true, as: {}, mode: 'gone', until: 20, hop: 0, grab: 0, push: false, wave: 0 };
    this.last = 0; this.firstSeen = false;
  }
  get(id) { return this.players.find((p) => p.id === id); }
  add(p) { // somebody comes in later
    if (this.get(p.id)) return; const s = STARTS[this.players.length % STARTS.length]; this.players.push({ id: p.id, name: p.name, who: p.who, lines: p.lines, bot: !!p.bot, x: s[0], y: 0, z: s[1], ry: Math.PI, rx: 0, v: 0, torch: true, hold: false, carry: null, chick: 0, dance: 0, dark: 0, dig: 0, digs: -1, trail: [], brain: p.bot ? { wait: 9 } : null });
  }
  leave(id) { const p = this.get(id); if (!p) return; this.letGo(p); this.players = this.players.filter((q) => q !== p); const b = this.b; if (b.on && (b.prey === id || Object.values(b.as).includes(id))) this.vanish(12); }

  /* ---------- what players do ---------- */
  move(id, m) { const p = this.get(id); if (!p || p.bot) return; p.x = m.x; p.y = m.y; p.z = m.z; p.ry = m.ry; p.rx = m.rx; p.v = m.v; p.torch = m.torch; p.hold = m.hold; if (m.y > 0.25 && !p.up) { p.up = true; this.hopped(p); } if (m.y < 0.05) p.up = false; }
  letGo(p) { if (p.carry === null) return; if (p.carry !== 'chai') { const q = this.parts[p.carry], s = { x: p.x + Math.sin(p.ry) * 0.75, z: p.z + Math.cos(p.ry) * 0.75 }; bump(s, 0.3); q.by = null; q.x = s.x; q.z = s.z; q.y = 0; } p.carry = null; }
  use(id) {
    const p = this.get(id), a = p && hand(this, p); if (!a) return;
    if (a.do === 'search' || a.do === 'push') return; if (a.do === 'take') { this.parts[a.i].by = id; p.carry = a.i; this.say(['take', id, a.i]); }
    if (a.do === 'drop') { this.letGo(p); this.say(['drop', id]); }
    if (a.do === 'fit') { const q = this.parts[p.carry]; q.in = true; q.by = null; p.carry = null; this.say(['fit', id, q.k, this.parts.every((x) => x.in)]); }
    if (a.do === 'brew') { p.carry = 'chai'; this.say(['brew', id]); }
    if (a.do === 'chai') { p.carry = null; this.heal(this.get(a.to), id); }
  }
  dig(p, dt) { // searching takes a moment, and you do not see who comes from behind
    const a = p.hold && hand(this, p); if (!a || a.do !== 'search') { p.dig = 0; p.digs = -1; return; }
    if (p.digs !== a.i) { p.digs = a.i; p.dig = 0; } p.dig += dt; if (p.dig < DIG) return; p.dig = 0; p.digs = -1; this.opened[a.i] = 1; const n = this.parts.findIndex((q) => q.spot === a.i);
    if (n < 0) this.say(['empty', p.id, a.i, (Math.random() * 100) | 0]); else { const q = this.parts[n]; q.spot = -1; q.by = p.id; p.carry = n; this.say(['found', p.id, a.i, n]); }
  }
  heal(p, by) { if (!p || !p.chick) return; p.chick = 0; this.say(['back', p.id, by || null]); }
  line(id, i) { const p = this.get(id); if (!p || this.over) return; this.say(['line', id, p.chick ? -1 : i]); }
  greet(id) { const p = this.get(id); if (p && !p.chick) this.say(['wave', id]); }
  hopped(p) { const b = this.b; if (b.on && Object.values(b.as).includes(p.id) && ['act', 'come', 'close', 'join'].includes(b.mode)) b.hop = this.t + 1; }
  shout(id, to) { // Pair dikha!
    const p = this.get(id); if (!p || p.chick || this.over || this.t < (p.quiet || 0) || !p.torch) return; p.quiet = this.t + 1.6; const b = this.b;
    if (to === 'b' && b.on) { p.good = (p.good || 0) + 1; this.say(['shout', id, 'b', 1, [b.x, b.z], b.as]); this.vanish([38, 33, 28, 22][this.hour]); return; }
    const f = this.get(to); if (!f) { this.say(['shout', id, null, 0]); return; }
    if (f.chick) { this.say(['shout', id, null, 0]); return; }
    f.dance = this.t + DANCE; p.dark = this.t + DARK; p.bad = (p.bad || 0) + 1; this.say(['shout', id, to, 0]);
  }
  vanish(s) { const b = this.b; b.on = false; b.mode = 'gone'; b.until = this.t + s; b.push = false; b.grab = 0; b.path = null; b.hop = 0; }

  /* ---------- time ---------- */
  tick(dt) {
    if (this.over) return; this.t += dt; const h = Math.min(3, Math.floor((this.t / NIGHT) * 4)); if (h !== this.hour) { this.hour = h; this.say(['bell', h]); }
    if (this.t >= NIGHT) return this.end('late');
    for (const p of this.players) { if (p.chick && this.t > p.chick) this.heal(p); if (p.bot) this.friend(p, dt); this.dig(p, dt); if (p.carry !== null && p.carry !== 'chai') { const q = this.parts[p.carry]; q.x = p.x; q.z = p.z; } }
    if (this.t - this.last >= 0.1) { this.last = this.t; for (const p of this.players) { p.trail.push([this.t, p.x, p.z, p.ry, p.v]); if (p.trail.length > 600) p.trail.shift(); } }
    this.ghost(dt);
    if (this.players.length && this.players.every((p) => p.chick)) return this.end('chickens');
    if (this.parts.every((p) => p.in)) {
      const n = this.players.filter((p) => p.hold && !p.chick && toAuto(p) < REACH.push && p.z < AUTO.z + 0.4).length; if (n) this.push = Math.min(1, this.push + (dt / PUSHING) * Math.min(1, n / this.players.length)); else this.push = Math.max(0, this.push - dt / 30);
      if (this.push >= 1) this.drive();
    }
  }
  drive() {
    const near = this.players.filter((p) => dist(p, AUTO) < 7), left = this.players.filter((p) => !near.includes(p)), ghost = this.b.on && dist(this.b, AUTO) < 7;
    this.end(ghost ? 'photo' : left.length ? 'left' : 'win', near.map((p) => p.id), ghost, left.map((p) => p.id));
  }
  end(how, near = [], ghost = false, left = []) { this.over = how; this.say(['end', { how, near, ghost, left, as: this.b.as, t: Math.round(this.t), good: this.players.map((p) => [p.id, p.good || 0, p.bad || 0]) }]); }

  /* ---------- walking for the bhoot and the computer friend ---------- */
  go(o, x, z, speed, dt, stop = 0.25) { // returns true when it is there
    if (!o.path || Math.hypot(o.goal[0] - x, o.goal[1] - z) > 0.7 || this.t > o.again) { o.path = way(o.x, o.z, x, z); o.goal = [x, z]; o.again = this.t + 1.2; }
    if (Math.hypot(o.x - x, o.z - z) < stop) { o.v = 0; return true; }
    let q = o.path[0]; while (o.path.length > 1 && Math.hypot(q[0] - o.x, q[1] - o.z) < 0.28) { o.path.shift(); q = o.path[0]; }
    const dx = q[0] - o.x, dz = q[1] - o.z, d = Math.hypot(dx, dz); if (d < 0.12) { o.v = 0; return true; }
    o.ry = turnTo(o.ry, Math.atan2(dx, dz), dt * 8); const s = Math.min(d, speed * dt); o.x += (dx / d) * s; o.z += (dz / d) * s; o.v = speed; const c = bump({ x: o.x, z: o.z }, 0.3); o.x = c.x; o.z = c.z; return false;
  }
  face(o, p, dt, k = 7) { o.ry = turnTo(o.ry, Math.atan2(p.x - o.x, p.z - o.z), dt * k); }
  seen(x, z, near = 0) { return this.players.some((p) => !p.bot && (Math.hypot(p.x - x, p.z - z) < near || (Math.hypot(p.x - x, p.z - z) < 16 && clear(p.x, p.z, x, z)))); }

  /* ---------- the bhoot ---------- */
  ghost(dt) {
    const b = this.b, T = this.t, ready = this.parts.every((p) => p.in);
    if (b.mode === 'gone') { if (T > b.until) this.arrive(ready); return; }
    const prey = this.get(b.prey); if (!prey || (prey.chick && b.mode !== 'join')) { if (b.mode !== 'leave') { b.mode = 'leave'; b.until = T + 9; b.path = null; } }
    if (ready && b.mode !== 'join' && b.mode !== 'leave') { b.mode = 'join'; b.spot = pick(PUSH.slice(0, 4)); b.path = null; }
    b.y = 0; if (b.hop) { const k = T - b.hop; if (k > 0.5) b.hop = 0; else if (k > 0) b.y = Math.sin((k / 0.5) * Math.PI) * 0.55; }
    const fast = 2.5 + this.hour * 0.22, d = prey ? dist(b, prey) : 99;
    if (b.mode === 'trail') { // walk exactly the way your friend walked
      const f = b.film, i = (b.frame += dt * 10); if (i >= f.length - 1 || (i > 25 && d < 5.5 && clear(b.x, b.z, prey.x, prey.z))) { b.mode = 'come'; b.path = null; b.until = T + 22; } else { const a = f[i | 0], c = f[(i | 0) + 1], k = i % 1; b.x = a[1] + (c[1] - a[1]) * k; b.z = a[2] + (c[2] - a[2]) * k; b.ry = turnTo(a[3], c[3], k); b.v = a[4]; }
    } else if (b.mode === 'come') {
      if (this.hour >= 2 && !b.cover && Math.random() < dt * 0.9) { const c = COVERS.filter((q) => { const a = Math.hypot(q.x - prey.x, q.z - prey.z); return a > 2.4 && a < 9 && clear(q.x, q.z, prey.x, prey.z); }).sort((q, w) => Math.hypot(q.x - b.x, q.z - b.z) - Math.hypot(w.x - b.x, w.z - b.z))[0]; if (c) b.cover = c; }
      if (b.sneak === undefined) b.sneak = this.hour >= 1 && Math.random() < 0.4; if (b.sneak && d < 4 && !b.cover) { b.mode = 'close'; b.until = T + 9; b.path = null; return; }
      const c = b.cover, there = c ? this.go(b, c.x, c.z, fast, dt) : (d < 2.9 && clear(b.x, b.z, prey.x, prey.z) ? ((b.v = 0), true) : this.go(b, prey.x, prey.z, fast, dt));
      if (there) { b.mode = 'act'; b.step = 0; b.until = T + (c ? 11 : span(2.4, 4.2)); } else if (T > b.until) { b.mode = 'leave'; b.until = T + 9; b.path = null; }
    } else if (b.mode === 'act') {
      this.face(b, prey, dt); b.v = 0; const k = b.step; if (k === 0) { b.step = T + 0.5; } else if (T > b.step) { b.step = T + span(2.2, 3.6); this.talk(b, prey); }
      if (b.cover) { if (d < 1.55) { b.mode = 'grab'; b.grab = T; } } else if (d < 1.25) { b.mode = 'grab'; b.grab = T; }
      if (T > b.until) { if (b.cover) { b.cover = null; b.mode = Math.random() < 0.5 ? 'close' : 'leave'; } else b.mode = 'close'; b.until = T + (b.mode === 'close' ? 8 : 9); b.path = null; }
    } else if (b.mode === 'close') {
      if (d < 1.2) { b.mode = 'grab'; b.grab = T; } else { this.go(b, prey.x, prey.z, 1.9 + this.hour * 0.28, dt, 1.0); if (T > b.until) { b.mode = 'leave'; b.until = T + 9; b.path = null; } }
    } else if (b.mode === 'grab') {
      this.face(b, prey, dt, 12); b.v = 0; if (T - b.grab > 0.85 - this.hour * 0.08) { if (d < 1.7 && !prey.chick) this.caught(prey); else { b.mode = 'close'; b.until = T + 5; b.grab = 0; b.path = null; } }
    } else if (b.mode === 'leave') {
      if (!b.away) b.away = CORNERS.map((q) => ({ q, d: Math.min(...this.players.filter((p) => !p.bot).map((p) => Math.hypot(p.x - q[0], p.z - q[1])), 40) + Math.random() * 4 })).sort((a, c) => c.d - a.d)[0].q;
      const there = this.go(b, b.away[0], b.away[1], 3, dt); if ((there || T > b.until) && !this.seen(b.x, b.z, 4)) { b.away = null; this.vanish(span(8, 15) - this.hour); } else if (T > b.until + 12) { b.away = null; this.vanish(12); }
    } else if (b.mode === 'join') { // it "helps" to push and wants to come home with you
      const there = this.go(b, b.spot[0], b.spot[1], 3, dt, 0.3); b.push = there; if (there) { b.ry = turnTo(b.ry, 0, dt * 8); if (T > (b.step || 0) && this.hour >= 0) { b.step = T + span(5, 9); this.talk(b, prey || this.players[0]); } }
    }
  }
  talk(b, prey) { const f = this.get(b.as[prey.id]); if (!f) return; if (this.hour >= 1 || this.push > 0 ? Math.random() < 0.75 : false) this.say(['line', 'b', (Math.random() * 4) | 0]); else { this.say(['wave', 'b']); } }
  arrive(ready) {
    const b = this.b, real = this.players.filter((p) => !p.bot && !p.chick); if (!real.length || this.players.length < 2) { b.until = this.t + 3; return; }
    const prey = pick(real), others = this.players.filter((p) => p !== prey && !p.chick); if (!others.length) { b.until = this.t + 4; return; } const f = pick(others);
    b.prey = prey.id; b.as = {}; for (const p of this.players) b.as[p.id] = p === f ? (p === prey ? f.id : prey.id) : f.id; // everybody sees a friend, never themselves
    Object.assign(b, { sneak: undefined, cover: null, away: null, path: null, hop: 0, grab: 0, push: false, step: 0, y: 0, torch: f.torch });
    if (ready) { const c = CORNERS.map((q) => ({ q, s: this.seen(q[0], q[1], 5) ? 1 : 0, d: Math.hypot(q[0] - AUTO.x, q[1] - AUTO.z) })).sort((a, c2) => a.s - c2.s || a.d - c2.d)[0].q; b.x = c[0]; b.z = c[1]; b.mode = 'join'; b.spot = pick(PUSH.slice(0, 4)); b.on = true; return; }
    const from = f.trail.findIndex(([t, x, z]) => this.t - t < 46 && this.t - t > 6 && Math.hypot(x - prey.x, z - prey.z) > 5 && Math.hypot(x - f.x, z - f.z) > 3 && !this.seen(x, z, 4));
    if (from >= 0) { b.film = f.trail.slice(from, from + 130).map((q) => q.slice()); b.frame = 0; b.x = b.film[0][1]; b.z = b.film[0][2]; b.ry = b.film[0][3]; b.mode = 'trail'; } else {
      const c = CORNERS.filter((q) => !this.seen(q[0], q[1], 6)).sort((a, c2) => Math.hypot(a[0] - prey.x, a[1] - prey.z) - Math.hypot(c2[0] - prey.x, c2[1] - prey.z)); if (!c.length) { b.until = this.t + 2; return; } const s = c[Math.min(c.length - 1, (Math.random() * 3) | 0)]; b.x = s[0]; b.z = s[1]; b.mode = 'come'; b.until = this.t + 24;
    }
    b.on = true;
  }
  caught(p) { this.letGo(p); p.chick = this.t + CHICKEN; p.dance = 0; this.say(['caught', p.id, [this.b.x, this.b.z]]); this.vanish(span(20, 27) - this.hour * 2); }

  /* ---------- the computer friend, for practice ---------- */
  friend(p, dt) {
    const m = p.brain, T = this.t; if (p.chick) { p.v = 0; if (!m.wp || T > m.rest) { m.wp = [p.x + span(-2, 2), p.z + span(-2, 2)]; m.rest = T + 2; p.path = null; } this.go(p, m.wp[0], m.wp[1], 2.2, dt); return; }
    p.hold = false; if (p.dance > T) { p.v = 0; return; }
    const you = this.players.find((q) => !q.bot), near = you ? dist(p, you) : 99, see = you && near < 8 && clear(p.x, p.z, you.x, you.z);
    if (see && T > (m.hello || 0)) { m.hello = T + span(13, 24); if (Math.random() < 0.45) this.greet(p.id); else this.line(p.id, (Math.random() * 4) | 0); m.stop = T + 1.4; }
    if (T < (m.stop || 0)) { p.v = 0; if (you) this.face(p, you, dt); return; }
    const sick = this.players.find((q) => q.chick); if (sick && p.carry !== 'chai' && p.carry !== null) { this.letGo(p); }
    if (sick) { if (p.carry !== 'chai') { if (this.go(p, STOVE.x, STOVE.z + 0.95, 2.7, dt, 0.5)) { p.carry = 'chai'; this.say(['brew', p.id]); } } else if (this.go(p, sick.x, sick.z, 2.9, dt, 1.3)) { p.carry = null; this.heal(sick, p.id); } return; }
    if (p.carry === 'chai') p.carry = null;
    if (this.parts.every((q) => q.in)) { const s = PUSH[1]; if (this.go(p, s[0], s[1], 2.7, dt, 0.3)) { p.ry = turnTo(p.ry, 0, dt * 8); p.hold = !!you && toAuto(you) < 4.5; } return; }
    if (p.carry !== null) { if (this.go(p, 0, 7.1, 2.35, dt, 0.5)) this.use(p.id); return; }
    if (m.wait > 0) { m.wait -= dt; if (!m.spot || T > m.turn) { m.spot = pick(CORNERS); m.turn = T + 14; p.path = null; } if (this.go(p, m.spot[0], m.spot[1], 2.5, dt, 0.6)) { m.turn = Math.min(m.turn, T + span(1, 3)); } return; }
    const lying = this.parts.findIndex((q) => !q.in && !q.by && q.spot < 0); // something that was put down
    if (lying >= 0) { const o = this.parts[lying]; if (this.go(p, o.x, o.z, 2.6, dt, 1.2) || dist(p, o) < 1.3) this.use(p.id); return; }
    const free = SPOTS.map((q, i) => ({ q, i })).filter((o) => !this.opened[o.i]); if (!free.length || this.parts.every((q) => q.spot < 0)) { m.wait = 5; return; }
    if (m.want === undefined || this.opened[m.want]) { m.want = pick(free.sort((a, c) => dist(a.q, p) - dist(c.q, p)).slice(0, 4)).i; m.tired = 0; }
    const o = SPOTS[m.want]; m.tired = (m.tired || 0) + dt; if (m.tired > 16) { m.want = undefined; return; }
    if (this.go(p, o.x, o.z, 2.6, dt, 1.2) || dist(p, o) < 1.7) { this.face(p, o, dt); p.v = 0; p.hold = true; if (p.dig > DIG - 0.1) m.wait = span(5, 11); }
  }

  /* ---------- what everybody needs to know, many times a second ---------- */
  news() {
    const r = (v) => Math.round(v * 100) / 100, b = this.b, T = this.t;
    return { t: r(T), h: this.hour, u: r(this.push), p: this.players.map((p) => [p.id, r(p.x), r(p.y), r(p.z), r(p.ry), r(p.rx), r(p.v), (p.torch && p.dark < T ? 1 : 0) | (p.hold ? 2 : 0) | (p.dance > T ? 4 : 0), p.carry === null ? -1 : p.carry === 'chai' ? 9 : p.carry, p.chick ? Math.ceil(p.chick - T) : 0, p.dark > T ? r(p.dark - T) : 0, p.digs >= 0 ? r(Math.min(1, p.dig / DIG)) : 0]),
      b: b.on ? [r(b.x), r(b.y), r(b.z), r(b.ry), r(b.v), (b.torch ? 1 : 0) | (b.push ? 2 : 0), b.grab && b.mode === 'grab' ? 1 : 0, b.as] : 0, o: this.parts.map((q) => [q.k, r(q.x), r(q.y), r(q.z), q.by || 0, q.in ? 1 : 0, q.spot]), s: this.opened.join('') };
  }
}
export const roomName = (x, z) => roomAt(x, z)?.name || 'the gate';
export { ROOMS };
