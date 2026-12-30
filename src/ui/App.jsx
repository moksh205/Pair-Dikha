import { useEffect, useRef } from 'react';
import { boot } from '../app.js';
import { use } from '../store.js';
import Menu from './Menu.jsx';
import Lobby from './Lobby.jsx';
import Hud from './Hud.jsx';
import End from './End.jsx';

let started = false;
export default function App() {
  const canvas = useRef(null), tags = useRef(null);
  const screen = use((s) => s.screen), loaded = use((s) => s.loaded), end = use((s) => s.end), toast = use((s) => s.toast);
  useEffect(() => { if (!started) { started = true; boot(canvas.current, tags.current).catch((e) => { console.error(e); document.body.classList.add('broken'); }); } }, []);
  return (
    <>
      <canvas ref={canvas} id="view" />
      <div ref={tags} id="tags" />
      {screen === 'load' && (
        <div className="load">
          <h1 className="logo"><em>Pair</em> Dikha!</h1>
          <div className="bar"><i style={{ width: `${loaded * 100}%` }} /></div>
          <p>Lighting the lanterns...</p>
          <p className="sorry">Your browser could not start the 3D picture. Try Chrome, Edge or Brave, and turn on “Use graphics acceleration” in its settings.</p>
        </div>
      )}
      {screen === 'menu' && <Menu />}
      {screen === 'room' && <Lobby />}
      {screen === 'play' && !end && <Hud />}
      {end && <End />}
      {toast && <div key={toast.id} className={`toast ${toast.tone}`} role="status">{toast.text}</div>}
      <div className="turn"><b>Turn your phone sideways</b><span>The haveli is wide.</span></div>
    </>
  );
}
