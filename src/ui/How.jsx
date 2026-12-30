import { use } from '../store.js';
export default function How({ close }) {
  const touch = use((s) => s.touch);
  return (
    <aside className="sheet" role="dialog" aria-label="How to play">
      <header><h2>How to play</h2><button className="x" onClick={close}>Close</button></header>
      <ol className="steps">
        <li><b>Search the haveli.</b> Find the petrol can, the battery, the spare wheel and Daadi’s laddoo box. Bring them to the auto.</li>
        <li><b>Do not trust your friend.</b> The bhoot looks like your friend, walks like your friend and uses your friend’s lines. Only its feet are backwards.</li>
        <li><b>Shout “Pair dikha!”</b> Point your torch at the person and shout. If it was your real friend, your torch goes off for five seconds.</li>
        <li><b>If it catches you, you are a chicken.</b> A friend can bring you chai from the kitchen.</li>
        <li><b>Push the auto together.</b> Before you leave, check who is pushing next to you.</li>
      </ol>
      {touch ? <p className="keys">Left thumb: walk. Right thumb: look. Hold the Hand button to search and to push.</p> : (
        <dl className="keys"><dt>W A S D</dt><dd>walk</dd><dt>Mouse</dt><dd>look</dd><dt>E</dt><dd>hand (hold to search and push)</dd><dt>Space</dt><dd>PAIR DIKHA!</dd><dt>F</dt><dd>torch</dd><dt>1 2 3 4</dt><dd>your lines</dd><dt>5</dt><dd>wave</dd><dt>Q</dt><dd>hop</dd></dl>
      )}
    </aside>
  );
}
