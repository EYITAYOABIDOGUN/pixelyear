import { Capacitor } from '@capacitor/core';
import { usePwaUpdate } from '../../hooks/usePwaUpdate';
import { Icon } from '../ui/Icon';

export function UpdateBanner() {
  // A native WebView must not register the PWA service worker. Splitting the
  // component keeps useRegisterSW from ever mounting inside Capacitor.
  if (Capacitor.isNativePlatform()) return null;
  return <WebUpdateBanner />;
}

function WebUpdateBanner() {
  const { needRefresh, refresh, dismiss } = usePwaUpdate();

  if (!needRefresh) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 top-0 z-[70] flex justify-center px-3 pt-[max(var(--safe-top),0.5rem)]"
    >
      <div className="flex w-full max-w-md animate-snack-in items-center gap-2 rounded-2xl bg-[#20212C] px-3 py-2 text-white shadow-lift">
        <button
          type="button"
          onClick={() => void refresh()}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-xl px-1.5 text-left text-sm font-bold transition hover:bg-white/10"
        >
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#CFC9FF]">
            <Icon name="refresh" size={14} />
          </span>
          <span>New version available, tap to refresh</span>
        </button>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss update notice"
          className="inline-flex h-11 w-9 shrink-0 items-center justify-center rounded-xl text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <Icon name="close" size={14} />
        </button>
      </div>
    </div>
  );
}
