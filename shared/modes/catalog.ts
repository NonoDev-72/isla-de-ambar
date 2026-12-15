// Modalidades disponibles. La clave es el identificador que viaja en la partida.

export const MODES: Record<string, { name: string; target: number; text: string }> = {
  amber: { name: 'Isla de Ámbar', target: 12, text: 'Con ámbar para cambiar los dados, hacer ofrendas y sobornar al Encapuchado.' },
  tides: { name: 'Mareas y Corsarios', target: 15, text: 'Navega entre islas por descubrir, cumple encargos y aborda a los corsarios.' },
};
