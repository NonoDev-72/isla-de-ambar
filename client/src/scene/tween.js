// Animaciones breves por interpolación.

import { calm } from './constants.js';

export const tweens = {
  tween(ms, fn) {
    return new Promise(done => {
      // con la pestaña oculta no hay fotogramas: se salta la animación para no atascar la partida
      if (calm.matches || document.hidden) { fn(1); done(); return; }
      const tw = { start: performance.now(), ms, fn, done };
      this.tweens.add(tw);
      setTimeout(() => this.endTween(tw), ms + 400);
    });
  },

  endTween(tw) { if (this.tweens.delete(tw)) { tw.fn(1); tw.done(); } },
};
