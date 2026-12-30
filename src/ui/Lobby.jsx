import { useState } from 'react';
import { MAX, link, out, startRoom } from '../app.js';
import { toast, use } from '../store.js';
import You from './You.jsx';
import How from './How.jsx';
import Full from './Full.jsx';

export default function Lobby() {
  const room = use((s) => s.room), [open, setOpen] = useState(null);
  if (!room) return null;
  const share = async () => {
    const url = link(), data = { title: 'Pair Dikha!', text: `Come to the haveli. Room ${room.code}`, url };
    try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share(data); else { await navigator.clipboard.writeText(url); toast('Link copied. Send it to your friends.', 'good'); } } catch { toast(`Room code: ${room.code}`); }
  };
  return (
    <main className="menu">
      <section className="left">
        <p className="line">Room code</p>
        <h1 className="code">{room.code}</h1>
        <button className="second" onClick={share}>Send the link</button>
        <ul className="people">
          {room.people.map((p) => <li key={p.id}>{p.name}{p.id === room.you && <small>you</small>}{p.id === 'h' && <small>host</small>}</li>)}
          {room.people.length < MAX && <li className="empty">{room.people.length < 2 ? 'Waiting for a friend...' : `Up to ${MAX} friends`}</li>}
        </ul>
        {room.host ? <button className="big" disabled={room.people.length < 2} onClick={startRoom}>Start the night</button> : <p className="busy">{room.people.find((p) => p.id === 'h')?.name || 'The host'} starts the night.</p>}
        <button className="text" onClick={out}>Leave the room</button>
      </section>
      <nav className="corner">
        <button onClick={() => setOpen('you')}>{room.people.find((p) => p.id === room.you)?.name}<small>Character and lines</small></button>
        <button onClick={() => setOpen('how')}>How to play</button>
        <Full />
      </nav>
      {open === 'you' && <You close={() => setOpen(null)} />}
      {open === 'how' && <How close={() => setOpen(null)} />}
    </main>
  );
}
