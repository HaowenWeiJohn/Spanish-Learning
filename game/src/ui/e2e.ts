/** Test-only markers so end-to-end tests can find the right answers. Never rendered in normal builds. */
export const E2E = import.meta.env.VITE_E2E === '1';

export function correctMarker(correct: boolean): { 'data-correct'?: string } {
  return E2E ? { 'data-correct': String(correct) } : {};
}

export function orderMarker(order: number): { 'data-order'?: string } {
  return E2E ? { 'data-order': String(order) } : {};
}
