import { type Board, type Seat, CHECKERS_PER_SIDE, POINTS } from "./types";

/** The other seat. */
export function opponent(seat: Seat): Seat {
  return seat === 0 ? 1 : 0;
}

/** +1 for seat 0, -1 for seat 1: multiply a count by this to store it in `points`. */
export function sign(seat: Seat): 1 | -1 {
  return seat === 0 ? 1 : -1;
}

/** How many of `seat`'s checkers are on `point` (1..24). */
export function checkersAt(board: Board, point: number, seat: Seat): number {
  const v = board.points[point - 1] ?? 0;
  return seat === 0 ? Math.max(v, 0) : Math.max(-v, 0);
}

/** Distance in pips from `point` to bearing off, for `seat`. */
export function distanceToOff(point: number, seat: Seat): number {
  return seat === 0 ? point : POINTS + 1 - point;
}

/** Standard starting position. */
export function initialBoard(): Board {
  const points = new Array<number>(POINTS).fill(0);
  // Seat 0 (moves toward point 1)
  points[24 - 1] = 2;
  points[13 - 1] = 5;
  points[8 - 1] = 3;
  points[6 - 1] = 5;
  // Seat 1 (mirror image: point p for seat 0 is point 25 - p for seat 1)
  points[1 - 1] = -2;
  points[12 - 1] = -5;
  points[17 - 1] = -3;
  points[19 - 1] = -5;
  return { points, bar: [0, 0], off: [0, 0] };
}

/** Total checkers a seat has on board + bar + borne off. Always 15 in a valid game. */
export function totalCheckers(board: Board, seat: Seat): number {
  let n = board.bar[seat] + board.off[seat];
  for (let p = 1; p <= POINTS; p++) n += checkersAt(board, p, seat);
  return n;
}

/** Pip count: total distance `seat` must still travel. Bar checkers count as 25. */
export function pipCount(board: Board, seat: Seat): number {
  let pips = board.bar[seat] * (POINTS + 1);
  for (let p = 1; p <= POINTS; p++) {
    pips += checkersAt(board, p, seat) * distanceToOff(p, seat);
  }
  return pips;
}

/** Throws if the board breaks a basic rule. Used by tests and debug builds. */
export function assertValidBoard(board: Board): void {
  if (board.points.length !== POINTS) throw new Error("board must have 24 points");
  for (const seat of [0, 1] as const) {
    const total = totalCheckers(board, seat);
    if (total !== CHECKERS_PER_SIDE) {
      throw new Error(`seat ${seat} has ${total} checkers, expected ${CHECKERS_PER_SIDE}`);
    }
  }
}