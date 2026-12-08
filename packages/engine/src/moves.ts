import { type Board, type Seat, POINTS } from "./types";
import { checkersAt, distanceToOff, opponent, sign } from "./board";

/** One checker moved by one die. */
export interface Move {
  readonly from: number | "bar";
  readonly to: number | "off";
  readonly die: number;
}

/** Seat 0 counts points down (24 -> 1), seat 1 counts up (1 -> 24). */
export function direction(seat: Seat): -1 | 1 {
  return seat === 0 ? -1 : 1;
}

/** The bar behaves like point 25 for seat 0 and point 0 for seat 1. */
export function barPoint(seat: Seat): number {
  return seat === 0 ? POINTS + 1 : 0;
}

/** Home board: the 6 points closest to bearing off. */
export function isHomePoint(point: number, seat: Seat): boolean {
  return distanceToOff(point, seat) <= 6;
}

/** A point is blocked for `seat` if the opponent has 2+ checkers on it. */
export function isBlocked(board: Board, point: number, seat: Seat): boolean {
  return checkersAt(board, point, opponent(seat)) >= 2;
}

/** True when every checker `seat` still has in play is in its home board. */
export function allHome(board: Board, seat: Seat): boolean {
  if (board.bar[seat] > 0) return false;
  for (let p = 1; p <= POINTS; p++) {
    if (checkersAt(board, p, seat) > 0 && !isHomePoint(p, seat)) return false;
  }
  return true;
}

/** Is there a checker of `seat` farther from home than `point`? */
function hasCheckerFartherThan(board: Board, point: number, seat: Seat): boolean {
  const d = distanceToOff(point, seat);
  for (let p = 1; p <= POINTS; p++) {
    if (checkersAt(board, p, seat) > 0 && distanceToOff(p, seat) > d) return true;
  }
  return false;
}

/** Every legal move for a single die. Ignores the "must use both dice" rules (Step 4). */
export function legalSingleMoves(board: Board, seat: Seat, die: number): Move[] {
  const dir = direction(seat);

  // Rule 1: a checker on the bar must enter before anything else moves.
  if (board.bar[seat] > 0) {
    const to = barPoint(seat) + dir * die;
    return isBlocked(board, to, seat) ? [] : [{ from: "bar", to, die }];
  }

  const moves: Move[] = [];
  const canBearOff = allHome(board, seat);

  for (let from = 1; from <= POINTS; from++) {
    if (checkersAt(board, from, seat) === 0) continue;
    const to = from + dir * die;

    if (to >= 1 && to <= POINTS) {
      // Rule 2: normal move, unless the target is blocked.
      if (!isBlocked(board, to, seat)) moves.push({ from, to, die });
    } else if (canBearOff) {
      // Rule 3: bearing off. Exact die, or a higher die from the farthest checker.
      const exact = distanceToOff(from, seat) === die;
      if (exact || !hasCheckerFartherThan(board, from, seat)) {
        moves.push({ from, to: "off", die });
      }
    }
  }
  return moves;
}

/** Returns a new board with `move` applied. Assumes the move is legal. Handles hits. */
export function applyMove(board: Board, seat: Seat, move: Move): Board {
  const points = [...board.points];
  const bar: [number, number] = [board.bar[0], board.bar[1]];
  const off: [number, number] = [board.off[0], board.off[1]];
  const s = sign(seat);

  // Lift the checker.
  if (move.from === "bar") bar[seat] -= 1;
  else points[move.from - 1] -= s;

  // Place it.
  if (move.to === "off") {
    off[seat] += 1;
  } else {
    const opp = opponent(seat);
    if (checkersAt(board, move.to, opp) === 1) {
      points[move.to - 1] = 0; // hit the blot...
      bar[opp] += 1;           // ...and send it to the bar
    }
    points[move.to - 1] += s;
  }
  return { points, bar, off };
}