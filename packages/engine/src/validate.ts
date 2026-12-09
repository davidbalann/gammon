import type { Board, Seat } from "./types";
import { applyMove, legalSingleMoves, type Move } from "./moves";
import { boardKey, legalTurns, type Dice, type Turn } from "./turns";

/** Thrown when a submitted turn breaks the rules. */
export class IllegalTurnError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IllegalTurnError";
  }
}

/** The dice available to play: four for doubles, otherwise two. */
export function diceList(dice: Dice): number[] {
  const [a, b] = dice;
  return a === b ? [a, a, a, a] : [a, b];
}

/** Apply moves in order. Assumes they are legal. */
export function replayTurn(board: Board, seat: Seat, turn: Turn): Board {
  return turn.reduce((b, m) => applyMove(b, seat, m), board);
}

function sameMove(a: Move, b: Move): boolean {
  return a.from === b.from && a.to === b.to && a.die === b.die;
}

/**
 * Play `moves` strictly: each must be a legal single move using an unused die.
 * Returns the board and the dice still unused, or null if any move is invalid.
 */
function playStrict(
  board: Board,
  seat: Seat,
  dice: number[],
  moves: readonly Move[],
): { board: Board; remaining: number[] } | null {
  let b = board;
  const left = [...dice];
  for (const m of moves) {
    const i = left.indexOf(m.die);
    if (i === -1) return null; // die not available
    if (!legalSingleMoves(b, seat, m.die).some((x) => sameMove(x, m))) return null;
    b = applyMove(b, seat, m);
    left.splice(i, 1);
  }
  return { board: b, remaining: left };
}

/** The final positions of all legal turns, and how many moves each legal turn uses. */
function legalGoals(board: Board, seat: Seat, dice: Dice): { keys: Set<string>; length: number } {
  const turns = legalTurns(board, seat, dice);
  return {
    keys: new Set(turns.map((t) => boardKey(replayTurn(board, seat, t)))),
    length: turns[0].length, // all legal turns have the same length
  };
}

/** Is `turn` a complete, legal turn for this roll? */
export function isLegalTurn(board: Board, seat: Seat, dice: Dice, turn: Turn): boolean {
  const played = playStrict(board, seat, diceList(dice), turn);
  if (!played) return false;                              // check 1
  const goals = legalGoals(board, seat, dice);
  if (turn.length !== goals.length) return false;         // check 2
  return goals.keys.has(boardKey(played.board));          // check 3
}

/** Validate and apply a full turn. Throws IllegalTurnError if it breaks the rules. */
export function applyTurn(board: Board, seat: Seat, dice: Dice, turn: Turn): Board {
  if (!isLegalTurn(board, seat, dice, turn)) {
    const text = turn.map((m) => `${m.from}/${m.to}`).join(" ") || "(pass)";
    throw new IllegalTurnError(`illegal turn for roll ${dice[0]}-${dice[1]}: ${text}`);
  }
  return replayTurn(board, seat, turn);
}

/**
 * Every position reachable by playing the `remaining` dice in any order,
 * stopping when no die can be played. `len` = moves made.
 */
function reachableEnds(board: Board, seat: Seat, remaining: number[]): { key: string; len: number }[] {
  const out: { key: string; len: number }[] = [];
  const seen = new Set<string>();

  function go(b: Board, left: number[], len: number): void {
    const memo = `${[...left].sort().join("")}#${boardKey(b)}`;
    if (seen.has(memo)) return;
    seen.add(memo);

    let moved = false;
    for (const die of new Set(left)) {
      const moves = legalSingleMoves(b, seat, die);
      if (moves.length === 0) continue;
      moved = true;
      const rest = [...left];
      rest.splice(rest.indexOf(die), 1);
      for (const m of moves) go(applyMove(b, seat, m), rest, len + 1);
    }
    if (!moved) out.push({ key: boardKey(b), len });
  }

  go(board, remaining, 0);
  return out;
}

/**
 * Moves the player may stage next, given the moves already staged.
 * Only moves that can still lead to a legal complete turn are returned.
 */
export function legalFirstMoves(board: Board, seat: Seat, dice: Dice, staged: Turn): Move[] {
  const played = playStrict(board, seat, diceList(dice), staged);
  if (!played) return []; // staged moves are invalid: the UI should reset them
  const goals = legalGoals(board, seat, dice);

  const result: Move[] = [];
  for (const die of new Set(played.remaining)) {
    const rest = [...played.remaining];
    rest.splice(rest.indexOf(die), 1);
    for (const m of legalSingleMoves(played.board, seat, die)) {
      const ends = reachableEnds(applyMove(played.board, seat, m), seat, rest);
      const total = staged.length + 1;
      if (ends.some((e) => total + e.len === goals.length && goals.keys.has(e.key))) {
        result.push(m);
      }
    }
  }
  return result;
}