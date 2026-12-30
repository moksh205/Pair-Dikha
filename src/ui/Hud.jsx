import { useEffect, useRef, useState } from 'react';
import { canFull, full, out, pause, switchFull } from '../app.js';
import { input, press, thumbs } from '../game/input.js';
import { setLook, setSound, use } from '../store.js';

const PART = { can: 'Petrol can', battery: 'Battery', wheel: 'Spare wheel', laddoo: 'Laddoo box' };
const hour = (c) => { const h = Math.floor(c), m = Math.floor(((c - h) * 60) / 10) * 10; return `${h === 0 ? 12 : h}:${String(m).padStart(2, '0')} AM`; };
const Hand = () => <svg viewBox="0 0 24 24"><path d="M7 11V5.500a1.500 1.500 0 0 1 3 0V10h.6V3.800a1.500 1.500 0 0 1 3 0V10h.6V4.900a1.500 1.500 0 0 1 3 0V11h.5V7.700a1.450 1.450 0 0 1 2.900 0V15c0 4-2.700 6.500-6.600 6.500-3.300 0-4.800-1.300-6.300-3.900L4.200 13.300c-.9-1.600 1-2.900 2.200-1.600z" fill="currentColor" /></svg>;
const Torch = () => <svg viewBox="0 0 24 24"><path d="M6 3h12v3.500l-3 4V21H9V10.500l-3-4z" fill="currentColor" /><path d="M11 13h2v3h-2z" fill="#171d4d" /></svg>;

export default function Hud() {
  const h = use((s) => s.hud), touch = use((s) => s.touch), shout = use((s) => s.shout), feed = use((s) => s.feed), paused = use((s) => s.paused), help = use((s) => s.help);
  return (
    <div className={`hud ${touch ? 'touch' : 'desk'} ${h?.cold ? 'cold' : ''} ${h?.chick ? 'hen' : ''}`}>
      {touch && !paused && <Pads />}
      {!h && <p className="wait">Walking to the haveli...</p>}
      {h && (
        <>
          <ul className="list">{h.parts.map((p) => <li key={p.k} className={p.in ? 'done' : p.by ? 'held' : ''}><i />{PART[p.k]}{p.by && !p.in && <small>{p.by}</small>}{!p.by && !p.in && p.seen && <small>on the floor</small>}</li>)}</ul>
          <div className="clock"><b>{hour(h.clock)}</b><span style={{ width: `${Math.min(100, h.clock * 25)}%` }} /></div>
          <ul className="mates">{h.friends.map((f) => <li key={f.id} className={f.chick ? 'hen' : ''}>{f.name}{f.chick ? <small>chicken</small> : null}</li>)}</ul>
          <div className={`cross ${h.aimed ? 'on' : ''}`}>{h.dig > 0 && <svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" pathLength="100" strokeDasharray={`${h.dig * 100} 100`} /></svg>}</div>
          {h.push !== null && <div className="push"><span>Push together!</span><div><i style={{ width: `${h.push * 100}%` }} /></div></div>}
          <div className="hints">
            {h.hint && !h.hint.text.startsWith('Put it') && <p>{!touch && <kbd>E</kbd>}{h.hint.text}</p>}
            {h.aimed && !touch && <p className="cry"><kbd>Space</kbd>Pair dikha!</p>}
            {h.heavy && <p className="soft">Heavy! It is faster with a friend beside you.</p>}
            {h.chick > 0 && <p className="soft">You are a chicken for {h.chick} more seconds. Find a friend with chai.</p>}
            {h.dark > 0 && <p className="soft">Your torch is off for {Math.ceil(h.dark)}.</p>}
          </div>
          {!touch && <div className={`cell ${h.lit ? '' : 'off'} ${h.torch < 20 ? 'weak' : ''}`}><Torch /><div><i style={{ width: `${h.torch}%` }} /></div><kbd>F</kbd></div>}
          {!touch && <Lines />}
          {touch && !paused && <Buttons h={h} />}
          <button className="stop" onClick={() => pause(true)} aria-label="Pause">II</button>
        </>
      )}
      <ul className="feed">{feed.map((f) => <li key={f.id}>{f.who && <b>{f.who}</b>}{f.text}</li>)}</ul>
      {help && h && !shout && <p className="goal">Search the haveli for four things. Bring them to the auto.{!touch && ' Click to look around.'}</p>}
      {shout && <div key={shout.id} className={`cryout ${shout.kind}`}>{shout.by && <small>{shout.by}</small>}<strong>{shout.title}</strong><span>{shout.text}</span></div>}
      {paused && <Pause />}
    </div>
  );
}
function Lines() { const lines = use((s) => (s.room ? s.room.people.find((p) => p.id === s.room.you)?.lines : s.me.lines)) || []; return <ol className="says">{lines.slice(0, 4).map((l, i) => <li key={i}><kbd>{i + 1}</kbd>{l}</li>)}</ol>; }
function Pads() { const a = useRef(null), s = useRef(null), k = useRef(null); useEffect(() => thumbs(a.current, s.current, k.current), []); return <div className="pads" ref={a}><div className="stick" ref={s}><div ref={k} /></div></div>; }
function Buttons({ h }) {
  const [open, setOpen] = useState(false), lines = use((s) => (s.room ? s.room.people.find((p) => p.id === s.room.you)?.lines : s.me.lines)) || [];
  const tap = (f) => ({ onPointerDown: (e) => { e.stopPropagation(); f(); }, onContextMenu: (e) => e.preventDefault() });
  const hold = { onPointerDown: (e) => { e.currentTarget.setPointerCapture?.(e.pointerId); input.hold = true; press('use'); }, onPointerUp: () => { input.hold = false; }, onPointerCancel: () => { input.hold = false; }, onContextMenu: (e) => e.preventDefault() };
  return (
    <div className="btns">
      <button className={`cryb ${h.aimed ? 'on' : ''}`} {...tap(() => press('shout'))}>PAIR<br />DIKHA!</button>
      <button className={`round hand ${h.hint ? 'on' : ''}`} {...hold}><Hand /><small>{!h.hint ? 'Hand' : { search: 'Hold', push: 'Hold', take: 'Pick up', drop: 'Put down', fit: 'Put in', brew: 'Chai', chai: 'Chai' }[h.hint.do]}</small></button>
      <button className={`round torch ${h.lit ? 'on' : ''}`} {...tap(() => press('torch'))}><Torch /><small>{h.torch}%</small></button>
      <button className="round small hop" {...tap(() => press('hop'))}><small>Hop</small></button>
      <button className="round small talk" {...tap(() => setOpen(!open))}><small>Say</small></button>
      {open && <ul className="saybox">{lines.slice(0, 4).map((l, i) => <li key={i}><button {...tap(() => { press(`line${i}`); setOpen(false); })}>{l}</button></li>)}<li><button {...tap(() => { press('wave'); setOpen(false); })}>Wave</button></li></ul>}
    </div>
  );
}
function Pause() {
  const look = use((s) => s.look), sound = use((s) => s.sound), room = use((s) => s.room), on = use((s) => s.full);
  return (
    <div className="pause"><div>
      <h2>{room ? 'The night goes on...' : 'Paused'}</h2>
      <button className="big" onClick={() => { full(); pause(false); }}>Keep playing</button>
      <div className="row"><label>Picture<select value={look} onChange={(e) => setLook(e.target.value)}><option value="auto">Automatic</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low, for slow PCs</option></select></label><label className="tick"><input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} />Sound</label></div>
      {canFull && <button className="second" onClick={switchFull}>{on ? 'Leave full screen' : 'Full screen'}</button>}
      <button className="text" onClick={out}>{room ? 'Leave the room' : 'Back to the menu'}</button>
    </div></div>
  );
}
