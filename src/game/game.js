// What you see and do: your eyes, your torch, your friends, the bhoot and all effects.
import * as THREE from 'three';
import { build } from './house.js';
import { Actor } from './actor.js';
import { glb, looks, thing } from './kit.js';
import { AUTO, STOVE, bump, clear, roomAt } from './map.js';
import { NIGHT, PARTS, hand } from './rules.js';
import { input, letGo, listen, press } from './input.js';
import { sound } from './sound.js';
import { feed, get, set, toast } from '../store.js';

export const TOP = { arjun: '#ff7a2f', priya: '#12a594', uncle: '#f4efe2', daadi: '#8f4fc4', raju: '#3f9e5a', simran: '#2f6fe0' };
const SKIN = { arjun: '#e0a678', priya: '#eab68c', uncle: '#d69a70', daadi: '#e2ae85', raju: '#bd7d52', simran: '#e6ae84' };
const LAG = 120, V = () => new THREE.Vector3(), v = V(), w = V(), u = V(), EYE = 1.52, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const spin = (a, b, k) => { let d = (b - a) % 6.28318; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; return a + d * k; };
const EMPTY = ['Only old chappals.', 'Only dust.', 'A very old newspaper.', 'One sock. Whose is it?', 'A spider says hello.', 'Only an empty pickle jar.', 'A 2 rupee coin. You put it back.', 'Nothing. Did something move?', 'A photo of somebody’s uncle.', 'Only a broken remote.'];
const HOURS = ['', 'It is 1 AM. The bhoot can use your lines now.', 'It is 2 AM. The bhoot hides its feet now.', 'It is 3 AM. The bhoot is faster now.'];

export class Game {
  constructor(canvas, tags) {
    this.canvas = canvas; this.tags = tags; this.mode = 'menu'; this.actors = new Map(); this.fakes = new Map(); this.lineup = []; this.buf = []; this.fx = []; this.bits = []; this.time = 0; this.me = { x: 0, y: 0, z: 0, ry: 0, rx: 0, vy: 0, v: 0, bob: 0, chick: 0 }; this.torch = { on: true, left: 1 };
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.16; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.s = new THREE.Scene(); this.s.background = new THREE.Color('#070b1e'); this.s.fog = new THREE.FogExp2('#0b1230', 0.034); this.c = new THREE.PerspectiveCamera(68, 1, 0.05, 95); this.c.rotation.order = 'YXZ'; this.s.add(this.c);
    this.s.add((this.hemi = new THREE.HemisphereLight('#7391f2', '#2c2550', 1.12)));
    const spot = (p, d, a) => { const l = new THREE.SpotLight('#ffeccb', p, d, a, 0.62, 1.45); this.s.add(l, l.target); return l; };
    this.lamp = spot(0, 26, 0.43); this.lamp.shadow.mapSize.set(1024, 1024); this.lamp.shadow.bias = -0.001; this.lamp.shadow.normalBias = 0.025; this.lamp.shadow.camera.near = 0.25; this.other = spot(0, 16, 0.4);
    this.warm = [0, 1].map(() => { const p = new THREE.PointLight('#ff9a3c', 0, 7.5, 1.7); this.s.add(p); return p; }); this.setLevel('high'); addEventListener('resize', () => this.size()); this.size();
    listen({ use: () => this.act('use'), torch: () => this.flip(), shout: () => this.shout(), hop: () => this.hop(), wave: () => this.act('wave'), line0: () => this.act('line', 0), line1: () => this.act('line', 1), line2: () => this.act('line', 2), line3: () => this.act('line', 3) });
  }
  async load(step) {
    step(0.05); await glb('people/moves'); step(0.2); const h = await build(this.s, { shadows: true }); this.h = h; step(0.75);
    [this.sheet, this.cup] = await Promise.all([thing('bhoot', { shadow: false }), thing('cup', { shadow: false })]); this.sheet.visible = false; this.s.add(this.sheet); this.sheet.traverse((m) => { if (m.isMesh && m.material === looks.body) m.material = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#8fb0ff', emissiveIntensity: 0.55 }); });
    this.parts = {}; for (const k of Object.keys(PARTS)) { const o = await thing(k); this.parts[k] = o; o.visible = false; this.s.add(o); } step(0.9); this.hands(); await this.show([{ id: 'me', ...get().me }]); await this.r.compileAsync(this.s, this.c); step(1);
    const loop = (t) => { requestAnimationFrame(loop); const dt = Math.min(0.1, (t - (this.last || t)) / 1000); this.last = t; this.frame(dt); this.govern(dt); }; requestAnimationFrame(loop);
  }

  /* ---------- picture quality ---------- */
  size() { const W = innerWidth, H = innerHeight, cap = { high: 2.2e6, medium: 1.15e6, low: 0.55e6 }[this.level] * (this.scale || 1); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, Math.sqrt(cap / (W * H)))); this.r.setSize(W, H, false); this.c.aspect = W / H; this.c.updateProjectionMatrix(); }
  setLevel(l) { this.level = l; this.scale = 1; this.lamp.castShadow = l === 'high'; this.other.visible = l !== 'low'; this.warm[0].visible = l !== 'low'; this.warm[1].visible = l === 'high'; this.s.fog.density = l === 'low' ? 0.045 : 0.034; this.hemi.intensity = l === 'low' ? 1.35 : 1.12; this.times = []; this.rest = 0.8; set({ level: l }); this.size(); }
  govern(dt) { // makes the picture simpler when the computer is slow
    if (get().look !== 'auto') { if (this.level !== get().look) this.setLevel(get().look); return; } if (document.hidden) { this.times = []; return; } if ((this.rest -= dt) > 0) return; this.times.push(dt); if (this.times.length < 45 && this.times.reduce((a, b) => a + b, 0) < 3) return;
    const m = [...this.times].sort((a, b) => a - b)[(this.times.length / 2) | 0]; this.times = []; if (m > 0.029) { if (this.level !== 'low' && m > 0.09) this.setLevel('low'); else if (this.level === 'high') this.setLevel('medium'); else if (this.level === 'medium' && m > 0.033) this.setLevel('low'); else if (this.level === 'low' && this.scale > 0.24) { this.scale *= m > 0.06 ? 0.45 : 0.72; this.rest = 1; this.size(); } }
  }

  /* ---------- menu and room: the friends stand in the hall ---------- */
  async show(people) {
    const key = people.map((p) => p.who + p.id).join(); if (key === this.showKey) return; this.showKey = key; const turn = (this.turnNo = (this.turnNo || 0) + 1), made = await Promise.all(people.map((p) => Actor.make(p.who))); if (turn !== this.turnNo) return;
    this.lineup.forEach((a) => this.s.remove(a)); this.lineup = made; const n = made.length, gap = n > 4 ? 0.95 : 1.15; made.forEach((a, i) => { a.position.set(n === 1 ? 0.95 : 0.75 + (i - (n - 1) / 2) * gap, 0, -4.9 - Math.abs(i - (n - 1) / 2) * 0.16); a.rotation.y = -0.12; a.torch = true; a.aim = -0.35; if (people[i].id === (get().room?.you || 'me')) a.wave = 2.3; this.s.add(a); }); this.lineup.forEach((a) => { a.visible = this.mode === 'menu'; });
  }

  /* ---------- a night begins ---------- */
  async begin(people, you, send) {
    this.send = send; this.you = you; this.people = people; this.clean(); this.mode = 'wait'; this.lineup.forEach((a) => { a.visible = false; });
    await Promise.all(people.map((p) => this.meet(p))); const p = people.find((q) => q.id === you); this.myWho = p.who; this.paintHands(p.who); this.torch = { on: true, left: 1 }; this.placed = false; this.h.auto.userData.wheel.visible = false; this.h.auto.position.set(AUTO.x, 0, AUTO.z); this.h.auto.rotation.set(0, 0, 0); this.h.auto.userData.body.rotation.z = -0.045; await this.r.compileAsync(this.s, this.c); this.mode = 'play'; input.on = true; letGo();
  }
  async meet(p) { if (this.actors.has(p.id)) return; const [a, f] = await Promise.all([Actor.make(p.who), Actor.make(p.who)]); f.backward = true; for (const o of [a, f]) { o.visible = false; o.person = p; this.s.add(o); } this.actors.set(p.id, a); this.fakes.set(p.id, f); a.tag = this.tag(p.name); f.tag = this.tag(p.name); }
  tag(name) { const e = document.createElement('div'); e.className = 'tag'; e.style.display = 'none'; const n = document.createElement('b'), t = document.createElement('i'); n.textContent = name; e.append(t, n); this.tags.append(e); return { e, n, t, until: 0 }; }
  clean() { for (const m of [this.actors, this.fakes]) { for (const a of m.values()) { this.s.remove(a); a.tag.e.remove(); } m.clear(); } this.buf = []; this.now = null; this.photo = null; this.markOff(); for (const o of Object.values(this.parts)) { o.visible = false; this.s.add(o); inHand(o, false); } this.sheet.visible = false; this.view.visible = false; this.c.fov = 68; this.c.updateProjectionMatrix(); set({ hud: null, feed: [], shout: null, end: null }); }
  home() { this.clean(); this.mode = 'menu'; input.on = false; this.lineup.forEach((a) => { a.visible = true; }); this.h.auto.position.set(AUTO.x, 0, AUTO.z); this.h.auto.rotation.set(0, 0, 0); }

  /* ---------- your own hands ---------- */
  hands() {
    const g = (this.view = new THREE.Group()), arm = (x) => { const a = new THREE.Group(), sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.34, 6, 18).rotateX(Math.PI / 2), clayBall()), fist = new THREE.Mesh(new THREE.SphereGeometry(0.056, 20, 14), clayBall()), thumb = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 8).scale(1, 1, 1.5), fist.material); fist.position.z = -0.22; thumb.position.set(x > 0 ? -0.045 : 0.045, 0.032, -0.235); sleeve.position.z = 0.05; a.add(sleeve, fist, thumb); a.position.set(x, -0.4, -0.42); a.userData = { sleeve, fist }; g.add(a); return a; };
    this.right = arm(0.34); this.left = arm(-0.34); this.right.rotation.set(0.26, 0.2, 0); this.left.rotation.set(0.26, -0.2, 0); const t = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.026, 0.2, 12).rotateX(Math.PI / 2), clayBall('#5b69ad')), head = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.032, 0.07, 14).rotateX(-Math.PI / 2), clayBall('#ffb52e')); head.position.z = -0.12; t.add(m, head); t.position.set(0, 0.06, -0.25); this.right.add(t); this.stick = t; g.visible = false; this.c.add(g);
  }
  paintHands(who) { for (const a of [this.left, this.right]) { a.userData.sleeve.material.color.set(TOP[who]); a.userData.fist.material.color.set(SKIN[who]); } }

  /* ---------- buttons ---------- */
  act(kind, arg) { if (this.mode !== 'play' || !this.now) return; const m = this.mine; if (kind === 'line' && this.time < (this.hush || 0)) return; if (kind === 'line') this.hush = this.time + 0.9; if (kind === 'use' && (!this.hint || this.hint.do === 'search' || this.hint.do === 'push')) return; if (m?.dance) return; this.send(kind, arg); }
  flip() { if (this.mode !== 'play' || this.me.chick || this.mine?.dark) return; if (!this.torch.on && this.torch.left < 0.06) { toast('The torch needs a moment.'); return; } this.torch.on = !this.torch.on; sound.click(); }
  hop() { if (this.mode === 'play' && this.me.y < 0.01 && !this.mine?.dance) { this.me.vy = 4.1; sound.hop(); } }
  shout() {
    if (this.mode !== 'play' || this.me.chick || this.mine?.dance || this.time < (this.mute || 0)) return; if (!this.lit()) { toast(this.mine?.dark ? 'Your torch is still off.' : 'Turn your torch on first.'); return; }
    this.mute = this.time + 1.7; if (!this.aimed) { toast('Point your torch at somebody.'); return; } this.send('shout', this.aimed);
  }
  lit() { return this.torch.on && this.torch.left > 0 && !this.mine?.dark && !this.me.chick; }

  /* ---------- news from the host ---------- */
  news(n) { n.at = performance.now(); this.buf.push(n); if (this.buf.length > 30) this.buf.shift(); this.now = n; const p = n.p.find((q) => q[0] === this.you); if (!p) return; if (!this.placed) { this.placed = true; Object.assign(this.me, { x: p[1], y: 0, z: p[3], ry: 0, rx: -0.03, vy: 0, chick: 0 }); this.view.visible = true; } this.mine = { dance: !!(p[7] & 4), carry: p[8] < 0 ? null : p[8] === 9 ? 'chai' : p[8], chick: p[9], dark: p[10], dig: p[11] }; this.me.chick = p[9]; }
  name(id) { return id === this.you ? 'You' : this.people.find((p) => p.id === id)?.name || 'Somebody'; }
  looksLike() { return this.now?.b ? this.now.b[7][this.you] : null; }
  event(e) {
    if (this.mode !== 'play') return; const [k, id, a, b] = e, me = id === this.you, who = id === 'b' ? this.looksLike() : id, actor = id === 'b' ? this.fakes.get(who) : this.actors.get(id), far = actor ? Math.hypot(actor.position.x - this.me.x, actor.position.z - this.me.z) : 0;
    if (k === 'line') { const text = a < 0 ? 'Kukdoo koo!' : this.people.find((p) => p.id === who)?.lines[a] || ''; if (!me && actor) { actor.tag.t.textContent = text; actor.tag.until = this.time + 3; } feed(me ? 'You' : this.name(who), text); a < 0 ? sound.cluck() : sound.say(me ? 1 : clamp(1 - far / 25, 0.25, 1)); }
    if (k === 'wave' && actor) actor.wave = 2.4;
    if (k === 'found') { sound.found(); toast(me ? `You found the ${PARTS[this.now.o[b]?.[0]] || 'part'}! Bring it to the auto.` : `${this.name(id)} found something.`, 'good'); } if (k === 'empty' && me) { sound.empty(); toast(EMPTY[b % EMPTY.length]); }
    if (k === 'take' && me) sound.pick(); if (k === 'drop' && me) sound.drop(); if (k === 'brew' && me) { sound.pick(); toast('Hot chai! Bring it to the chicken.', 'good'); }
    if (k === 'fit') { sound.fit(); toast(b ? 'Everything is in! Everybody push the auto!' : `${PARTS[a][0].toUpperCase()}${PARTS[a].slice(1)}: done!`, 'good'); this.poof(AUTO.x, 1, AUTO.z - 1.6, '#ffd24a', 12); if (a === 'wheel') { this.h.auto.userData.wheel.visible = true; this.h.auto.userData.body.rotation.z = 0; } }
    if (k === 'shout') this.cry(id, a, b, e[4], e[5]);
    if (k === 'caught') { const c = this.actors.get(id); this.poof(me ? this.me.x : c.position.x, 0.9, me ? this.me.z : c.position.z, '#ffffff', 26); sound.caught(); setTimeout(() => sound.cluck(), 700); if (me) { set({ shout: { kind: 'caught', id: this.time, title: 'GOT YOU!', text: 'You are a chicken now. A friend can bring you chai.' } }); setTimeout(() => get().shout?.kind === 'caught' && set({ shout: null }), 2300); letGo(); } else toast(`${this.name(id)} is a chicken! Bring chai from the kitchen.`, 'bad'); }
    if (k === 'back') { sound.back(); const c = this.actors.get(id); this.poof(me ? this.me.x : c.position.x, 0.9, me ? this.me.z : c.position.z, '#ffe9b8', 16); toast(me ? 'You are yourself again!' : `${this.name(id)} is back!`, 'good'); }
    if (k === 'bell') { sound.bell(id); toast(HOURS[id] || '', 'bad'); }
    if (k === 'gone') { feed('', `${id} left the room.`); }
    if (k === 'end') this.finish(id);
  }
  cry(id, to, right, spot, as) { // somebody shouted Pair dikha!
    if (!to) { if (id === this.you) toast('Nobody is there.'); return; } sound.shout(); const n = this.name(id), like = to === 'b' ? this.name(as[this.you]) : this.name(to);
    set({ shout: { kind: right ? 'right' : 'wrong', id: this.time, title: 'PAIR DIKHA!', by: id === this.you ? '' : `${n} shouts`, text: right ? 'Backward feet! It was the bhoot!' : to === this.you ? 'But you are real! Dance!' : id === this.you ? `Oh no, that was the real ${like}. Your torch is off.` : `That was the real ${like}.` } }); clearTimeout(this.cryT); this.cryT = setTimeout(() => set({ shout: null }), right ? 2100 : 2600);
    if (right) { setTimeout(() => sound.scream(), 220); const s = this.sheet; s.visible = true; s.position.set(spot[0], 0.05, spot[1]); s.rotation.y = Math.atan2(this.me.x - spot[0], this.me.z - spot[1]); s.scale.setScalar(1); this.flee = 0.001; this.poof(spot[0], 1.1, spot[1], '#a9c4ff', 26); } else setTimeout(() => sound.wrong(), 250);
  }
  poof(x, y, z, color, n) { if (!this.puff) { this.puff = new THREE.IcosahedronGeometry(0.07, 0); } for (let i = 0; i < n; i++) { const m = this.bits.find((b) => !b.visible) || (() => { const q = new THREE.Mesh(this.puff, new THREE.MeshBasicMaterial({ transparent: true })); this.bits.push(q); this.s.add(q); return q; })(); m.visible = true; m.material.color.set(color); m.position.set(x, y, z); const a = Math.random() * 6.28; m.userData = { vx: Math.cos(a) * (0.8 + Math.random() * 2), vy: 1 + Math.random() * 3, vz: Math.sin(a) * (0.8 + Math.random() * 2), t: 0, k: 0.7 + Math.random() * 1.3 }; } }

  /* ---------- every picture ---------- */
  frame(dt) {
    this.time += dt; const T = this.time; for (const m of this.bits) if (m.visible) { const d = m.userData; d.t += dt; d.vy -= dt * 4; m.position.x += d.vx * dt; m.position.y = Math.max(0.05, m.position.y + d.vy * dt); m.position.z += d.vz * dt; m.scale.setScalar(d.k * (1 - d.t / 1.1)); m.rotation.x += dt * 5; if (d.t > 1.1) m.visible = false; }
    this.h.halos.forEach((s, i) => s.scale.setScalar(s.userData.k * (1.45 + 0.14 * Math.sin(T * 9 + i * 2) + 0.08 * Math.sin(T * 23 + i))));
    if (this.flee) { this.flee += dt; const s = this.sheet, k = this.flee; s.position.y = 0.05 + Math.max(0, k - 0.45) ** 2 * 5.5; s.rotation.y += dt * (k > 0.45 ? 14 : 0); s.position.x += Math.sin(k * 40) * 0.012; if (k > 1.5) { this.flee = 0; s.visible = this.mode === 'photo'; } }
    if (this.mode === 'menu') this.menuView(dt); else if (this.mode === 'play' && this.now) this.play(dt); else if (this.mode === 'photo') this.photoView(dt);
    this.r.render(this.s, this.c);
  }
  menuView(dt) {
    const T = this.time, wide = innerWidth / innerHeight; this.c.position.set(Math.sin(T * 0.13) * 0.22, 1.42 + Math.sin(T * 0.21) * 0.04, -0.75 + (wide < 1.5 ? 0.6 : 0)); this.c.lookAt(0.1, 1.12, -6); this.lamp.intensity = 46; this.lamp.position.set(-0.5, 2.0, 0.2); this.lamp.target.position.set(0.9, 0.9, -5.2); this.lamp.angle = 0.5; this.other.intensity = 0; this.lights(0.9, -5); this.view.visible = false;
    for (const a of this.lineup) { if (a.wave <= 0 && Math.random() < dt * 0.07) a.wave = 2.2; a.update(dt, 0); }
  }
  lights(x, z) { const n = this.h.flames.map((f) => [Math.hypot(f[0] - x, f[2] - z), f]).sort((a, b) => a[0] - b[0]); this.warm.forEach((p, i) => { const [d, f] = n[i]; p.position.set(f[0], f[1] + 0.2, f[2]); p.intensity = 9 * f[3] * clamp((9 - d) / 3, 0, 1) * (0.93 + 0.07 * Math.sin(this.time * 11 + i * 3)); }); }
  live(id) { // where somebody is, a tiny moment ago, so it moves smoothly
    const t = performance.now() - LAG, B = this.buf; let i = B.length - 1; while (i > 0 && B[i].at > t) i--; const a = B[i], b = B[i + 1] || a, k = a === b ? 0 : clamp((t - a.at) / (b.at - a.at), 0, 1); const f = (n) => (id === 'b' ? n.b || null : n.p.find((p) => p[0] === id)), p = f(a) || f(b), q = f(b) || p; if (!p) return null; const o = id === 'b' ? 0 : 1, m = (j) => p[o + j] + (q[o + j] - p[o + j]) * k; if (id === 'b' && !b.b) return null;
    return { x: m(0), y: m(1), z: m(2), ry: spin(p[o + 3], q[o + 3], k), rx: id === 'b' ? -0.2 : m(4), v: id === 'b' ? m(4) : m(5), raw: q };
  }
  play(dt) {
    const m = this.me, n = this.now, T = this.time, mine = this.mine; if (!mine) return; const hen = !!m.chick, danced = mine.dance;
    /* look */ const s = (hen ? 0.0024 : 0.0022) * (get().touch ? 1.25 : 1); m.ry -= input.dx * s; m.rx = clamp(m.rx - input.dy * s, -1.25, 1.2); input.dx = input.dy = 0;
    /* what the hand can do */
    const g = { over: null, opened: [...n.s].map(Number), parts: n.o.map((o) => ({ k: o[0], x: o[1], y: o[2], z: o[3], by: o[4] || null, in: !!o[5], spot: o[6] })), players: n.p.map((p) => ({ id: p[0], name: this.name(p[0]), x: p[1], z: p[3], chick: p[9], carry: p[8] })) }, I = { id: this.you, x: m.x, z: m.z, chick: m.chick, carry: mine.carry }; this.hint = danced ? null : hand(g, I); const busy = input.hold && this.hint && (this.hint.do === 'search' || this.hint.do === 'push');
    /* walk */
    const K = input.keys; let ix = (K.r ? 1 : 0) - (K.l ? 1 : 0) + input.x, iy = (K.d ? 1 : 0) - (K.u ? 1 : 0) + input.y; const L = Math.hypot(ix, iy); if (L > 1) { ix /= L; iy /= L; }
    const part = typeof mine.carry === 'number' ? n.o[mine.carry]?.[0] : null, helped = part === 'battery' && n.p.some((p) => p[0] !== this.you && !p[9] && Math.hypot(p[1] - m.x, p[3] - m.z) < 2.1); let top = hen ? 4.1 : part === 'battery' ? (helped ? 2.9 : 1.75) : mine.carry !== null ? 2.8 : 3.2; if (busy || danced) top = 0; if (get().paused) top = 0;
    const sn = Math.sin(m.ry), cs = Math.cos(m.ry), tx = (ix * cs + iy * sn) * top, tz = (-ix * sn + iy * cs) * top; m.vx = (m.vx || 0) + (tx - (m.vx || 0)) * Math.min(1, dt * 11); m.vz = (m.vz || 0) + (tz - (m.vz || 0)) * Math.min(1, dt * 11); const ox = m.x, oz = m.z; const steps = Math.ceil(Math.hypot(m.vx, m.vz) * dt / 0.15) || 1; for (let i = 0; i < steps; i++) { m.x += (m.vx * dt) / steps; m.z += (m.vz * dt) / steps; bump(m, hen ? 0.24 : 0.33); } m.v = Math.hypot(m.x - ox, m.z - oz) / Math.max(dt, 1e-3);
    if (m.vy || m.y > 0) { m.vy -= dt * 13; m.y += m.vy * dt; if (m.y <= 0) { m.y = 0; m.vy = 0; } }
    m.bob += m.v * dt * (hen ? 4.6 : 2.55); if (Math.floor(m.bob / Math.PI) !== this.foot) { this.foot = Math.floor(m.bob / Math.PI); if (m.v > 0.6 && m.y < 0.02) sound.step(0, hen); }
    /* torch */ const lit = this.lit(), t = this.torch; if (lit) { t.left = Math.max(0, t.left - dt / 85); if (!t.left) { t.on = false; toast('Your torch is empty. Wait a little.'); } } else t.left = Math.min(1, t.left + dt / 16);
    this.view.visible = !hen && !danced; this.stick.visible = !(mine.carry !== null); this.glow = (this.glow || 0) + ((lit ? 1 : 0) - (this.glow || 0)) * Math.min(1, dt * 16);
    /* eyes */
    this.eye = (this.eye ?? EYE) + ((hen ? 0.52 : EYE) - (this.eye ?? EYE)) * Math.min(1, dt * 7); const step = Math.min(1, m.v / 3); this.c.position.set(m.x, m.y + this.eye + Math.abs(Math.sin(m.bob)) * 0.05 * step, m.z); this.c.rotation.set(m.rx, m.ry, Math.sin(m.bob) * 0.006 * step);
    const own = this.actors.get(this.you); own.visible = danced; if (danced) { own.position.set(m.x, 0, m.z); own.rotation.y = m.ry; if (own.dance <= 0) own.dance = 0.4; own.update(dt, 0); const a = T * 0.9; this.c.position.set(m.x + Math.sin(a) * 2.7, 1.7, m.z + Math.cos(a) * 2.7); const q = { x: this.c.position.x, z: this.c.position.z }; bump(q, 0.2); this.c.position.x = q.x; this.c.position.z = q.z; this.c.lookAt(m.x, 1.0, m.z); }
    const shaky = this.cold ? Math.sin(T * 50) * 0.004 : 0; this.c.rotation.z += shaky; this.c.updateMatrixWorld(); const wag = Math.sin(m.bob) * 0.012 * step; this.view.position.set(wag, -Math.abs(Math.cos(m.bob)) * 0.014 * step, 0);
    if (busy && this.hint.do === 'search') { this.left.position.z = -0.52 + Math.sin(T * 17) * 0.05; this.right.position.z = -0.52 - Math.sin(T * 17) * 0.05; if (T > (this.digT || 0)) { this.digT = T + 0.22; sound.dig(); } } else if (busy) { this.left.position.z = this.right.position.z = -0.6; if (T > (this.digT || 0)) { this.digT = T + 0.6; sound.push(); } } else { this.left.position.z = this.right.position.z = -0.42; }
    this.sway ||= new THREE.Quaternion(); this.sway.slerp(this.c.quaternion, Math.min(1, dt * 16)); v.set(0.26, -0.24, 0.05).applyQuaternion(this.c.quaternion).add(this.c.position); this.lamp.position.copy(v); w.set(0, -0.05, -1).applyQuaternion(this.sway).multiplyScalar(6).add(this.c.position); this.lamp.target.position.copy(w); let far = 0.6; const fx = -Math.sin(m.ry), fz = -Math.cos(m.ry); while (far < 6 && clear(m.x, m.z, m.x + fx * far, m.z + fz * far)) far += 0.3; this.far = (this.far ?? far) + (far - (this.far ?? far)) * Math.min(1, dt * 7); this.lamp.angle = 0.43; this.lamp.intensity = 78 * Math.min(1, 0.2 + this.far / 6) * this.glow * (danced ? 0 : 1) * (t.left < 0.12 ? 0.6 + 0.4 * Math.sin(T * 31) * Math.sin(T * 17) : 1); this.lights(m.x, m.z);
    /* everybody else */
    this.aimed = null; let bestA = 0.23, spotA = null, spotD = 12; w.set(0, 0, -1).applyQuaternion(this.c.quaternion);
    const like = this.looksLike(), seen = [];
    for (const p of n.p) { if (p[0] === this.you) continue; const a = this.actors.get(p[0]), l = a && this.live(p[0]); if (l) seen.push([p[0], a, l]); }
    for (const [id, f] of this.fakes) if (id !== like || !n.b) { f.visible = false; f.tag.e.style.display = 'none'; } if (n.b && like) { const l = this.live('b'), f = this.fakes.get(like); if (l) seen.push(['b', f, l]); else if (f) { f.visible = false; f.tag.e.style.display = 'none'; } }
    this.cold = false;
    for (const [id, a, l] of seen) {
      const r = l.raw, ghost = id === 'b', dx = l.x - m.x, dz = l.z - m.z, d = Math.hypot(dx, dz); a.visible = d < 26; a.position.set(l.x, l.y, l.z); a.rotation.y = l.ry; a.aim = l.rx; a.chick = ghost ? false : r[9] > 0; const fl = ghost ? r[5] : r[7]; a.torch = !!(fl & 1); a.push = ghost ? fl & 2 : (fl & 2) && this.now.o.every((o) => o[5]) && l.z < AUTO.z; a.grab = ghost && r[6] ? 1 : 0; if (!ghost && fl & 4) a.dance = Math.max(a.dance, 0.3); const c = ghost ? -1 : r[8]; a.hold = c >= 0; a.dig = !ghost && r[11] > 0;
      a.update(dt, l.v); if (a.grab && d < 2.6) this.cold = true;
      a.walked = (a.walked || 0) + l.v * dt; if (a.walked > 1.25) { a.walked = 0; sound.step(d + 1, a.chick); }
      const open = d < 14 && clear(m.x, m.z, l.x, l.z); if (d < 7.6 && !a.chick && open && !danced) { for (const y of [0.15, 0.7, 1.4]) { v.set(l.x, l.y + y, l.z).sub(this.c.position).normalize(); const an = Math.acos(clamp(v.dot(w), -1, 1)); if (an < bestA) { bestA = an; this.aimed = id; } } }
      this.pin(a, l, d, open); if (a.torch && !a.chick && d < spotD) { spotD = d; spotA = a; }
    }
    if (this.cold && T > (this.beatT || 0)) { this.beatT = T + 0.42; sound.near(); }
    if (spotA) { spotA.lamp.getWorldPosition(v); this.other.position.copy(v); w.set(0, 0, 1).applyQuaternion(spotA.lamp.getWorldQuaternion(new THREE.Quaternion())); this.other.target.position.copy(v).addScaledVector(w, 5); this.other.intensity += (24 - this.other.intensity) * Math.min(1, dt * 8); } else this.other.intensity *= 1 - Math.min(1, dt * 8);
    /* parts */
    for (const o of n.o) { const q = this.parts[o[0]]; if (o[5] || o[6] >= 0) { q.visible = false; continue; } q.visible = true; if (o[4] === this.you) { if (q.parent !== this.view) { this.view.add(q); inHand(q, true); q.rotation.set(0.12, o[0] === 'wheel' ? Math.PI / 2 : Math.PI, 0); } const k = o[0] === 'wheel' ? 0.62 : 0.8; q.scale.setScalar(k); q.position.set(0, o[0] === 'wheel' ? -0.62 : -0.5, -0.72); } else { if (q.parent !== this.s) { this.s.add(q); inHand(q, false); } q.scale.setScalar(1); const h = o[4] && this.actors.get(o[4]); if (h) { h.handSpot(v); v.y -= o[0] === 'wheel' ? 0.25 : 0.1; h.localToWorld(v); q.position.copy(v); q.rotation.set(0, h.rotation.y, 0); } else { q.position.set(o[1], 0, o[3]); q.rotation.set(0, 0.5, 0); } } }
    const tea = n.p.find((p) => p[8] === 9); this.cup.visible = !!tea; if (tea) { if (tea[0] === this.you) { if (this.cup.parent !== this.view) { this.view.add(this.cup); inHand(this.cup, true); } this.cup.position.set(0.1, -0.34, -0.62); this.cup.scale.setScalar(1.2); } else { if (this.cup.parent !== this.s) { this.s.add(this.cup); inHand(this.cup, false); } const h = this.actors.get(tea[0]); if (h) { h.handSpot(v); h.localToWorld(v); this.cup.position.copy(v); this.cup.scale.setScalar(1.5); } } }
    if (n.u > 0) { this.h.auto.position.z = AUTO.z + n.u * 0.9 + Math.sin(T * 30) * 0.006; } this.hudTick(n, g, mine, part, helped);
  }
  /* names and words above the heads */
  pin(a, l, d, open) { const e = a.tag.e, talk = a.tag.until > this.time; v.set(l.x, l.y + (a.chick ? 1.35 : 2.42), l.z).project(this.c); if (!open || v.z > 1 || Math.abs(v.x) > 1.15 || Math.abs(v.y) > 1.3 || (d > 11 && !talk)) { e.style.display = 'none'; return; } e.style.display = ''; e.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px,${clamp(((1 - v.y) / 2) * innerHeight, 70, innerHeight)}px) translate(-50%,-100%) scale(${clamp(1.25 - d * 0.045, 0.7, 1.1)})`; a.tag.t.style.display = talk ? '' : 'none'; }
  mark(k, x, y, z, text) { this.marks ||= {}; const e = (this.marks[k] ||= (() => { const q = document.createElement('div'); q.className = 'mark'; q.innerHTML = '<u></u><span></span>'; this.tags.append(q); return q; })()); v.set(x, y, z).project(this.c); let X = v.x, Y = v.y; if (v.z > 1) { X = -X; Y = -1; X = X < 0 ? -1 : 1; } X = clamp(X, -0.86, 0.86); Y = clamp(Y, -0.45, 0.62); e.style.display = ''; e.style.transform = `translate(${((X + 1) / 2) * innerWidth}px,${((1 - Y) / 2) * innerHeight}px) translate(-50%,-50%)`; e.lastChild.textContent = text; }
  markOff(k) { for (const [n, e] of Object.entries(this.marks || {})) if (!k || !k.includes(n)) e.style.display = 'none'; }
  hudTick(n, g, mine, part, helped) {
    const m = this.me, keep = [], all = n.o.every((o) => o[5]), meters = (x, z) => `${Math.max(1, Math.round(Math.hypot(x - m.x, z - m.z)))} m`; if ((part || all) && Math.hypot(AUTO.x - m.x, AUTO.z - m.z) > 4.5) { keep.push('auto'); this.mark('auto', AUTO.x, 2.3, AUTO.z, `Auto ${meters(AUTO.x, AUTO.z)}`); }
    const sick = n.p.find((p) => p[0] !== this.you && p[9]); if (sick && !m.chick) { if (mine.carry === 'chai') { keep.push('sick'); this.mark('sick', sick[1], 1.2, sick[3], `${this.name(sick[0])} ${meters(sick[1], sick[3])}`); } else { keep.push('chai'); this.mark('chai', STOVE.x, 1.6, STOVE.z, `Chai ${meters(STOVE.x, STOVE.z)}`); } } this.markOff(keep);
    if (this.time < (this.hudT || 0)) return; this.hudT = this.time + 0.1; const t = n.t, left = Math.max(0, NIGHT - t), room = roomAt(m.x, m.z)?.name.replace('the ', '') || '';
    const hud = { hour: n.h, clock: (t / NIGHT) * 4, left: Math.ceil(left), parts: n.o.map((o) => ({ k: o[0], in: !!o[5], by: o[4] ? this.name(o[4]) : null, seen: o[6] < 0 })), torch: Math.round(this.torch.left * 50) * 2, lit: this.lit(), dark: mine.dark, chick: m.chick, hint: m.chick ? null : this.hint && { do: this.hint.do, text: this.hint.text }, dig: input.hold ? mine.dig : 0, push: all ? n.u : null, aimed: !!this.aimed && this.lit(), cold: this.cold, heavy: part === 'battery' && !helped, room, friends: n.p.map((p) => ({ id: p[0], name: this.name(p[0]), chick: p[9] })) }, key = JSON.stringify(hud); if (key !== this.hudKey) { this.hudKey = key; set({ hud }); }
  }

  /* ---------- the last photo ---------- */
  async finish(e) {
    this.mode = 'photo'; input.on = false; document.exitPointerLock?.(); this.markOff(); this.view.visible = false; set({ hud: null, shout: null, toast: null, feed: [] }); for (const a of [...this.actors.values(), ...this.fakes.values()]) { a.visible = false; a.tag.e.style.display = 'none'; } for (const o of Object.values(this.parts)) o.visible = false; this.cup.visible = false; this.flee = 0; this.sheet.visible = false;
    const drove = ['win', 'photo', 'left'].includes(e.how), put = [], auto = this.h.auto; auto.position.set(drove ? 2.5 : 0, 0, drove ? 16.2 : AUTO.z); auto.rotation.y = drove ? -0.75 : 0; auto.userData.wheel.visible = drove || auto.userData.wheel.visible; auto.userData.body.rotation.z = auto.userData.wheel.visible ? 0 : -0.045;
    if (drove) { for (const id of e.near) put.push(this.actors.get(id)); if (e.ghost) { const id = e.as[this.you] || Object.values(e.as)[0]; const f = this.fakes.get(id); put.splice((Math.random() * (put.length + 1)) | 0, 0, f); this.fake = f; } } else { put.push(...this.actors.values()); this.sheet.visible = true; this.sheet.position.set(0, 0.35, 17.3); this.sheet.rotation.y = 0; this.sheet.scale.setScalar(1.25); }
    const n = put.length, gap = 1.18; put.forEach((a, i) => { a.visible = true; a.position.set((drove ? -1.15 : 0) + (i - (n - 1) / 2) * gap, 0, 18.4 + Math.abs(i - (n - 1) / 2) * 0.15); a.rotation.y = 0.05; a.chick = !drove; a.torch = false; a.push = 0; a.grab = 0; a.hold = null; a.dance = 0; a.wave = i % 2 ? 0 : 99; a.pose.walk = 0; }); this.group = put; this.photo = { t: 0, e, drove };
    this.lamp.angle = 0.62; this.c.fov = 46; this.c.updateProjectionMatrix(); set({ end: { stage: 'flash', how: e.how } }); sound.photo(); if (drove) setTimeout(() => sound.engine(), 250); const wait = (s) => new Promise((ok) => setTimeout(ok, s * 1000)), still = () => this.mode === 'photo' && this.photo?.e === e;
    await wait(0.35); if (!still()) return; set({ end: { stage: 'photo', how: e.how } }); await wait(e.ghost ? 2.6 : 2.0); if (!still()) return; if (e.ghost) { this.photo.zoom = 1; sound.near(); set({ end: { stage: 'feet', how: e.how } }); await wait(2.6); if (!still()) return; sound.scream(); }
    const name = (id) => this.name(id); e.how === 'win' ? sound.win() : sound.lose();
    const good = e.good.map(([id, a, b]) => ({ name: name(id), right: a, wrong: b })), like = e.ghost ? name(e.as[this.you]) : '', left = e.left.map((id) => (id === this.you ? 'you' : name(id))).join(' and ');
    const text = { win: 'Everybody is home, and all feet point forward.', photo: e.left.length ? `You left ${left} behind and took the bhoot home.` : `That is not ${like}. The bhoot came home with you!`, left: `You left ${left} at the haveli!`, late: 'It is 4 AM. The haveli keeps you until tomorrow night.', chickens: 'Everybody is a chicken now. The bhoot is very happy.' }[e.how];
    set({ end: { stage: 'card', how: e.how, title: { win: 'YOU GOT AWAY!', photo: 'LOOK AT THE FEET!', left: 'WAIT, WHO IS MISSING?', late: 'TOO LATE!', chickens: 'KUKDOO KOO!' }[e.how], text, good, time: e.t, won: e.how === 'win' } });
  }
  photoView(dt) {
    const p = this.photo; if (!p) return; p.t += dt; const z = (p.k = (p.k || 0) + ((p.zoom ? 1 : 0) - (p.k || 0)) * Math.min(1, dt * 2.6)), n = this.group.length, back = 5.0 + Math.max(0, n - 2) * 0.7 + (innerWidth / innerHeight < 1.6 ? 0.8 : 0); u.set(0.2, 1.75, 18.4 + back); v.set(0.25, 1.35, 17.6); if (this.fake && p.zoom) { const f = this.fake.position; u.lerp(w.set(f.x + 0.85, 0.95, f.z + 2.5), z); v.lerp(w.set(f.x + 0.8, 0.5, f.z), z); }
    u.x += Math.sin(p.t * 0.4) * 0.05; this.c.position.copy(u); this.c.lookAt(v); this.lamp.position.set(u.x - 0.8, u.y + 1.1, u.z + 0.3); this.lamp.target.position.copy(v); this.lamp.intensity = 95 - 45 * z; this.other.intensity = 0; this.lights(0, 14); for (const a of this.group) { if (a.wave > 90) a.wave = 50; a.update(dt, 0); } if (this.sheet.visible) { this.sheet.position.y = 0.45 + Math.sin(p.t * 3) * 0.1; this.sheet.rotation.z = Math.sin(p.t * 2.2) * 0.08; }
  }
}
// A clay look without light, for the things in your own hands. They are too close to the torch.
let cap; function clayBall(color = '#ffffff', extra = {}) { if (!cap) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), a = g.createRadialGradient(46, 34, 4, 64, 64, 74); a.addColorStop(0, '#d9d2c8'); a.addColorStop(0.4, '#9a92a0'); a.addColorStop(0.8, '#4b4a78'); a.addColorStop(1, '#2a2c5c'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); cap = new THREE.CanvasTexture(c); cap.colorSpace = THREE.SRGBColorSpace; } return new THREE.MeshMatcapMaterial({ matcap: cap, color, ...extra }); }
let held; const inHand = (o, mine) => { held ||= clayBall('#ffffff', { vertexColors: true }); o.traverse((m) => { if (!m.isMesh) return; m.userData.own ||= m.material; m.material = mine && !m.userData.own.transparent ? held : m.userData.own; }); };
export { press };
