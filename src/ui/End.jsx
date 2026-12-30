import { again, full, out } from '../app.js';
import { use } from '../store.js';

const clock = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
export default function End() {
  const e = use((s) => s.end), room = use((s) => s.room); if (!e) return null;
  return (
    <div className={`end ${e.stage}`}>
      <div className="frame"><span>{['win', 'photo', 'left'].includes(e.how) ? 'Haveli trip' : 'Still at the haveli'}</span></div>
      {e.stage === 'flash' && <div className="flash" />}
      {e.stage === 'feet' && <p className="look">Wait... the feet!</p>}
      {e.stage === 'card' && (
        <section className={`result ${e.won ? 'won' : 'lost'}`}>
          <h1>{e.title}</h1>
          <p>{e.text}</p>
          <table><thead><tr><th /><th>Bhoots found</th><th>Friends who had to dance</th></tr></thead><tbody>{e.good.map((g) => <tr key={g.name}><th>{g.name}</th><td>{g.right}</td><td>{g.wrong}</td></tr>)}</tbody></table>
          <p className="time">Time: {clock(e.time)}</p>
          <div className="row">
            {(!room || room.host) ? <button className="big" onClick={() => { full(); again(); }}>{room ? 'Back to the room' : 'One more night'}</button> : <p className="busy">Waiting for the host...</p>}
            <button className="text" onClick={out}>{room ? 'Leave the room' : 'Menu'}</button>
          </div>
        </section>
      )}
    </div>
  );
}
