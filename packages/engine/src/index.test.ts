import { describe, it, expect } from "vitest";
import * as engine from "./index";

describe("public API", () => {
  it("exports a version", () => {
    expect(engine.ENGINE_VERSION).toBe("0.1.0");
  });

  it("exports exactly the supported runtime functions and constants", () => {
    expect(Object.keys(engine).sort()).toEqual([
      "CHECKERS_PER_SIDE", "ENGINE_VERSION", "IllegalActionError", "IllegalTurnError",
      "KIND_POINTS", "MAX_CUBE", "POINTS",
      "afterGame", "applyTurn", "assertValidBoard", "boardKey", "canDouble", "checkersAt",
      "initialBoard", "isLegalTurn", "legalFirstMoves", "legalTurns", "matchWinner",
      "mustPass", "newGame", "newMatch", "opponent", "pipCount", "replayTurn",
      "scoreGame", "step", "toMat",
    ]);
  });

  it("can play an opening move through the public API alone", () => {
    let s = engine.newGame({ cube: true });
    s = engine.step(s, { type: "openingRoll", dice: [3, 1] });
    s = engine.step(s, {
      type: "play",
      turn: [{ from: 8, to: 5, die: 3 }, { from: 6, to: 5, die: 1 }],
    });
    expect(s.turn).toBe(1);
    expect(engine.pipCount(s.board, 0)).toBe(163);
  });
});