interface SnackbarProps {
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
}

export function Snackbar({ message, onUndo, onDismiss }: SnackbarProps) {
  return (
    <div
      className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)_+_5.5rem)] z-[60] flex justify-center px-4"
      role="status"
      aria-live="polite"
    >
      <div className="flex w-full max-w-md animate-snack-in items-center gap-3 rounded-2xl bg-[#20212C] px-4 py-2.5 text-white shadow-lift">
        <span className="min-w-0 flex-1 truncate text-sm">{message}</span>
        <button
          type="button"
          onClick={onUndo}
          className="min-h-11 shrink-0 rounded-xl px-3 text-sm font-bold text-[#CFC9FF] transition hover:bg-white/10"
        >
          Undo
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="inline-flex h-11 w-9 shrink-0 items-center justify-center rounded-xl text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
