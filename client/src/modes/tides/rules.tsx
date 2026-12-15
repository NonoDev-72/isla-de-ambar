// Reglas y tabla de costes de Mareas y Corsarios.
import { BUILD, ORDER_POINTS, BOARD_TARGET, HEAVY } from '../../../../shared/modes/tides/constants.ts';
import { Icon } from '../../ui/icons.tsx';
import { Chips } from '../../ui/Chip.tsx';
import { openDialog } from '../../ui/dialog.tsx';
import { EFFECT } from './text.ts';

export const buildTable = () => (
  <div className="costs">
    {Object.entries(BUILD).map(([k, b]) => (
      <div className="cost" key={k}><Icon name={k} size="big" /><div><b>{b.name}</b><small>{`${b.points ? `${b.points} ${b.points > 1 ? 'puntos' : 'punto'} · ` : ''}${EFFECT[k]} · máximo ${b.max}`}</small></div><Chips bag={b.cost} /></div>
    ))}
  </div>
);

export function showTidesRules(target = 15) {
  openDialog('Cómo se juega · Mareas y Corsarios', () => (
    <div className="rules">
      <p>{`Sois navegantes en un archipiélago cubierto de niebla. Gana quien reúna ${target} puntos durante su turno.`}</p>
      <h3>Empezar</h3><p>Cada cual funda un refugio y bota un barco a su lado. Después, en orden inverso, funda otro refugio, que da 1 recurso de su casilla.</p>
      <h3>Tu turno</h3>
      <ol>
        <li><b>Tira los dos dados.</b> El claro activa las casillas con ese número para todo el mundo. Si a ti no te dan nada, pescas 1 recurso a tu elección, salvo ámbar.</li>
        <li><b>Mira el viento.</b> Con 1 o 2 en el dado ámbar, navegan los corsarios. Con 3 o 4 baja la marea. Con 5 o 6 sube.</li>
        <li><b>Actúa.</b> Navega, construye, comercia, entrega y aborda en el orden que quieras.</li>
      </ol>
      <h3>La marea</h3><p>Los barcos avanzan 2 casillas en bajamar, 3 en media marea y 4 en pleamar. Los corsarios cortan el paso.</p>
      <h3>Construcciones</h3><p>Cada una ocupa una casilla entera. Hacienda, lonja, astillero y atalaya sustituyen a un refugio.</p>{buildTable()}
      <h3>Explorar</h3><p>Al terminar junto a una casilla con niebla, la descubres y ganas 1 de su recurso. Un barco junto a tierra te permite fundar allí.</p>
      <h3>Encargos</h3><p>{`Cada puerto pide una carga. Con un barco al lado, entrégala de tu mano y gana ${ORDER_POINTS} puntos.`}</p>
      <h3>Corsarios</h3><p>{`Avanzan 2 casillas hacia quien más recursos lleva. Si lo alcanzan, roban 1 recurso al azar, o 2 si tiene más de ${HEAVY}, y lo guardan en su bodega.`}</p>
      <p>{`Para abordar, pon un barco a su lado y paga 1 de grano. Dado, más 1 por cada barco tuyo que lo rodee, más 1 si tienes una atalaya: con ${BOARD_TARGET} o más ganas 1 punto, 1 de ámbar y su botín.`}</p>
    </div>
  ), { cls: 'wide' });
}
