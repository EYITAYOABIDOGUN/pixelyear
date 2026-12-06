const UNLOCK_KEY = 'pixelyear:unlocked';
export const LOCK_EVENT = 'pixelyear:lock-request';

export function markUnlocked(): void {
  try {
    sessionStorage.setItem(UNLOCK_KEY, '1');
  } catch {
    // Session storage is optional; the lock still opens for this render.
  }
}

export function clearUnlock(): void {
  try {
    sessionStorage.removeItem(UNLOCK_KEY);
  } catch {
    // Ignore private-mode storage failures.
  }
}

export function isUnlocked(): boolean {
  try {
    return sessionStorage.getItem(UNLOCK_KEY) === '1';
  } catch {
    return false;
  }
}

/** Ask the app shell to show the lock screen immediately. */
export function requestLock(): void {
  clearUnlock();
  window.dispatchEvent(new Event(LOCK_EVENT));
}
