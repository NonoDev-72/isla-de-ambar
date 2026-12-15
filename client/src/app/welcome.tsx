// Tres ideas para la primera partida. Solo se enseña una vez por modalidad.
import { Icon } from '../ui/icons.tsx';
import { openDialog } from '../ui/dialog.tsx';
import { variantFor } from '../modes/index.ts';

const Step = ({ ic, title, text }: { ic: string; title: string; text: string }) => <li><Icon name={ic} size="huge" /><div><b>{title}</b><p>{text}</p></div></li>;

export function welcome({ target, mode }: { target: number; mode: string }) {
  const seen = `ambar.visto${mode === 'tides' ? '.mar' : ''}`;
  if (localStorage.getItem(seen)) return;
  localStorage.setItem(seen, '1');
  const sea = mode === 'tides';
  openDialog('Tu primera partida', close => (
    <div className="welcome">
      <ul>
        {sea ? <Step ic="refuge" title="Funda y recoge" text="Cada construcción ocupa una casilla y da su recurso cuando sale su número." />
          : <Step ic="settlement" title="Funda donde haya buenos números" text="Cada casilla da recursos cuando los dados suman su número." />}
        {sea ? <Step ic="ship" title="Sal a navegar" text={`Descubre islas, entrega encargos y aborda corsarios. Gana quien llegue a ${target}.`} />
          : <Step ic="road" title="Construye con lo que recojas" text={`Poblados, villas, faros y ofrendas dan puntos. Gana quien llegue a ${target}.`} />}
        <Step ic="bulb" title="Pide ayuda cuando quieras" text="Arriba verás qué te toca. El signo ? explica cada acción y la pista te propone una jugada." />
      </ul>
      <div className="acts"><button className="primary" onClick={close}>Empezar</button><button onClick={() => variantFor(mode).showRules({ target, mode })}>Leer las reglas</button></div>
    </div>
  ));
}
