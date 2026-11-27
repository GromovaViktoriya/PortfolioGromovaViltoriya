import { useEffect, useState, type RefObject } from 'react';
import type { RideState } from './useRoadScroll';
import { route } from './useRoadScroll';

const enabled = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug');

/** ?debug overlay: live ride numbers + jump buttons to each stop. */
export const DebugHud = ({ state }: { state: RefObject<RideState> }) => {
  const [, tick] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let raf = 0;
    const loop = () => { tick((n) => n + 1); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  if (!enabled) return null;

  const s = state.current;
  (window as unknown as { __ride?: RideState }).__ride = s;
  const jump = (dwellStart: number) => {
    const p = (dwellStart + 0.05) / route.totalUnits;
    window.scrollTo({ top: s.scrollStart + p * (s.scrollEnd - s.scrollStart), behavior: 'instant' as ScrollBehavior });
  };
  return (
    <div style={{ position: 'fixed', top: 8, right: 8, zIndex: 100, font: '12px/1.5 monospace', background: 'rgb(0 0 0 / 0.7)', color: '#fff', padding: '8px 10px', borderRadius: 8 }}>
      <div>progress {s.progress.toFixed(4)}</div>
      <div>truckX {s.truckX.toFixed(1)}</div>
      <div>cameraX {s.cameraX.toFixed(1)}</div>
      <div>s {s.s.toFixed(3)} · {window.innerWidth}×{window.innerHeight}</div>
      <div>stop {s.stop ?? '—'}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6, maxWidth: 260 }}>
        {route.segments.filter((g) => g.kind === 'dwell' && g.stop).map((g) => (
          <button key={g.stop} type="button" onClick={() => jump(g.start)}>{g.stop}</button>
        ))}
      </div>
    </div>
  );
};
