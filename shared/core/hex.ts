// Rejilla hexagonal en coordenadas axiales (q, r).

export const DIRS: readonly (readonly [number, number])[] = [[0, 1], [1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1]]; // vecino al otro lado del lado i
