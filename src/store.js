// The small shared memory between the game and the screens.
import { useSyncExternalStore } from 'react';
const keep = (k, v) => { try { localStorage.setItem(`pairdikha.${k}`, JSON.stringify(v)); } catch { /* private window */ } };
const read = (k, v) => { try { return JSON.parse(localStorage.getItem(`pairdikha.${k}`)) ?? v; } catch { return v; } };
const ears = new Set();
export const LINES = ['Main yahan hoon!', 'Idhar aao!', 'Bachao yaar!', 'Hahaha!'];
let s = {
  screen: 'load', loaded: 0, note: null, busy: null,
  me: { name: read('name', ''), who: read('who', 'arjun'), lines: read('lines', LINES) },
  room: null, // { code, host, people, you }
  hud: null, shout: null, feed: [], toast: null, end: null, paused: false,
  touch: matchMedia('(pointer: coarse)').matches, look: read('look', 'auto'), sound: read('sound', true), big: read('big', true), full: false, level: 'high',
};
export const get = () => s;
export function set(p) { s = { ...s, ...(typeof p === 'function' ? p(s) : p) }; ears.forEach((f) => f()); }
export function setMe(p) { const me = { ...s.me, ...p }; for (const k of Object.keys(p)) keep(k, p[k]); set({ me }); }
export function setLook(look) { keep('look', look); set({ look }); }
export function setBig(big) { keep('big', big); set({ big }); }
export function setSound(sound) { keep('sound', sound); set({ sound }); }
export const use = (pick) => useSyncExternalStore((f) => (ears.add(f), () => ears.delete(f)), () => pick(s));
let toastId = 0; export function toast(text, tone = '') { const id = ++toastId; set({ toast: { id, text, tone } }); setTimeout(() => s.toast?.id === id && set({ toast: null }), 3400); }
let feedId = 0; export function feed(who, text) { const id = ++feedId; set((q) => ({ feed: [...q.feed.slice(-3), { id, who, text }] })); setTimeout(() => set((q) => ({ feed: q.feed.filter((f) => f.id !== id) })), 5200); }
