import { useSyncExternalStore } from 'react';
import type { Game } from './controller.ts';

/** Suscribe el componente a la partida: se vuelve a pintar con cada cambio. */
export function useGame(game: Game) {
  useSyncExternalStore(game.subscribe, game.snapshot);
  return game;
}
