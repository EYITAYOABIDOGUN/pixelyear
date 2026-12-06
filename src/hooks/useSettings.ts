import { useLiveQuery } from 'dexie-react-hooks';
import { getSettings } from '../db/settings.repo';
import type { Settings } from '../types/models';

export function useSettings(): Settings | undefined {
  return useLiveQuery(() => getSettings(), []);
}
