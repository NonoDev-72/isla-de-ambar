// Entrar en una sala por código o crear una nueva.
import { useEffect, useRef, useState } from 'react';
import { myName, keepName } from './context.ts';
import { go } from './router.ts';
import { Back } from './Back.tsx';

export function OnlineMenu({ code }: { code: string }) {
  const [name, setName] = useState(myName), [room, setRoom] = useState(code);
  const nameBox = useRef<HTMLInputElement>(null), roomBox = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!name) nameBox.current?.focus(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const enter = (msg: { t: string; code?: string }) => { keepName(name); go.connect({ ...msg, name }); };
  return <>
    <Back onClick={go.home} />
    <h2>{code ? `Entrar en la sala ${code}` : 'Jugar online'}</h2>
    <label htmlFor="name">Tu nombre</label>
    <input ref={nameBox} id="name" value={name} maxLength={16} placeholder="Tu nombre" autoComplete="nickname" onChange={e => setName(e.target.value)} />
    <form className="join" onSubmit={e => { e.preventDefault(); if (room.trim()) enter({ t: 'join', code: room }); else roomBox.current?.focus(); }}>
      <label htmlFor="code">Código de sala</label>
      <div>
        <input ref={roomBox} className="code" id="code" value={room} maxLength={5} placeholder="ABCDE" autoComplete="off" autoCapitalize="characters" onChange={e => setRoom(e.target.value)} />
        <button className={code ? 'primary' : undefined}>Entrar</button>
      </div>
    </form>
    {!code && <button className="primary" onClick={() => enter({ t: 'create' })}>Crear una sala nueva</button>}
    <p className="note">Tu nombre y tus mensajes los ve el resto de la sala y no se guardan en el servidor. <a href="/privacidad" target="_blank" rel="noopener">Privacidad</a></p>
  </>;
}
