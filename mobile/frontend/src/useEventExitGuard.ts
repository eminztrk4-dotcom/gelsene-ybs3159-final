import { useCallback, useRef, useState } from 'react';

export function useEventExitGuard(active: boolean) {
  const dirty = useRef(false);
  const [pendingExit, setPendingExit] = useState<(() => void) | null>(null);
  const setDirty = useCallback((value: boolean) => { dirty.current = value; }, []);
  const requestExit = useCallback((action: () => void, published = false) => {
    if (active && dirty.current && !published) setPendingExit(() => action);
    else action();
  }, [active]);
  const cancelExit = () => setPendingExit(null);
  const confirmExit = () => {
    if (!pendingExit) return;
    dirty.current = false;
    setPendingExit(null);
    pendingExit();
  };
  return { setDirty, requestExit, pendingExit, cancelExit, confirmExit };
}
