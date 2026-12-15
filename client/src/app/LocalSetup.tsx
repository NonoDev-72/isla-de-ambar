// Ajustes de una partida en este dispositivo: quién juega, modalidad y puntos.
import { useState } from 'react';
import type { CSSProperties } from 'react';
import { MODES } from '../../../shared/modes/catalog.ts';
import { COLOR_NAMES, myName, keepName } from './context.ts';
import { go } from './router.ts';
import { ModePicker, TargetPicker } from './Pickers.tsx';
import { Back } from './Back.tsx';

type Kind = 'human' | 'normal' | 'easy' | 'off';
const KINDS: [Kind, string][] = [['human', 'Persona'], ['normal', 'Bot normal'], ['easy', 'Bot fácil']];

export function LocalSetup() {
  const [seats, setSeats] = useState<{ name: string; kind: Kind }[]>(() => [{ name: myName() || 'Tú', kind: 'human' }, { name: 'Nerea', kind: 'normal' }, { name: 'Bruno', kind: 'normal' }, { name: 'Salma', kind: 'off' }]);
  const [mode, setMode] = useState(() => { const m = localStorage.getItem('ambar.modo'); return m && MODES[m] ? m : 'amber'; });
  const [target, setTarget] = useState(MODES[mode].target);
  const edit = (i: number, patch: Partial<{ name: string; kind: Kind }>) => setSeats(l => l.map((s, k) => k === i ? { ...s, ...patch } : s));
  const people = seats.filter(s => s.kind === 'human').length;
  const start = () => {
    if (seats[0].kind === 'human' && seats[0].name !== 'Tú') keepName(seats[0].name);
    go.playLocal({ mode, target, seats: seats.flatMap((s, color) => s.kind === 'off' ? [] : [{ name: s.name.trim() || COLOR_NAMES[color], kind: s.kind === 'human' ? 'human' : 'bot', level: s.kind === 'easy' ? 'easy' : 'normal', color }]) });
  };
  return <>
    <Back onClick={go.home} />
    <h2>En este dispositivo</h2>
    <ModePicker value={mode} set={m => { setMode(m); setTarget(MODES[m].target); localStorage.setItem('ambar.modo', m); }} />
    <ul className="seats">
      {seats.map((s, i) => (
        <li key={i} className={s.kind === 'off' ? 'off' : undefined} style={{ '--c': `var(--p${i})` } as CSSProperties}>
          <input value={s.name} maxLength={16} disabled={s.kind === 'off'} aria-label={`Nombre, color ${COLOR_NAMES[i].toLowerCase()}`} onChange={e => edit(i, { name: e.target.value })} />
          <select value={s.kind} aria-label={`Quién juega con el color ${COLOR_NAMES[i].toLowerCase()}`} onChange={e => edit(i, { kind: e.target.value as Kind })}>
            {[...KINDS, ...(i > 1 ? [['off', 'Vacío'] as [Kind, string]] : [])].map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </li>
      ))}
    </ul>
    <TargetPicker value={target} set={setTarget} />
    {people > 1 && <p className="note">Al cambiar de persona se tapa la mano para pasar el dispositivo.</p>}
    <button className="primary" onClick={start}>Empezar partida</button>
  </>;
}
