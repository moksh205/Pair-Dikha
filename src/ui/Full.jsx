import { canFull, switchFull } from '../app.js';
import { use } from '../store.js';

export default function Full() {
  const on = use((s) => s.full); if (!canFull) return null;
  return (
    <button className="fullb" onClick={switchFull} aria-label={on ? 'Leave full screen' : 'Full screen'} title={on ? 'Leave full screen' : 'Full screen'}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d={on ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'} /></svg>
    </button>
  );
}
