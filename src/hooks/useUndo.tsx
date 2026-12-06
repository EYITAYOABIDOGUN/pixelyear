import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Snackbar } from '../components/ui/Snackbar';

interface UndoAction {
  id: number;
  message: string;
  run: () => void | Promise<void>;
}

interface UndoContextValue {
  show: (message: string, undo: () => void | Promise<void>) => void;
}

const UndoContext = createContext<UndoContextValue | null>(null);

const UNDO_WINDOW_MS = 6000;

export function UndoProvider({ children }: { children: ReactNode }) {
  const [action, setAction] = useState<UndoAction | null>(null);
  const counter = useRef(0);
  const timer = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const show = useCallback(
    (message: string, undo: () => void | Promise<void>) => {
      clearTimer();
      counter.current += 1;
      setAction({ id: counter.current, message, run: undo });
      timer.current = window.setTimeout(() => setAction(null), UNDO_WINDOW_MS);
    },
    [clearTimer],
  );

  const handleUndo = useCallback(async () => {
    const current = action;
    clearTimer();
    setAction(null);
    if (current) await current.run();
  }, [action, clearTimer]);

  useEffect(() => clearTimer, [clearTimer]);

  return (
    <UndoContext.Provider value={{ show }}>
      {children}
      {action && <Snackbar key={action.id} message={action.message} onUndo={() => void handleUndo()} onDismiss={() => setAction(null)} />}
    </UndoContext.Provider>
  );
}

export function useUndo(): UndoContextValue {
  const context = useContext(UndoContext);
  if (!context) throw new Error('useUndo must be used inside UndoProvider');
  return context;
}
