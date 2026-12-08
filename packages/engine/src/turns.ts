import type { Board, Seat } from "./types";
import { applyMove, legalSingleMoves, type Move } from "./moves";

/** A full turn: 0 to 4 moves. An empty turn means "no legal move, pass". */
export type Turn = readonly Move[];

/** The two dice of a roll, each 1..6. */
export type Dice = readonly [number, number];

/** A string that uniquely identifies a board, for Sets and Maps. */
export function boardKey(b: Board): string {
  return `${b.points.join(",")}|${b.bar.join(",")}|${b.off.join(",")}`;
}

/** The orders in which the dice can be played. */
function dieOrders(dice: Dice): number[][] {
  const [a, b] = dice;
  return a === b ? [[a, a, a, a]] : [[a, b], [b, a]];
}

interface Candidate {
  moves: Move[];
  board: Board;
}

/**
 * Every legal full turn for `seat` with `dice`, one per distinct resulting board.
 * Returns [[]] when no move is possible (the player must pass).
 */
export function legalTurns(board: Board, seat: Seat, dice: Dice): Turn[] {
  const found: Candidate[] = [];
  const seen = new Set<string>();

  function search(b: Board, remaining: number[], path: Move[]): void {
    // Memoisation: same board + same dice left = same future. Skip repeats.
    const key = `${remaining.join("")}#${boardKey(b)}`;
    if (seen.has(key)) return;
    seen.add(key);

    const die = remaining[0];
    if (die === undefined) {
      found.push({ moves: path, board: b });
      return;
    }
    const moves = legalSingleMoves(b, seat, die);
    if (moves.length === 0) {
      found.push({ moves: path, board: b }); // stuck: turn ends early
      return;
    }
    for (const m of moves) {
      search(applyMove(b, seat, m), remaining.slice(1), [...path, m]);
    }
  }

  for (const order of dieOrders(dice)) search(board, order, []);

  // Rule 3: keep only turns that use the maximum number of dice.
  const maxLen = Math.max(...found.map((c) => c.moves.length));
  let best = found.filter((c) => c.moves.length === maxLen);

  // Rule 4: only one die playable (non-doubles) -> must use the larger if possible.
  if (maxLen === 1 && dice[0] !== dice[1]) {
    const high = Math.max(dice[0], dice[1]);
    if (best.some((c) => c.moves[0].die === high)) {
      best = best.filter((c) => c.moves[0].die === high);
    }
  }

  // Rule 5: one turn per distinct final board.
  const byBoard = new Map<string, Turn>();
  for (const c of best) {
    const k = boardKey(c.board);
    if (!byBoard.has(k)) byBoard.set(k, c.moves);
  }
  return [...byBoard.values()];
}