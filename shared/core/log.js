// Crónica de la partida: la interfaz la lee para animar y narrar lo ocurrido.

export function say(s, t, data = {}) {
  s.log.push({ id: ++s.seq, t, ...data });
  if (s.log.length > 80) s.log.shift();
}
