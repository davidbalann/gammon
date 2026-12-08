/** Player seat. Seat 0 moves from point 24 toward point 1; seat 1 moves the other way. */
export type Seat = 0 | 1;

export const CHECKERS_PER_SIDE = 15;
export const POINTS = 24;

/**
 * Board state. Never mutated: every change returns a new Board.
 * points[i] is point i+1. Positive = seat 0 checkers, negative = seat 1 checkers.
 */
export interface Board {
  readonly points: readonly number[];
  readonly bar: readonly [number, number];
  readonly off: readonly [number, number];
}