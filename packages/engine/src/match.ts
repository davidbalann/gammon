import type { Seat } from "./types";
import type { GameResult } from "./scoring";

export interface MatchState {
  readonly length: number;                  // first to this many points wins; 1 = single game
  readonly score: readonly [number, number];
  readonly crawford: boolean;               // is the NEXT game the Crawford game?
  readonly postCrawford: boolean;           // has the Crawford game already been played?
}

export function newMatch(length: number): MatchState {
  if (!Number.isInteger(length) || length < 1) {
    throw new RangeError("match length must be a positive integer");
  }
  return { length, score: [0, 0], crawford: false, postCrawford: false };
}

export function matchWinner(m: MatchState): Seat | null {
  if (m.score[0] >= m.length) return 0;
  if (m.score[1] >= m.length) return 1;
  return null;
}

/** Add a finished game to the match and work out whether the next game is Crawford. */
export function afterGame(m: MatchState, result: GameResult): MatchState {
  const score: [number, number] = [m.score[0], m.score[1]];
  score[result.winner] += result.points;

  // The game just played WAS the Crawford game: from now on, doubling is allowed again.
  if (m.crawford) return { ...m, score, crawford: false, postCrawford: true };

  const over = score[0] >= m.length || score[1] >= m.length;
  const reachedMatchPoint = !over && score[result.winner] === m.length - 1;
  return { ...m, score, crawford: !m.postCrawford && reachedMatchPoint };
}