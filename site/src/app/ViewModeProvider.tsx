import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { storage } from '../shared/lib/storage';
import { resolveViewMode, type ViewMode } from './viewMode';

const KEY = 'vg.view';
const REDUCED = '(prefers-reduced-motion: reduce)';

const readStored = (): ViewMode | null => {
  const v = storage.get(KEY);
  return v === 'ride' || v === 'quick' ? v : null;
};
const reducedMotion = () => window.matchMedia?.(REDUCED).matches ?? false;

interface ViewModeValue { mode: ViewMode; forced: boolean; setMode: (m: ViewMode) => void }

const ViewModeContext = createContext<ViewModeValue | null>(null);

export const ViewModeProvider = ({ children }: { children: ReactNode }) => {
  const [stored, setStored] = useState<ViewMode | null>(readStored);
  const [env, setEnv] = useState(() => ({ reduced: reducedMotion(), vw: window.innerWidth, vh: window.innerHeight }));

  useEffect(() => {
    const update = () => setEnv({ reduced: reducedMotion(), vw: window.innerWidth, vh: window.innerHeight });
    window.addEventListener('resize', update);
    const mq = window.matchMedia?.(REDUCED);
    mq?.addEventListener('change', update);
    return () => {
      window.removeEventListener('resize', update);
      mq?.removeEventListener('change', update);
    };
  }, []);

  const { mode, forced } = resolveViewMode({ stored, reducedMotion: env.reduced, vw: env.vw, vh: env.vh });

  useEffect(() => {
    document.documentElement.dataset.view = mode;
  }, [mode]);

  // the other mode starts at its top, not at the old (clamped) scroll position
  const firstMode = useRef(true);
  useLayoutEffect(() => {
    if (firstMode.current) {
      firstMode.current = false;
      return;
    }
    window.scrollTo(0, 0);
  }, [mode]);

  const setMode = useCallback((m: ViewMode) => {
    storage.set(KEY, m);
    setStored(m);
  }, []);

  const value = useMemo(() => ({ mode, forced, setMode }), [mode, forced, setMode]);
  return <ViewModeContext.Provider value={value}>{children}</ViewModeContext.Provider>;
};

export const useViewMode = (): ViewModeValue => {
  const v = useContext(ViewModeContext);
  if (!v) throw new Error('useViewMode must be used inside <ViewModeProvider>');
  return v;
};
