const LAST_LOG_KEY = 'pixelyear:last-log';

export function readLastLogId(): string | null {
  try {
    return localStorage.getItem(LAST_LOG_KEY);
  } catch {
    return null;
  }
}

export function rememberLastLog(id: string): void {
  try {
    localStorage.setItem(LAST_LOG_KEY, id);
  } catch {
    // Storage can be unavailable in private mode; selection just won't persist.
  }
}
