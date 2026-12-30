import { useState } from 'react';
import { changeMe, joinRoom, makeRoom, practice } from '../app.js';
import { set, use } from '../store.js';
import You from './You.jsx';
import How from './How.jsx';
import Full from './Full.jsx';

export default function Menu() {
  const busy = use((s) => s.busy), note = use((s) => s.note), invite = use((s) => s.invite), me = use((s) => s.me);
  const [code, setCode] = useState(''), [open, setOpen] = useState(null);
  const join = (e) => { e.preventDefault(); changeMe(); joinRoom((invite || code).trim()); };
  return (
    <main className="menu">
      <section className="left">
        <h1 className="logo"><em>Pair</em> Dikha!</h1>
        <p className="line">One of your friends is not real. Check the feet.</p>
        {invite ? (
          <form className="card" onSubmit={join}>
            <h2>Your friend is waiting</h2>
            <button className="big" disabled={!!busy}>Join room {invite}</button>
            <button type="button" className="text" onClick={() => set({ invite: null })}>Do something else</button>
          </form>
        ) : (
          <>
            <button className="big" disabled={!!busy} onClick={makeRoom}>Make a room</button>
            <form className="join" onSubmit={join}>
              <input aria-label="Room code" placeholder="CODE" maxLength={4} value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} autoComplete="off" />
              <button disabled={!!busy || code.length < 4}>Join</button>
            </form>
            <button className="second" disabled={!!busy} onClick={practice}>Practice alone</button>
          </>
        )}
        {busy && <p className="busy">{busy}</p>}
        {note && <p className="note" role="alert">{note}</p>}
      </section>
      <nav className="corner">
        <button onClick={() => setOpen('you')}>{me.name || 'Your name'}<small>Character and lines</small></button>
        <button onClick={() => setOpen('how')}>How to play</button>
        <Full />
      </nav>
      {open === 'you' && <You close={() => setOpen(null)} />}
      {open === 'how' && <How close={() => setOpen(null)} />}
    </main>
  );
}
