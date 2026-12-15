// Selectores de modalidad y de puntos para ganar, comunes al menú local y a la sala online.
import { MODES } from '../../../shared/modes/catalog.ts';
import { Icon } from '../ui/icons.tsx';

export const ModePicker = ({ value, set, disabled }: { value: string; set: (m: string) => void; disabled?: boolean }) => (
  <fieldset className="modes" disabled={disabled}>
    <legend>Modalidad</legend>
    {Object.entries(MODES).map(([k, m]) => (
      <button key={k} type="button" aria-pressed={k === value} onClick={() => set(k)}>
        <Icon name={k === 'tides' ? 'ship' : 'amber'} size="big" /><span><b>{m.name}</b><small>{m.text}</small></span>
      </button>
    ))}
  </fieldset>
);

export const TargetPicker = ({ value, set, disabled }: { value: number; set: (n: number) => void; disabled?: boolean }) => (
  <fieldset className="pick" disabled={disabled}>
    <legend>Puntos para ganar</legend>
    {[8, 10, 12, 15].map(n => <button key={n} type="button" aria-pressed={n === value} onClick={() => set(n)}>{n}</button>)}
  </fieldset>
);
