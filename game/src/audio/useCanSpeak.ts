import { useSyncExternalStore } from 'react';
import { canSpeak, onVoicesChanged } from './speak';

/** Whether a Spanish voice is available, updated when the browser finishes loading voices. */
export function useCanSpeak(): boolean {
  return useSyncExternalStore(onVoicesChanged, canSpeak, () => false);
}
