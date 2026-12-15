// Avisos breves en la parte alta de la pantalla.
import { createStore } from './store.ts';

interface Toast { id: number; text: string; kind: string }
const store = createStore<Toast[]>([]);
let next = 0;

export function toast(text: string, kind = '') {
  const t = { id: ++next, text, kind };
  store.set(l => [...l.slice(-2), t]);
  setTimeout(() => store.set(l => l.filter(x => x !== t)), 3800);
}

export function Toasts() {
  const list = store.use();
  return <div id="toasts" role="status" aria-live="polite">{list.map(t => <div key={t.id} className={`toast${t.kind ? ' ' + t.kind : ''}`}>{t.text}</div>)}</div>;
}
