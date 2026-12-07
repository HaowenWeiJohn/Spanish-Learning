import { useSyncExternalStore } from 'react';

export type Route =
  | { name: 'map' }
  | { name: 'region'; id: string }
  | { name: 'unit'; id: string }
  | { name: 'garden' }
  | { name: 'settings' };

export function parseRoute(hash: string): Route {
  const [screen, id] = hash.replace(/^#\/?/, '').split('/');
  switch (screen) {
    case 'region':
      return id ? { name: 'region', id } : { name: 'map' };
    case 'unit':
      return id ? { name: 'unit', id } : { name: 'map' };
    case 'garden':
      return { name: 'garden' };
    case 'settings':
      return { name: 'settings' };
    default:
      return { name: 'map' };
  }
}

export const href = {
  map: () => '#/map',
  region: (id: string) => `#/region/${id}`,
  unit: (id: string) => `#/unit/${id}`,
  garden: () => '#/garden',
  settings: () => '#/settings',
};

export function go(hash: string): void {
  window.location.hash = hash;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  return parseRoute(hash);
}
