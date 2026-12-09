/**
 * @gammon/engine: the public API.
 * Only what is listed here is supported for apps/web and apps/server.
 * Everything else in this package is an internal detail and may change.
 */
export const ENGINE_VERSION = "0.1.0";

// Board model
export type { Seat, Board } from "./types";
export { CHECKERS_PER_SIDE, POINTS } from "./types";
export { initialBoard, opponent, checkersAt, pipCount, assertValidBoard } from "./board";

// Moves and turns
export type { Move } from "./moves";
export type { Turn, Dice } from "./turns";
export { legalTurns, boardKey } from "./turns";
export { isLegalTurn, applyTurn, legalFirstMoves, replayTurn, IllegalTurnError } from "./validate";

// Results, cube, match
export type { GameResult, WinKind } from "./scoring";
export { KIND_POINTS, scoreGame } from "./scoring";
export type { CubeState } from "./cube";
export { MAX_CUBE, canDouble } from "./cube";
export type { MatchState } from "./match";
export { newMatch, afterGame, matchWinner } from "./match";

// Game state machine
export type { GameState, GameAction, Phase } from "./game";
export { newGame, step, mustPass, IllegalActionError } from "./game";

// Export to GNU Backgammon
export type { MatEvent, MatGameRecord, MatMatch } from "./mat";
export { toMat } from "./mat";