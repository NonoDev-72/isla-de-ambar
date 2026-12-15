// Almacén mínimo observable para el estado que comparten varios componentes (avisos, diálogos, pantalla).
import { useSyncExternalStore } from 'react';

export function createStore<T>(initial: T) {
  let state = initial;
  const subs = new Set<() => void>();
  const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
  return {
    get: () => state,
    set(next: T | ((s: T) => T)) {
      state = typeof next === 'function' ? (next as (s: T) => T)(state) : next;
      subs.forEach(f => f());
    },
    /** Hook: el componente se vuelve a pintar cuando cambia el estado. */
    use: () => useSyncExternalStore(subscribe, () => state),
  };
}
