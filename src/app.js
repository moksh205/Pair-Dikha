// Brings the game, the rules and the room together.
import { Game } from './game/game.js';
import { Rules } from './game/rules.js';
import { input, listen, start as startInput, unlock } from './game/input.js';
import { sound, wake } from './game/sound.js';
import { MAX, Room } from './net/room.js';
import { LINES, get, set, setBig, toast } from './store.js';

let game, room, rules, timer, people = [], you = 'h', beat = 0;
const FREE = ['priya', 'arjun', 'raju', 'simran', 'uncle', 'daadi'];
const tidy = (p) => ({ id: p.id, name: String(p.name || 'Friend').slice(0, 12), who: FREE.includes(p.who) ? p.who : 'arjun', lines: LINES.map((l, i) => String(p.lines?.[i] || l).slice(0, 26)), bot: !!p.bot });
const free = (who, id) => { const taken = people.filter((p) => p.id !== id).map((p) => p.who); return taken.includes(who) ? FREE.find((w) => !taken.includes(w)) || who : who; };

export async function boot(canvas, tags) {
  game = new Game(canvas, tags); window.pairDikha = { game, get rules() { return rules; }, get: () => get(), turn: (x) => { input.dx += x; } }; startInput(canvas); listen({ menu: () => pause(true), unlock: () => pause(true) });
  addEventListener('pointerdown', wake); addEventListener('pagehide', () => room?.bye()); await game.load((n) => set({ loaded: n })); set({ screen: 'menu' });
  const code = new URLSearchParams(location.search).get('room'); if (code) set({ invite: code.toUpperCase().slice(0, 4) });
}
const roster = () => { set({ room: { ...get().room, people } }); game.show(people); if (room?.isHost) for (const p of people) if (p.id !== 'h') room.send({ k: 'people', people, you: p.id, playing: !!rules && !rules.over }, p.id); };
export function preview() { if (!get().room) game?.show([{ id: 'me', ...get().me }]); }

/* ---------- rooms ---------- */
const WHY = { server: 'The room server did not answer. Check the internet and try again.', code: 'There is no room with this code. Check the four letters.', full: 'This room is full.', blocked: 'Your internet does not let the two of you connect. Try mobile data, or add a relay (see README).' };
const ears = { join: (id, me) => { const p = tidy({ ...me, id }); p.who = free(p.who, id); people = [...people, p]; roster(); sound.back(); toast(`${p.name} is here!`, 'good'); if (rules && !rules.over) { rules.add(p); game.people = people; game.meet(p); room.send({ k: 'meet', p }); room.send({ k: 'start', people }, id); } },
  leave: (id) => { const p = people.find((q) => q.id === id); people = people.filter((q) => q.id !== id); if (rules) { rules.leave(id); tell(['gone', p?.name || 'A friend']); } if (p) toast(`${p.name} left.`, 'bad'); roster(); },
  message: hear, closed: () => { const lost = get().screen; out(); set({ note: lost === 'play' ? 'The connection to the host is gone, so the night is over.' : 'The host closed the room.' }); } };
export async function makeRoom() { wake(); full(); set({ busy: 'Making a room...', note: null }); room = new Room(ears); try { const code = await room.host(); you = 'h'; people = [tidy({ ...get().me, id: 'h', name: get().me.name || 'Host' })]; set({ busy: null, screen: 'room', room: { code, host: true, people, you } }); game.show(people); } catch (e) { room.close(); room = null; set({ busy: null, note: WHY[e] || WHY.server }); } }
export async function joinRoom(code) { wake(); if (code.length === 4) full(); if (!/^[A-Za-z]{4}$/.test(code)) { set({ note: 'A room code has four letters.' }); return; } set({ busy: 'Looking for your friend...', note: null }); room = new Room(ears); try { await room.join(code, tidy({ ...get().me, id: 'x', name: get().me.name || 'Friend' })); set({ busy: null, invite: null }); } catch (e) { room?.close(); room = null; set({ busy: null, note: WHY[e] || WHY.server }); } }
export const link = () => { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('room', get().room?.code || ''); return u.href; };
function hear(from, m) {
  if (room?.isHost) { if (m.k === 'move') rules?.move(from, m); else if (m.k === 'act') act(from, m.a, m.b); else if (m.k === 'me') change(from, m.me); return; }
  if (m.k === 'people') { people = m.people; you = m.you; const first = !get().room; set({ room: { code: room.code, host: false, people, you }, ...(first ? { screen: 'room' } : {}) }); game.show(people); }
  if (m.k === 'start') night(m.people); if (m.k === 'meet') { game.people = [...(game.people || []).filter((p) => p.id !== m.p.id), m.p]; game.meet(m.p); } if (m.k === 'news') { if (game.mode === 'play') game.news(m.n); } if (m.k === 'event') game.event(m.e); if (m.k === 'lobby') lobby();
}
function change(id, me) { const p = people.find((q) => q.id === id); if (!p) return; Object.assign(p, tidy({ ...p, ...me, id })); p.who = free(p.who, id); people = [...people]; roster(); }
export function changeMe() { if (!get().room) { preview(); return; } const m = get().me; if (room?.isHost) change('h', m); else room?.send({ k: 'me', me: m }); }

/* ---------- playing ---------- */
const act = (id, a, b) => { if (!rules || rules.over) return; if (a === 'use') rules.use(id); if (a === 'shout') rules.shout(id, b); if (a === 'line') rules.line(id, b); if (a === 'wave') rules.greet(id); };
const tell = (e) => { room?.send({ k: 'event', e }); game.event(e); };
async function night(list) { people = list; set({ screen: 'play', paused: false, end: null }); const solo = !room; await game.begin(list, you, (a, b) => { if (solo || room?.isHost) act(you, a, b); else room?.send({ k: 'act', a, b }); }); if (room && !room.isHost) tick(true); set({ help: true }); setTimeout(() => set({ help: false }), 9000); }
const clock = (() => { try { return new Worker(URL.createObjectURL(new Blob(['let t;onmessage=e=>{clearInterval(t);if(e.data)t=setInterval(()=>postMessage(1),50)}']))); } catch { let t; const o = { postMessage: (on) => { clearInterval(t); if (on) t = setInterval(() => o.onmessage(), 50); } }; return o; } })(); // keeps time also when the host looks at another window
let seen = 0; clock.onmessage = () => {
  const now = performance.now(), dt = Math.min(0.5, (now - seen) / 1000); seen = now; const m = game.me, b = { x: m.x, y: m.y, z: m.z, ry: m.ry + Math.PI, rx: m.rx, v: m.v > 0.25 ? m.v : 0, torch: game.torch.on && game.torch.left > 0, hold: input.hold };
  if (rules && !rules.over) { if (game.mode === 'play' && game.placed) rules.move('h', b); if (get().paused && !room) return; for (let t = dt; t > 0; t -= 0.05) rules.tick(Math.min(0.05, t)); if (rules.over) return; const n = rules.news(); game.news({ ...n }); if ((beat ^= 1) || people.length < 4) room?.send({ k: 'news', n }); } else if (room && !room.isHost && game.mode === 'play' && game.placed) room.send({ k: 'move', ...round(b) });
};
const round = (b) => { for (const k of ['x', 'y', 'z', 'ry', 'rx', 'v']) b[k] = Math.round(b[k] * 1000) / 1000; return b; };
const tick = (on) => { seen = performance.now(); clock.postMessage(on ? 1 : 0); };

async function host(list) { rules = null; await night(list); rules = new Rules(list, tell); seen = performance.now(); tick(true); }
export function practice() { wake(); full(); room = null; you = 'h'; const m = tidy({ ...get().me, id: 'h', name: get().me.name || 'You' }), w = m.who === 'priya' ? 'arjun' : 'priya'; people = [m, tidy({ id: 'c', name: w === 'priya' ? 'Priya' : 'Arjun', who: w, lines: ['Main yahan hoon!', 'Arre, idhar aao!', 'Darr lag raha hai!', 'Hehehe!'], bot: true })]; host(people); }
export function startRoom() { wake(); full(); if (!room?.isHost) return; if (people.length < 2) { toast('Wait for a friend, or play the practice night.'); return; } room.send({ k: 'start', people }); host(people); }
export function again() { if (!room) practice(); else if (room.isHost) { room.send({ k: 'lobby' }); lobby(); } }
function lobby() { rules = null; tick(false); game.home(); set({ screen: 'room', end: null, paused: false }); if (room?.isHost) roster(); else game.show(people); }
export function out() { rules = null; tick(false); room?.close(); room = null; people = []; unlock(); game.home(); set({ screen: 'menu', room: null, end: null, paused: false, hud: null }); preview(); }
export function pause(on) { if (get().screen !== 'play' || get().end) return; set({ paused: on }); if (on) { unlock(); input.on = false; input.hold = false; input.keys = {}; } else input.on = true; }
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
export const canFull = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
// Hides the browser bar. Browsers allow this only right after a click or a tap.
export function full(force) {
  if (!canFull || isFull() || !(force || get().big)) return; const d = document.documentElement;
  Promise.resolve(d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : d.webkitRequestFullscreen()).then(() => { if (get().touch) screen.orientation?.lock?.('landscape')?.catch?.(() => {}); navigator.keyboard?.lock?.(['Escape'])?.catch?.(() => {}); }).catch(() => {});
}
export function switchFull() { if (isFull()) { setBig(false); (document.exitFullscreen || document.webkitExitFullscreen).call(document); } else { setBig(true); full(true); } }
for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => set({ full: isFull() }));
export { MAX };
