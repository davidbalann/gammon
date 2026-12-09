import { type Board, type Seat, CHECKERS_PER_SIDE, POINTS } from "./types";
import { checkersAt, opponent } from "./board";
import { isHomePoint } from "./moves";

export type WinKind = "single" | "gammon" | "backgammon";

export const KIND_POINTS: Record<WinKind, number> = { single: 1, gammon: 2, backgammon: 3 };

export interface GameResult {
  readonly winner: Seat;
  readonly kind: WinKind;
  readonly points: number;
}

/** The seat that has borne off all 15 checkers, or null if nobody has yet. */
export function winnerOf(board: Board): Seat | null {
  if (board.off[0] === CHECKERS_PER_SIDE) return 0;
  if (board.off[1] === CHECKERS_PER_SIDE) return 1;
  return null;
}

/** How big the win is, from the loser's position. */
export function winKind(board: Board, winner: Seat): WinKind {
  const loser = opponent(winner);
  if (board.off[loser] > 0) return "single";
  if (board.bar[loser] > 0) return "backgammon";
  for (let p = 1; p <= POINTS; p++) {
    if (checkersAt(board, p, loser) > 0 && isHomePoint(p, winner)) return "backgammon";
  }
  return "gammon";
}

/** The result if the game is over, else null. */
export function scoreGame(board: Board, cubeValue: number): GameResult | null {
  const winner = winnerOf(board);
  if (winner === null) return null;
  const kind = winKind(board, winner);
  return { winner, kind, points: KIND_POINTS[kind] * cubeValue };
}