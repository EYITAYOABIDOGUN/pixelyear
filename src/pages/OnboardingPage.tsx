import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { Logo } from '../components/ui/Logo';
import { completeOnboarding } from '../db/seed';
import { isNativeApp } from '../native/notifications';
import { cn } from '../utils/cn';

function YearArt() {
  const colors = ['#8B84FF', '#C9C6FF', '#F2B8A2', '#7ED9C3', '#F6C795'];
  return (
    <div className="mx-auto grid w-56 grid-cols-7 gap-1.5 rounded-[28px] bg-surface p-4 shadow-soft ring-1 ring-line/60">
      {Array.from({ length: 35 }, (_, index) => {
        const filled = index % 9 === 2 || index % 11 === 5 || index === 23;
        return (
          <span
            key={index}
            className="aspect-square rounded-[4px]"
            style={{ backgroundColor: filled ? colors[index % colors.length] : 'rgb(var(--raised))' }}
          />
        );
      })}
    </div>
  );
}

function LogsArt() {
  const rows = [
    { icon: 'star' as const, label: 'Rate my day', meta: 'Good', color: '#8B84FF' },
    { icon: 'moon' as const, label: 'Sleep', meta: '7.5 h', color: '#74BDE2' },
    { icon: 'droplet' as const, label: 'Water', meta: '6 glasses', color: '#419FD0' },
  ];
  return (
    <div className="mx-auto w-64 space-y-2 rounded-[28px] bg-surface p-3 shadow-soft ring-1 ring-line/60">
      {rows.map((row) => (
        <div key={row.label} className="flex items-center gap-3 rounded-2xl bg-raised/60 px-3 py-2.5">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl"
            style={{ backgroundColor: `${row.color}29`, color: row.color }}
            aria-hidden="true"
          >
            <Icon name={row.icon} size={17} />
          </span>
          <span className="flex-1 text-left text-sm font-bold">{row.label}</span>
          <span className="text-xs font-semibold text-muted">{row.meta}</span>
        </div>
      ))}
    </div>
  );
}

function PrivateArt() {
  return (
    <div className="mx-auto flex h-52 w-40 flex-col items-center justify-center gap-3 rounded-[28px] border-4 border-line bg-surface shadow-soft">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent">
        <Icon name="lock" size={26} />
      </span>
      <p className="px-4 text-center text-xs font-bold leading-snug text-muted">Stays on this device</p>
      <span className="rounded-full bg-good/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-good">Offline first</span>
    </div>
  );
}

const SLIDES = [
  {
    title: 'One pixel a day.',
    body: 'Twelve months of small squares. Colour them with a mood, a number, a word — whatever matters to you.',
    art: <YearArt />,
  },
  {
    title: 'Logs that fit your life.',
    body: 'Start from 14 gentle presets, then rename, recolour or build your own. Everything is unlocked, forever.',
    art: <LogsArt />,
  },
  {
    title: 'Private by default.',
    body: 'No account, no cloud, no tracking. Your year is stored offline in this browser — and nowhere else.',
    art: <PrivateArt />,
  },
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const native = isNativeApp();
  const isLast = step === SLIDES.length - 1;

  async function finish() {
    if (working) return;
    setWorking(true);
    setError(null);
    try {
      await completeOnboarding();
      navigate('/', { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not finish setup. Please try again.');
      setWorking(false);
    }
  }

  const slide = SLIDES[step];
  const body =
    native && isLast
      ? 'No account, no cloud, no tracking. Your year is stored offline in this app — and nowhere else.'
      : slide.body;

  return (
    <div className="flex min-h-dvh flex-col px-5 pb-[max(var(--safe-bottom),1.5rem)] pt-[max(var(--safe-top),1.5rem)]">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Logo size={34} />
            <span className="text-lg font-extrabold tracking-tight">PixelYear</span>
          </div>
          <button
            type="button"
            onClick={() => void finish()}
            disabled={working}
            className="min-h-11 rounded-xl px-3 text-sm font-bold text-muted transition hover:text-ink disabled:opacity-40"
          >
            Skip
          </button>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
          <div className="mb-9 w-full max-w-xs">{slide.art}</div>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight">{slide.title}</h1>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">{body}</p>
        </div>

        <div className="space-y-4">
          <div className="flex justify-center gap-2" aria-hidden="true">
            {SLIDES.map((_, index) => (
              <span
                key={index}
                className={cn('h-2 rounded-full transition-all duration-300', index === step ? 'w-6 bg-accent' : 'w-2 bg-line')}
              />
            ))}
          </div>

          {error && (
            <p role="alert" className="rounded-2xl bg-bad/10 px-4 py-3 text-center text-sm font-semibold text-bad">
              {error}
            </p>
          )}

          <Button
            fullWidth
            size="lg"
            disabled={working}
            onClick={isLast ? () => void finish() : () => setStep((value) => value + 1)}
          >
            {working ? 'Setting up…' : isLast ? 'Start my year' : 'Next'}
          </Button>
          <p className="text-center text-[11px] leading-relaxed text-muted">
            {native
              ? 'No account. No cloud. Everything stays in this app.'
              : 'No account. No cloud. Everything stays in this browser.'}
          </p>
        </div>
      </div>
    </div>
  );
}
