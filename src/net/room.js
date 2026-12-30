// A room for friends. One player is the host, the others connect to the host with a code.
import Peer from 'peerjs';
import relay from '../relay.js';

const PRE = 'pair-dikha-v1-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const STUN = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
const local = import.meta.env.VITE_LOCAL_PEER ? { host: '127.0.0.1', port: Number(import.meta.env.VITE_LOCAL_PEER), path: '/', secure: false } : {}; // only for tests
const options = () => ({ ...local, debug: 0, config: { iceServers: [...STUN, ...relay] } });
export const MAX = 6;
const makeCode = () => Array.from({ length: 4 }, () => ABC[(Math.random() * ABC.length) | 0]).join('');

export class Room {
  constructor(on) { this.on = on; this.links = new Map(); this.n = 1; this.beat = setInterval(() => this.pulse(), 2000); }
  host() {
    return new Promise((ok, no) => {
      let tries = 0; const go = () => {
        const code = makeCode(), p = new Peer(PRE + code, options()); let done = false; const late = setTimeout(() => { if (!done) { p.destroy(); no('server'); } }, 15000);
        p.on('open', () => { done = true; clearTimeout(late); this.peer = p; this.code = code; this.isHost = true; ok(code); });
        p.on('connection', (c) => this.welcome(c)); p.on('disconnected', () => { if (!this.closed) setTimeout(() => !this.closed && !p.destroyed && p.reconnect(), 1500); });
        p.on('error', (e) => { if (e.type === 'unavailable-id' && tries++ < 5) { clearTimeout(late); p.destroy(); go(); } else if (!done) { done = true; clearTimeout(late); no('server'); } });
      }; go();
    });
  }
  welcome(c) {
    let id = null; c.on('data', (m) => { if (!m) return; if (id) { const l = this.links.get(id); if (l) l.heard = Date.now(); }
      if (m.k === 'hello' && !id) { if (this.links.size + 1 >= MAX) { c.send({ k: 'no', why: 'full' }); setTimeout(() => c.close(), 400); return; } id = `g${this.n++}`; this.links.set(id, { c, heard: Date.now() }); this.on.join(id, m.me); } else if (id && m.k === 'bye') { this.links.delete(id); this.on.leave(id); } else if (id && m.k !== 'beat') this.on.message(id, m); });
    const gone = () => { if (id && this.links.has(id)) { this.links.delete(id); this.on.leave(id); } }; c.on('close', gone); c.on('error', gone); c.on('iceStateChanged', (s) => { if (s === 'failed' || s === 'closed') gone(); });
  }
  join(code, me) {
    return new Promise((ok, no) => {
      const p = new Peer(options()); this.peer = p; let done = false; const stop = (why) => { if (done) return; done = true; clearTimeout(late); this.close(); no(why); }, late = setTimeout(() => stop(p.open ? 'blocked' : 'server'), 22000);
      p.on('error', (e) => stop(e.type === 'peer-unavailable' ? 'code' : p.open ? 'blocked' : 'server'));
      p.on('open', () => { const c = p.connect(PRE + code.toUpperCase(), { reliable: true, serialization: 'json' }); this.up = c; this.heard = Date.now();
        c.on('open', () => c.send({ k: 'hello', me })); c.on('data', (m) => { this.heard = Date.now(); if (m.k === 'no') { stop(m.why); return; } if (!done) { done = true; clearTimeout(late); this.code = code.toUpperCase(); ok(); } if (m.k === 'bye') { this.close(); this.on.closed(); } else if (m.k !== 'beat') this.on.message('h', m); });
        const gone = () => { if (!done) stop('blocked'); else if (!this.closed) { this.close(); this.on.closed(); } }; c.on('close', gone); c.on('error', gone); c.on('iceStateChanged', (s) => { if (s === 'failed') gone(); }); });
    });
  }
  pulse() {
    const now = Date.now(); if (this.isHost) for (const [id, l] of this.links) { try { l.c.send({ k: 'beat' }); } catch { /* closing */ } if (now - l.heard > 22000) { this.links.delete(id); l.c.close(); this.on.leave(id); } }
    else if (this.up?.open) { this.up.send({ k: 'beat' }); if (now - this.heard > 22000) { this.close(); this.on.closed(); } }
  }
  send(m, to) { if (this.isHost) { for (const [id, l] of this.links) if ((!to || to === id) && l.c.open) l.c.send(m); } else if (this.up?.open) this.up.send(m); }
  bye() { this.send({ k: 'bye' }); }
  close() { this.closed = true; clearInterval(this.beat); for (const l of this.links.values()) l.c.close(); this.links.clear(); try { this.up?.close(); } catch { /* already closed */ } const p = this.peer; setTimeout(() => p?.destroy(), 300); }
}
