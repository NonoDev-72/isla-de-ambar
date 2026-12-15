// Ventanas modales sobre <dialog>. `openDialog` las abre desde cualquier sitio; <DialogHost/> las pinta.
import { useEffect, useRef, type ReactNode } from 'react';
import { createStore } from './store.ts';

export interface DialogOptions { closable?: boolean; cls?: string; onclose?: () => void }
export interface DialogHandle { close: () => void }
type Build = (close: () => void) => ReactNode;
interface Entry { id: number; title: string; build: Build; opts: DialogOptions }

const store = createStore<Entry[]>([]);
let next = 0;

/** Abre un diálogo. `build(cerrar)` devuelve su contenido. */
export function openDialog(title: string, build: Build, opts: DialogOptions = {}): DialogHandle {
  const entry = { id: ++next, title, build, opts };
  const close = () => {
    if (!store.get().includes(entry)) return;
    store.set(l => l.filter(x => x !== entry));
    opts.onclose?.();
  };
  store.set(l => [...l, entry]);
  return { close };
}

function Modal({ entry, close }: { entry: Entry; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { title, build, opts } = entry, closable = opts.closable ?? true;
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} className={opts.cls || undefined} aria-label={title}
      onCancel={e => { e.preventDefault(); if (closable) close(); }}
      onClick={e => { if (closable && e.target === ref.current) close(); }}>
      <header><h2>{title}</h2>{closable && <button className="ghost small" onClick={close}>Cerrar</button>}</header>
      <div className="body">{build(close)}</div>
    </dialog>
  );
}

export function DialogHost() {
  const list = store.use();
  return <>{list.map(e => <Modal key={e.id} entry={e} close={() => { store.set(l => l.filter(x => x !== e)); e.opts.onclose?.(); }} />)}</>;
}
