import { Logo } from '../ui/Logo';

export function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4">
      <div className="animate-pulse-soft">
        <Logo size={56} />
      </div>
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-muted">Loading your year</p>
    </div>
  );
}
