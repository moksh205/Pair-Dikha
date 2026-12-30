// Keyboard and mouse on a PC, two thumbs on a phone.
export const input = { x: 0, y: 0, dx: 0, dy: 0, hold: false, keys: {}, on: false, free: false };
const doing = {}; export const listen = (o) => Object.assign(doing, o); export const press = (k) => doing[k]?.();
const K = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
const typing = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '');
export function letGo() { input.keys = {}; input.hold = false; input.x = input.y = 0; }
export function start(canvas) {
  addEventListener('keydown', (e) => {
    if (typing(e) || !input.on) return; if (K[e.code]) { input.keys[K[e.code]] = 1; e.preventDefault(); return; } if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; }
    if (e.code === 'KeyE') { input.hold = true; press('use'); } else if (e.code === 'KeyF') press('torch'); else if (e.code === 'Space') { e.preventDefault(); press('shout'); } else if (e.code === 'KeyQ') press('hop'); else if (/^Digit[1-4]$/.test(e.code)) press(`line${e.code.at(-1) - 1}`); else if (e.code === 'Digit5') press('wave'); else if (e.code === 'Escape' || e.code === 'KeyP') press('menu');
  });
  addEventListener('keyup', (e) => { if (K[e.code]) delete input.keys[K[e.code]]; if (e.code === 'KeyE') input.hold = false; });
  addEventListener('blur', letGo);
  /* mouse: click to look around; if the browser does not allow that, hold the button and drag */
  let drag = false; const locked = () => document.pointerLockElement === canvas;
  canvas.addEventListener('mousedown', (e) => { if (!input.on) return; if (!locked()) { drag = true; const p = canvas.requestPointerLock?.(); p?.catch?.(() => { input.free = true; }); } else if (e.button === 0) press('shout'); });
  addEventListener('mouseup', () => { drag = false; }); addEventListener('mousemove', (e) => { if (input.on && (locked() || drag)) { input.dx += Math.max(-160, Math.min(160, e.movementX)); input.dy += Math.max(-160, Math.min(160, e.movementY)); } });
  document.addEventListener('pointerlockchange', () => { if (locked()) input.was = true; else if (input.was && input.on) { input.was = false; press('unlock'); } });
  document.addEventListener('contextmenu', (e) => e.preventDefault());
}
export const unlock = () => { input.was = false; document.exitPointerLock?.(); };
// A touch pad area. The first thumb on the left walks, the one on the right looks.
export function thumbs(area, stick, knob) {
  const T = {}, R = 58; const down = (e) => { for (const t of e.changedTouches) { const left = t.clientX < innerWidth * 0.42; if (left && !Object.values(T).some((q) => q.left)) { T[t.identifier] = { left, x: t.clientX, y: t.clientY }; stick.style.opacity = 1; stick.style.transform = `translate(${t.clientX}px,${t.clientY}px)`; knob.style.transform = ''; } else if (!left) T[t.identifier] = { x: t.clientX, y: t.clientY }; } e.preventDefault(); };
  const move = (e) => { for (const t of e.changedTouches) { const q = T[t.identifier]; if (!q) continue; if (q.left) { let x = t.clientX - q.x, y = t.clientY - q.y; const d = Math.hypot(x, y); if (d > R) { x *= R / d; y *= R / d; } input.x = x / R; input.y = y / R; knob.style.transform = `translate(${x}px,${y}px)`; } else { input.dx += (t.clientX - q.x) * 1.75; input.dy += (t.clientY - q.y) * 1.75; q.x = t.clientX; q.y = t.clientY; } } e.preventDefault(); };
  const up = (e) => { for (const t of e.changedTouches) { if (T[t.identifier]?.left) { input.x = input.y = 0; stick.style.opacity = 0.35; stick.style.transform = ''; knob.style.transform = ''; } delete T[t.identifier]; } };
  area.addEventListener('touchstart', down, { passive: false }); area.addEventListener('touchmove', move, { passive: false }); area.addEventListener('touchend', up); area.addEventListener('touchcancel', up);
  return () => { area.removeEventListener('touchstart', down); area.removeEventListener('touchmove', move); area.removeEventListener('touchend', up); area.removeEventListener('touchcancel', up); input.x = input.y = 0; };
}
