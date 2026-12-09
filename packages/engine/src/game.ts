import type { Seat } from "./types";
import { initialBoard, opponent } from "./board";
import { legalTurns, type Dice, type Turn } from "./turns";
import { applyTurn } from "./validate";
import { scoreGame, KIND_POINTS, type GameResult, type WinKind } from "./scoring";
import { canDouble, initialCube, afterTake, type CubeState } from "./cube";
import type { Board } from "./types";

export type Phase = "opening" | "awaitRoll" | "cubeOffered" | "awaitMoves" | "gameOver";

export interface GameState {
  readonly board: Board;
  readonly cube: CubeState;
  readonly phase: Phase;
  readonly turn: Seat;               // whose turn it is (in cubeOffered: the doubler)
  readonly dice: Dice | null;        // set only in awaitMoves
  readonly crawford: boolean;        // no doubling in this game
  readonly result: GameResult | null;
}

export type GameAction =
  | { type: "openingRoll"; dice: Dice } // dice[0] is seat 0's die, dice[1] is seat 1's
  | { type: "roll"; dice: Dice }
  | { type: "double" }
  | { type: "take" }
  | { type: "drop" }
  | { type: "play"; turn: Turn }
  | { type: "resign"; seat: Seat; kind: WinKind };

/** Thrown when an action is not allowed in the current phase. */
export class IllegalActionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IllegalActionError";
  }
}

function check(condition: boolean, message: string): asserts condition {
  if (!condition) throw new IllegalActionError(message);
}

export function newGame(opts: { cube: boolean; crawford?: boolean }): GameState {
  return {
    board: initialBoard(),
    cube: initialCube(opts.cube),
    phase: "opening",
    turn: 0,
    dice: null,
    crawford: opts.crawford ?? false,
    result: null,
  };
}

function finish(s: GameState, result: GameResult): GameState {
  return { ...s, phase: "gameOver", dice: null, result };
}

/** The reducer: current state + one action -> next state. Throws if the action is not allowed. */
export function step(s: GameState, a: GameAction): GameState {
  check(s.phase !== "gameOver", "the game is over");

  switch (a.type) {
    case "openingRoll": {
      check(s.phase === "opening", "not the opening roll");
      const [d0, d1] = a.dice;
      if (d0 === d1) return s; // tie: both roll again
      return { ...s, turn: d0 > d1 ? 0 : 1, dice: a.dice, phase: "awaitMoves" };
    }
    case "roll":
      check(s.phase === "awaitRoll", "cannot roll now");
      return { ...s, dice: a.dice, phase: "awaitMoves" };

    case "double":
      check(s.phase === "awaitRoll", "can only double before rolling");
      check(canDouble(s.cube, s.turn, s.crawford), "doubling is not allowed");
      return { ...s, phase: "cubeOffered" };

    case "take":
      check(s.phase === "cubeOffered", "there is no double to take");
      return { ...s, cube: afterTake(s.cube, opponent(s.turn)), phase: "awaitRoll" };

    case "drop":
      check(s.phase === "cubeOffered", "there is no double to drop");
      return finish(s, { winner: s.turn, kind: "single", points: s.cube.value });

    case "play": {
      check(s.phase === "awaitMoves" && s.dice !== null, "cannot move now");
      const board = applyTurn(s.board, s.turn, s.dice, a.turn); // throws IllegalTurnError
      const result = scoreGame(board, s.cube.value);
      if (result) return finish({ ...s, board }, result);
      return { ...s, board, turn: opponent(s.turn), dice: null, phase: "awaitRoll" };
    }

    case "resign":
      return finish(s, {
        winner: opponent(a.seat),
        kind: a.kind,
        points: KIND_POINTS[a.kind] * s.cube.value,
      });
  }
}

/** True when the player to move has rolled but has no legal move (the server auto-passes). */
export function mustPass(s: GameState): boolean {
  return s.phase === "awaitMoves" && s.dice !== null && legalTurns(s.board, s.turn, s.dice)[0].length === 0;
}