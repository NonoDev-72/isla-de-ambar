// Sala de espera: asientos, bots, modalidad, puntos y tiempo por decisión.
import type { CSSProperties } from 'react';
import { toast } from '../ui/toast.tsx';
import { openDialog } from '../ui/dialog.tsx';
import { Back } from './Back.tsx';
import { ModePicker, TargetPicker } from './Pickers.tsx';

/* eslint-disable @typescript-eslint/no-explicit-any */
const LIMITS: [number, string][] = [[45, '45 s'], [90, '90 s'], [180, '3 min'], [0, 'Sin límite']];

export function Lobby({ room, net, onLeave }: { room: any; net: any; onLeave: () => void }) {
  const host = room.you === room.host, link = `${location.origin}${location.pathname}?sala=${room.code}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); toast('Enlace copiado.'); }
    catch { openDialog('Enlace de la sala', () => <input value={link} readOnly onFocus={e => e.target.select()} />); }
  };
  const role = (s: any, i: number) => i === room.you ? 'tú' : s.kind === 'bot' ? (s.level === 'easy' ? 'bot fácil' : 'bot') : s.online ? (i === room.host ? 'anfitrión' : 'en la sala') : 'desconectado';
  return <>
    <Back onClick={onLeave} />
    <h2>Sala <span className="code">{room.code}</span></h2>
    <button onClick={copy}>Copiar enlace de invitación</button>
    <ul className="seats">
      {room.seats.map((s: any, i: number) => (
        <li key={i} style={{ '--c': `var(--p${s.color})` } as CSSProperties}>
          <b>{s.name}</b><span>{role(s, i)}</span>
          {host && i !== room.you && <button className="ghost small" aria-label={`Quitar a ${s.name}`} onClick={() => net.send({ t: 'remove', seat: i })}>Quitar</button>}
        </li>
      ))}
    </ul>
    {host && room.seats.length < 4 && <div className="acts"><button onClick={() => net.send({ t: 'addBot' })}>Añadir bot</button><button onClick={() => net.send({ t: 'addBot', level: 'easy' })}>Añadir bot fácil</button></div>}
    <ModePicker value={room.options.mode} set={mode => net.send({ t: 'options', mode })} disabled={!host} />
    <TargetPicker value={room.options.target} set={target => net.send({ t: 'options', target })} disabled={!host} />
    <fieldset className="pick" disabled={!host}>
      <legend>Tiempo por decisión</legend>
      {LIMITS.map(([n, t]) => <button key={n} type="button" aria-pressed={n === room.options.turnLimit} onClick={() => net.send({ t: 'options', turnLimit: n })}>{t}</button>)}
    </fieldset>
    {host
      ? <button className="primary" disabled={room.seats.length < 2} onClick={() => net.send({ t: 'start' })}>{room.seats.length < 2 ? 'Falta al menos un jugador' : 'Empezar partida'}</button>
      : <p className="note">{`Esperando a que ${room.seats[room.host].name} empiece la partida.`}</p>}
  </>;
}
