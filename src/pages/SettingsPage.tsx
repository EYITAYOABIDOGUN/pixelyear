import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import pkg from '../../package.json';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/Dialog';
import { Field, inputClass } from '../components/ui/Field';
import { Icon } from '../components/ui/Icon';
import { Logo } from '../components/ui/Logo';
import { Segmented } from '../components/ui/Segmented';
import { Sheet } from '../components/ui/Sheet';
import { Switch } from '../components/ui/Switch';
import { db } from '../db/db';
import { updateSettings } from '../db/settings.repo';
import { useActiveLogs } from '../hooks/useLogs';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import { markUnlocked, requestLock } from '../hooks/useLock';
import {
  getNotificationPermission,
  isNativeApp,
  requestNotificationPermission,
  showTestReminder,
} from '../hooks/useReminder';
import { syncNativeReminder } from '../native/notifications';
import { useSettings } from '../hooks/useSettings';
import type { Settings, ThemeMode } from '../types/models';
import {
  bufferToBase64Url,
  createPinDigest,
  isValidPin,
  platformAuthenticatorAvailable,
  randomChallenge,
  webAuthnSupported,
  verifyPin,
} from '../utils/crypto';
import { formatBytes } from '../utils/format';
import { ACCENT_PRESETS, readableInk } from '../utils/palette';

const themeOptions: Array<{ value: ThemeMode; label: string }> = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

export function SettingsPage() {
  const settings = useSettings();
  const logs = useActiveLogs();
  const entryCount = useLiveQuery(() => db.entries.count(), []);
  const logCount = useLiveQuery(() => db.logs.count(), []);
  const install = useInstallPrompt();
  const native = isNativeApp();
  const [storageUsage, setStorageUsage] = useState<string | null>(null);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [bioAvailable, setBioAvailable] = useState(false);
  const [pinMode, setPinMode] = useState<'set' | 'change' | null>(null);
  const [confirmRemovePin, setConfirmRemovePin] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    navigator.storage?.estimate?.().then((estimate) => {
      if (active && typeof estimate.usage === 'number') setStorageUsage(formatBytes(estimate.usage));
    }).catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    void platformAuthenticatorAvailable().then(setBioAvailable);
  }, []);

  useEffect(() => {
    let active = true;
    void getNotificationPermission().then((value) => {
      if (active) setPermission(value);
    });
    return () => {
      active = false;
    };
  }, []);

  const theme = settings?.theme ?? 'system';
  const accent = settings?.accent ?? '#6E63EF';
  const weekStartsOn = settings?.weekStartsOn ?? 1;
  const remindersEnabled = settings?.remindersEnabled ?? false;
  const reminderTime = settings?.reminderTime ?? '20:00';

  async function toggleReminders(next: boolean) {
    setError(null);
    setNotice(null);
    if (!next) {
      await updateSettings({ remindersEnabled: false });
      if (native) await syncNativeReminder(false, reminderTime, logs?.length ?? 0);
      return;
    }
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result !== 'granted') {
      setError(
        result === 'denied'
          ? native
            ? 'Notifications are blocked for PixelYear. Allow them in Android Settings, then try again.'
            : 'Notifications are blocked for this site. Allow them in your browser settings, then try again.'
          : 'Notification permission was not granted.',
      );
      return;
    }
    await updateSettings({ remindersEnabled: true });

    if (native) {
      const status = await syncNativeReminder(true, reminderTime, logs?.length ?? 0);
      if (!status.scheduled) {
        setError(status.warning ?? 'Could not schedule the reminder.');
        return;
      }
      setNotice(
        status.exact
          ? 'Daily reminder scheduled. It fires even when PixelYear is closed.'
          : 'Daily reminder scheduled. Android may delay it slightly because exact alarms are off.',
      );
      return;
    }

    setNotice('Daily reminder switched on. It fires while PixelYear is open.');
  }

  async function testReminder() {
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result !== 'granted') {
      setError('Allow notifications first.');
      return;
    }
    const shown = await showTestReminder(logs?.length ?? 0);
    setNotice(
      shown
        ? 'Test notification sent.'
        : native
          ? 'Android did not show the notification. Check notification permissions.'
          : 'The browser did not show the notification.',
    );
  }

  async function enableBiometrics() {
    setBusy('bio');
    setError(null);
    setNotice(null);
    try {
      if (!webAuthnSupported()) throw new Error('Biometrics need HTTPS (or localhost) and a compatible device.');
      const credential = (await navigator.credentials.create({
        publicKey: {
          challenge: randomChallenge(),
          rp: { name: 'PixelYear', id: window.location.hostname },
          user: {
            id: new TextEncoder().encode('pixelyear-owner'),
            name: 'pixelyear',
            displayName: 'PixelYear owner',
          },
          pubKeyCredParams: [
            { alg: -7, type: 'public-key' },
            { alg: -257, type: 'public-key' },
          ],
          authenticatorSelection: {
            authenticatorAttachment: 'platform',
            userVerification: 'required',
            residentKey: 'preferred',
          },
          timeout: 60_000,
          attestation: 'none',
        },
      })) as PublicKeyCredential | null;
      if (!credential) throw new Error('No biometric credential was created.');
      await updateSettings({ biometricCredentialId: bufferToBase64Url(credential.rawId) });
      markUnlocked();
      setNotice('Biometric unlock is ready. Keep your PIN as the fallback.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not set up biometrics on this device.');
    } finally {
      setBusy(null);
    }
  }

  async function disableBiometrics() {
    await updateSettings({ biometricCredentialId: undefined });
    setNotice('Biometric unlock turned off. Your PIN still works.');
  }

  async function removePin() {
    setBusy('pin');
    try {
      await updateSettings({ pinHash: undefined, pinSalt: undefined, biometricCredentialId: undefined });
      markUnlocked();
      setConfirmRemovePin(false);
      setNotice('PIN lock removed. The app opens directly again.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <PageHeader title="Settings" subtitle="Quiet controls for your own year." />

      {error && (
        <p role="alert" className="mb-4 rounded-2xl bg-bad/10 px-4 py-3 text-sm font-semibold text-bad">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mb-4 rounded-2xl bg-good/10 px-4 py-3 text-sm font-semibold text-good">
          {notice}
        </p>
      )}

      <div className="space-y-4">
        <Card title="Appearance" description="One palette across every screen.">
          <div>
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wide text-muted">Theme</p>
            <Segmented
              label="Theme"
              options={themeOptions}
              value={theme}
              onChange={(value) => void updateSettings({ theme: value })}
              className="w-full"
            />
          </div>

          <div className="mt-5">
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wide text-muted">Accent</p>
            <div className="flex flex-wrap items-center gap-2.5">
              {ACCENT_PRESETS.map((preset) => {
                const active = accent.toLowerCase() === preset.value.toLowerCase();
                return (
                  <button
                    key={preset.value}
                    type="button"
                    aria-label={`${preset.name} accent`}
                    aria-pressed={active}
                    onClick={() => void updateSettings({ accent: preset.value })}
                    className="flex h-11 w-11 items-center justify-center rounded-full transition active:scale-95"
                    style={{
                      backgroundColor: preset.value,
                      color: readableInk(preset.value),
                      boxShadow: active ? `0 0 0 2px rgb(var(--surface)), 0 0 0 4px ${preset.value}` : undefined,
                    }}
                  >
                    {active && <Icon name="check" size={16} />}
                  </button>
                );
              })}
              <label className="flex h-11 cursor-pointer items-center gap-2 rounded-full border border-line px-3 text-xs font-bold text-muted transition hover:text-ink">
                <input
                  type="color"
                  value={accent}
                  onChange={(event) => void updateSettings({ accent: event.target.value })}
                  className="h-6 w-6 cursor-pointer appearance-none rounded-full border-0 bg-transparent p-0"
                  aria-label="Custom accent colour"
                />
                Custom
              </label>
            </div>
          </div>
        </Card>

        <Card title="Calendar & defaults" description="Used by the calendar layout, weekly patterns and quick add.">
          <Segmented
            label="Week starts on"
            options={[
              { value: 0, label: 'Sunday' },
              { value: 1, label: 'Monday' },
            ]}
            value={weekStartsOn}
            onChange={(value) => void updateSettings({ weekStartsOn: value === 0 ? 0 : 1 })}
            className="w-full"
          />

          <div className="mt-4">
            <Field label="Default log" hint="Quick-add falls back to the log you used last, then this one.">
              <select
                value={settings?.defaultLogId ?? ''}
                onChange={(event) => void updateSettings({ defaultLogId: event.target.value || undefined })}
                className={inputClass}
              >
                <option value="">Most recently used</option>
                {(logs ?? []).map((log) => (
                  <option key={log.id} value={log.id}>
                    {log.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </Card>

        <Card title="Daily reminder" description="A gentle nudge, not an alarm clock.">
          <Switch
            checked={remindersEnabled}
            onChange={(value) => void toggleReminders(value)}
            label="Remind me to log"
            description={
              permission === 'granted'
                ? native
                  ? 'Android notification permission is allowed.'
                  : 'Notification permission is allowed.'
                : native
                  ? 'Android will ask for notification permission.'
                  : 'The browser will ask for notification permission.'
            }
          />

          <div className="mt-3 flex items-end gap-2">
            <Field label="Reminder time" className="flex-1">
              <input
                type="time"
                value={reminderTime}
                onChange={(event) => void updateSettings({ reminderTime: event.target.value || '20:00' })}
                className={inputClass}
              />
            </Field>
            <Button variant="secondary" className="mb-0.5" onClick={() => void testReminder()}>
              <Icon name="bell" size={15} />
              Test
            </Button>
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-2xl bg-warn/10 px-3 py-2.5 text-[11px] leading-relaxed">
            <span className="mt-0.5 shrink-0 text-warn">
              <Icon name="info" size={14} />
            </span>
            <p>
              {native
                ? 'Scheduled with Android’s local notification service, so it fires even when PixelYear is closed. Android may delay it if exact alarms are off or battery saver is aggressive.'
                : 'Because PixelYear has no server, the reminder can only fire while the app or installed PWA is open. Android may delay it, and iOS PWAs are more restrictive. It is a nudge when you visit, not a guaranteed alarm.'}
            </p>
          </div>
        </Card>

        <Card title="Privacy lock" description="A PIN privacy screen. Not encryption of the underlying database.">
          {!settings?.pinHash ? (
            <Button onClick={() => setPinMode('set')}>
              <Icon name="lock" size={16} />
              Set a PIN
            </Button>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-2xl bg-good/10 px-3 py-2.5 text-xs font-semibold text-good">
                <Icon name="shield" size={15} />
                PIN lock is on.
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => setPinMode('change')}>
                  Change PIN
                </Button>
                <Button variant="secondary" onClick={requestLock}>
                  <Icon name="lock" size={15} />
                  Lock now
                </Button>
                <Button variant="danger" onClick={() => setConfirmRemovePin(true)}>
                  Remove PIN
                </Button>
              </div>
            </div>
          )}

          <div className="mt-4 border-t border-line/60 pt-4">
            {settings?.biometricCredentialId ? (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold">Biometric unlock is on</p>
                  <p className="text-xs text-muted">Use your fingerprint or face on this device.</p>
                </div>
                <Button variant="secondary" onClick={() => void disableBiometrics()}>
                  Turn off
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold">Biometric unlock</p>
                  <p className="text-xs text-muted">
                    {bioAvailable
                      ? 'Available on this device. Requires a PIN fallback.'
                      : 'Not available here. Needs HTTPS/localhost and a compatible phone or laptop.'}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  onClick={() => void enableBiometrics()}
                  disabled={!settings?.pinHash || !bioAvailable || busy === 'bio'}
                >
                  <Icon name="fingerprint" size={16} />
                  {busy === 'bio' ? 'Setting up…' : 'Enable'}
                </Button>
              </div>
            )}
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-2xl bg-raised/70 px-3 py-2.5 text-[11px] leading-relaxed text-muted">
            <span className="mt-0.5 shrink-0">
              <Icon name="info" size={14} />
            </span>
            <p>
              The PIN keeps a casual viewer out of the app; it does not encrypt IndexedDB. Biometrics use WebAuthn on this
              device and are unavailable on insecure connections. Neither can be recovered by us — there is no account.
            </p>
          </div>
        </Card>

        {!native && (
          <Card title="Install as an app" description="PixelYear works offline once installed.">
            {install.installed ? (
              <div className="flex items-center gap-2 rounded-2xl bg-good/10 px-3 py-2.5 text-xs font-semibold text-good">
                <Icon name="smartphone" size={15} />
                Installed. It will open from your home screen, even offline.
              </div>
            ) : install.canInstall ? (
              <Button fullWidth onClick={() => void install.install()}>
                <Icon name="download" size={16} />
                Install PixelYear
              </Button>
            ) : install.isIOS ? (
              <p className="rounded-2xl bg-raised/70 px-3 py-2.5 text-xs leading-relaxed text-muted">
                On iPhone/iPad: open the Share menu in Safari, then choose <strong>Add to Home Screen</strong>. Offline caching
                starts after the first successful load.
              </p>
            ) : (
              <p className="rounded-2xl bg-raised/70 px-3 py-2.5 text-xs leading-relaxed text-muted">
                If the install button has not appeared, open your browser menu and choose <strong>Install app</strong> or
                <strong> Add to Home screen</strong>. The option appears after the app has loaded once over HTTPS (or localhost).
              </p>
            )}
          </Card>
        )}

        <Card
          title="Your data"
          description={native ? 'Everything lives in this app, on this device.' : 'Everything lives in this browser, on this device.'}
        >
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-2xl bg-raised/70 px-3 py-2.5">
              <dt className="text-[10px] font-extrabold uppercase tracking-wide text-muted">Logs</dt>
              <dd className="mt-0.5 text-lg font-extrabold tabular-nums">{logCount ?? '—'}</dd>
            </div>
            <div className="rounded-2xl bg-raised/70 px-3 py-2.5">
              <dt className="text-[10px] font-extrabold uppercase tracking-wide text-muted">Entries</dt>
              <dd className="mt-0.5 text-lg font-extrabold tabular-nums">{entryCount ?? '—'}</dd>
            </div>
            <div className="rounded-2xl bg-raised/70 px-3 py-2.5">
              <dt className="text-[10px] font-extrabold uppercase tracking-wide text-muted">Storage</dt>
              <dd className="mt-0.5 text-lg font-extrabold tabular-nums">{storageUsage ?? '—'}</dd>
            </div>
            <div className="rounded-2xl bg-raised/70 px-3 py-2.5">
              <dt className="text-[10px] font-extrabold uppercase tracking-wide text-muted">Backup</dt>
              <dd className="mt-0.5 text-lg font-extrabold">JSON</dd>
            </div>
          </dl>

          <div className="mt-3 flex items-start gap-2 rounded-2xl bg-warn/10 px-3 py-2.5 text-[11px] leading-relaxed text-ink">
            <span className="mt-0.5 text-warn">
              <Icon name="warning" size={14} />
            </span>
            <p>
              {native
                ? 'Uninstalling PixelYear or clearing its app storage will erase your year. Export a JSON backup now and again after big logging sessions. It is the only copy that can survive a new phone.'
                : 'Clearing this site’s data in your browser will erase your year. Export a JSON backup now and again after big logging sessions. It is the only copy that can survive a browser reset or a new phone.'}
            </p>
          </div>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <Link to="/backup" className="flex-1">
              <Button fullWidth>
                <Icon name="database" size={16} />
                Backup & export
              </Button>
            </Link>
            <Button variant="secondary" onClick={() => void updateSettings({ onboarded: false })} className="flex-1">
              <Icon name="refresh" size={15} />
              Replay welcome
            </Button>
          </div>
        </Card>

        <Card title="About">
          <div className="flex items-center gap-3">
            <Logo size={44} />
            <div>
              <p className="text-sm font-extrabold">PixelYear</p>
              <p className="text-xs text-muted">Offline-first · Private by design</p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between rounded-2xl bg-raised/70 px-3 py-2.5 text-xs">
            <span className="font-extrabold uppercase tracking-wide text-muted">App version</span>
            <span className="font-extrabold tabular-nums">{pkg.version}</span>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            No accounts, no servers, no analytics and no tracking. Your year is stored in IndexedDB on this device and never
            leaves it unless you export it. Made for one person: you.
          </p>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            {native
              ? 'Reminders run through Android and may be delayed by battery settings. Biometrics depend on this device’s WebView support. All core logging, charts, search and exports work fully offline.'
              : 'Reminders and biometrics are best-effort browser features. All core logging, charts, search and exports work fully offline.'}
          </p>
        </Card>
      </div>

      {pinMode && (
        <PinSheet
          mode={pinMode}
          settings={settings}
          onClose={() => setPinMode(null)}
          onSaved={(message) => {
            setPinMode(null);
            setNotice(message);
          }}
        />
      )}

      {confirmRemovePin && (
        <ConfirmDialog
          title="Remove PIN lock?"
          description="The app will open without a PIN and biometric unlock will be turned off. Your entries are not deleted."
          confirmLabel="Remove PIN"
          destructive
          busy={busy === 'pin'}
          onConfirm={() => void removePin()}
          onClose={() => setConfirmRemovePin(false)}
        />
      )}
    </div>
  );
}

interface PinSheetProps {
  mode: 'set' | 'change';
  settings: Settings | undefined;
  onClose: () => void;
  onSaved: (message: string) => void;
}

function PinSheet({ mode, settings, onClose, onSaved }: PinSheetProps) {
  const [current, setCurrent] = useState('');
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setError(null);
    if (!isValidPin(pin)) {
      setError('Use 4 to 8 digits.');
      return;
    }
    if (pin !== confirm) {
      setError('The two PINs do not match.');
      return;
    }
    if (mode === 'change' && settings?.pinHash && settings.pinSalt) {
      const ok = await verifyPin(current, settings.pinHash, settings.pinSalt);
      if (!ok) {
        setError('Your current PIN is not right.');
        return;
      }
    }
    setBusy(true);
    try {
      const digest = await createPinDigest(pin);
      await updateSettings({ pinHash: digest.hash, pinSalt: digest.salt });
      markUnlocked();
      onSaved(mode === 'set' ? 'PIN lock is on. Keep it somewhere safe.' : 'PIN changed.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save the PIN.');
      setBusy(false);
    }
  }

  return (
    <Sheet title={mode === 'set' ? 'Set a PIN' : 'Change PIN'} subtitle="4 to 8 digits. There is no server reset." onClose={onClose}>
      <div className="space-y-4">
        {mode === 'change' && (
          <Field label="Current PIN">
            <input
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              value={current}
              onChange={(event) => setCurrent(event.target.value.replace(/\D/g, '').slice(0, 8))}
              className={inputClass}
            />
          </Field>
        )}
        <Field label="New PIN" hint="Digits only. Avoid a birthday or a repeated pattern.">
          <input
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 8))}
            className={inputClass}
          />
        </Field>
        <Field label="Confirm new PIN">
          <input
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value.replace(/\D/g, '').slice(0, 8))}
            className={inputClass}
          />
        </Field>
        {error && <p role="alert" className="text-sm font-semibold text-bad">{error}</p>}
        <Button fullWidth size="lg" onClick={() => void save()} disabled={busy}>
          {busy ? 'Saving…' : mode === 'set' ? 'Turn on PIN lock' : 'Save new PIN'}
        </Button>
        <p className="text-center text-[11px] leading-relaxed text-muted">
          The PIN is stored as a PBKDF2 hash, never as plain text. It protects the screen, not the raw database.
        </p>
      </div>
    </Sheet>
  );
}
