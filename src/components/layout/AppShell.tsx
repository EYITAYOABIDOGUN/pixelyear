import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { BottomNav } from './BottomNav';
import { Icon } from '../ui/Icon';

export function AppShell() {
  const location = useLocation();
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  return (
    <div className="min-h-dvh">
      {!online && (
        <div className="fixed inset-x-0 top-0 z-40 flex items-center justify-center gap-1.5 bg-[#20212C] px-3 py-1.5 text-[11px] font-bold text-white">
          <Icon name="info" size={12} />
          Offline — everything still works
        </div>
      )}
      <main className={`mx-auto w-full max-w-3xl px-4 pb-28 sm:px-6 sm:pb-32 ${!online ? 'pt-8' : 'pt-[max(env(safe-area-inset-top),1.25rem)]'}`}>
        <Suspense fallback={<div className="h-56 animate-pulse rounded-3xl bg-surface ring-1 ring-line/60" />}>
          <Outlet />
        </Suspense>
      </main>
      <BottomNav />
    </div>
  );
}
