// Reglas y tabla de costes de Isla de Ámbar.
import { MODES } from '../../../../shared/modes/catalog.ts';
import { TERRAIN_RES } from '../../../../shared/core/resources.ts';
import { costs, CARDS, OFFERING_COST, PIECES, ROUTE_MIN } from '../../../../shared/modes/island/constants.ts';
import type { Cost } from '../../../../shared/core/types.ts';
import { Icon } from '../../ui/icons.tsx';
import { Chip, Chips } from '../../ui/Chip.tsx';
import { openDialog } from '../../ui/dialog.tsx';
import { terrainName } from '../terrain.ts';

const ROWS = [
  ['road', 'Camino', 'Une tus poblados y abre paso'],
  ['settlement', 'Poblado', '1 punto · 1 recurso por casilla'],
  ['city', 'Villa', '2 puntos · 2 recursos por casilla'],
  ['lighthouse', 'Faro', '2 puntos · solo en la costa · banco a 3:1 y sin Encapuchado en sus casillas'],
  ['card', 'Expedición', 'Roba una carta'],
];

export const costTable = (target?: number | null) => (
  <div className="costs">
    {ROWS.map(([k, name, text]) => <div className="cost" key={k}><Icon name={k} size="big" /><div><b>{name}</b><small>{text}</small></div><Chips bag={(costs() as Record<string, Cost>)[k]} /></div>)}
    <div className="cost"><Icon name="offering" size="big" /><div><b>Ofrenda</b><small>1 punto · hasta 3 por partida</small></div><span className="chips">{OFFERING_COST.map(n => <Chip key={n} res="amber" n={n} />)}</span></div>
    {target && <p className="note">{`Gana quien llegue a ${target} puntos en su turno.`}</p>}
  </div>
);

export function showRules(target = 12, mode = 'amber') {
  openDialog(`Cómo se juega · ${MODES[mode].name}`, () => (
    <div className="rules">
      <p>{`Sois familias recién llegadas a una isla con una laguna en el centro. Gana la primera que reúna ${target} puntos de prestigio durante su turno.`}</p>
      <h3>Empezar</h3>
      <p>Por turnos, cada familia funda un poblado con un camino; después, en orden inverso, otro más. El segundo poblado entrega un recurso de cada casilla que toca. Todas empiezan con 1 de ámbar. Entre dos poblados tiene que haber siempre al menos un cruce libre.</p>
      <h3>Tu turno</h3>
      <ol>
        <li><b>Tira los dados.</b> Las casillas con esa suma dan recursos a quien tenga construcciones en sus cruces.</li>
        <li><b>Pule el destino.</b> Si quieres, paga 1 de ámbar para subir o bajar en 1 el resultado antes de que cuente.</li>
        <li><b>Actúa.</b> Construye, comercia, haz ofrendas y juega una carta, en el orden que prefieras.</li>
      </ol>
      <h3>Terrenos</h3>
      <div className="terrains">{Object.entries(TERRAIN_RES).map(([t, r]) => <span key={t}><Chip res={r} />{terrainName(t)}</span>)}</div>
      <h3>Costes</h3>{costTable(null)}
      <h3>El Encapuchado</h3>
      <p>Empieza en la laguna. Con un 7 nadie recibe nada y nadie pierde nada: quien tiró mueve al Encapuchado, que bloquea esa casilla, y cobra del banco 1 recurso de ese terreno. Si está en tus tierras, en tu turno puedes pagarle 1 de ámbar para que vuelva a la laguna. Nunca entra en casillas con un faro.</p>
      <h3>Comercio</h3>
      <p>El banco cambia 4 recursos iguales por 1. En un muelle 3:1 o con un faro, 3 por 1. En un muelle con símbolo, 2 de ese recurso por 1. También puedes proponer tratos al resto.</p>
      <h3>Título (2 puntos)</h3>
      <p><b>Gran Ruta: </b>{`la ruta continua más larga, de ${ROUTE_MIN} caminos o más. Una construcción rival la corta.`}</p>
      <h3>Cartas de expedición</h3>
      <p>Se juega una por turno, nunca el mismo turno en que se compra.</p>
      <dl>{Object.entries(CARDS).map(([k, c]) => <div key={k} style={{ display: 'contents' }}><dt>{`${c.name} ×${c.n}`}</dt><dd>{c.text}</dd></div>)}</dl>
      <p className="note">{`Piezas por familia: ${PIECES.road} caminos, ${PIECES.settlement} poblados, ${PIECES.city} villas y ${PIECES.lighthouse} faros.`}</p>
    </div>
  ), { cls: 'wide' });
}
