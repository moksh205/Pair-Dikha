import { changeMe } from '../app.js';
import { LINES, setLook, setMe, setSound, use } from '../store.js';

const WHO = [['arjun', 'Arjun', '#ff7a2f'], ['priya', 'Priya', '#12a594'], ['raju', 'Raju', '#3f9e5a'], ['simran', 'Simran', '#2f6fe0'], ['uncle', 'Uncle', '#c9b48a'], ['daadi', 'Daadi', '#8f4fc4']];
export default function You({ close }) {
  const me = use((s) => s.me), look = use((s) => s.look), sound = use((s) => s.sound), level = use((s) => s.level);
  const done = () => { changeMe(); close(); };
  return (
    <aside className="sheet" role="dialog" aria-label="You">
      <header><h2>You</h2><button className="x" onClick={done}>Done</button></header>
      <label>Name<input value={me.name} maxLength={12} placeholder="Your name" onChange={(e) => setMe({ name: e.target.value })} onBlur={changeMe} /></label>
      <div className="who" role="radiogroup" aria-label="Character">
        {WHO.map(([id, name, color]) => <button key={id} role="radio" aria-checked={me.who === id} style={{ '--c': color }} onClick={() => { setMe({ who: id }); changeMe(); }}>{name}</button>)}
      </div>
      <fieldset>
        <legend>Your four lines</legend>
        <p>Write them the way you talk. The bhoot will copy them.</p>
        {LINES.map((l, i) => <label key={l} className="mini"><span>{i + 1}</span><input value={me.lines[i] ?? ''} maxLength={26} placeholder={l} onChange={(e) => setMe({ lines: me.lines.map((q, k) => (k === i ? e.target.value : q)) })} /></label>)}
      </fieldset>
      <div className="row">
        <label>Picture<select value={look} onChange={(e) => setLook(e.target.value)}><option value="auto">Automatic ({level})</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low, for slow PCs</option></select></label>
        <label className="tick"><input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} />Sound</label>
      </div>
    </aside>
  );
}
