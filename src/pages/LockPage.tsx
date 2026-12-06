import { useEffect, useState } from 'react';
import { Logo } from '../components/ui/Logo';
import { Icon } from '../components/ui/Icon';
import { markUnlocked } from '../hooks/useLock';
import type { Settings } from '../types/models';
import { base64UrlToBuffer, randomChallenge, verifyPin } from '../utils/crypto';
import { cn } from '../utils/cn';

interface LockPageProps {
  settings: Settings;
  onUnlock: () => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

export function LockPage({ settings, onUnlock }: LockPageProps) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [bioBusy, setBioBusy] = useState(false);

  function unlock() {
    markUnlocked();
    onUnlock();
  }

  async function submit() {
    if (!settings.pinHash || !settings.pinSalt) return;
    if (digits.length < 4) {
      setError('Enter your PIN.');
      return;
    }
    setChecking(true);
    setError(null);
    try {
      const ok = await verifyPin(digits, settings.pinHash, settings.pinSalt);
      if (ok) {
        unlock();
      } else {
        setError('That PIN is not right. Try again.');
        setDigits('');
      }
    } catch {
      setError('Could not check the PIN on this device.');
    } finally {
      setChecking(false);
    }
  }

  async function biometricUnlock() {
    if (!settings.biometricCredentialId) return;
    setBioBusy(true);
    setError(null);
    try {
      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge: randomChallenge(),
          allowCredentials: [{ id: base64UrlToBuffer(settings.biometricCredentialId), type: 'public-key' }],
          userVerification: 'required',
          timeout: 60_000,
        },
      });
      if (assertion) unlock();
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === 'NotAllowedError')) {
        setError('Biometric unlock is not available right now. Use your PIN.');
      }
    } finally {
      setBioBusy(false);
    }
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (/^\d$/.test(event.key)) {
        setDigits((current) => (current.length < 8 ? current + event.key : current));
        setError(null);
      } else if (event.key === 'Backspace') {
        setDigits((current) => current.slice(0, -1));
      } else if (event.key === 'Enter') {
        void submit();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 py-8">
      <div className="w-full max-w-xs">
        <div className="flex flex-col items-center text-center">
          <Logo size={52} />
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight">Welcome back</h1>
          <p className="mt-1 text-sm text-muted">Enter your PIN to open your year.</p>
        </div>

        <div className="mt-7 flex justify-center gap-2" aria-label={`${digits.length} digits entered`}>
          {Array.from({ length: 8 }, (_, index) => (
            <span
              key={index}
              className={cn(
                'h-2.5 w-2.5 rounded-full transition',
                index < digits.length ? 'bg-accent' : 'bg-line',
                index >= 4 && index === 4 && 'ml-2',
              )}
            />
          ))}
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-2xl bg-bad/10 px-3 py-2 text-center text-xs font-semibold text-bad">
            {error}
          </p>
        )}

        <div className="mt-6 grid grid-cols-3 gap-2.5">
          {KEYS.map((key, index) =>
            key === '' ? (
              <span key={`empty-${index}`} />
            ) : (
              <button
                key={key}
                type="button"
                aria-label={key === 'del' ? 'Delete last digit' : key}
                onClick={() => {
                  if (key === 'del') {
                    setDigits((current) => current.slice(0, -1));
                    setError(null);
                  } else {
                    setDigits((current) => (current.length < 8 ? current + key : current));
                    setError(null);
                  }
                }}
                className="flex h-16 items-center justify-center rounded-2xl bg-surface text-2xl font-extrabold text-ink shadow-soft ring-1 ring-line/60 transition active:scale-95"
              >
                {key === 'del' ? <Icon name="undo" size={20} /> : key}
              </button>
            ),
          )}
        </div>

        <button
          type="button"
          onClick={() => void submit()}
          disabled={checking || digits.length < 4}
          className="mt-4 flex h-14 w-full items-center justify-center rounded-2xl bg-accent text-base font-extrabold text-accent-ink shadow-soft transition active:scale-[0.98] disabled:opacity-40"
        >
          {checking ? 'Checking…' : 'Unlock'}
        </button>

        {settings.biometricCredentialId && (
          <button
            type="button"
            onClick={() => void biometricUnlock()}
            disabled={bioBusy}
            className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold text-accent transition hover:bg-accent/10 disabled:opacity-50"
          >
            <Icon name="fingerprint" size={18} />
            {bioBusy ? 'Waiting for biometrics…' : 'Use biometrics'}
          </button>
        )}

        <p className="mt-6 text-center text-[11px] leading-relaxed text-muted">
          The PIN is a privacy screen for the app, not encryption of the database file. There is no server that can reset it.
        </p>
      </div>
    </div>
  );
}
