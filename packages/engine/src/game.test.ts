import { describe, it, expect } from "vitest";
import { step, newGame, mustPass, IllegalActionError, type GameState } from "./game";
import { scoreGame, winKind } from "./scoring";
import { canDouble, initialCube, afterTake } from "./cube";
import { newMatch, afterGame, matchWinner } from "./match";
import { IllegalTurnError } from "./validate";
import { boardFrom } from "./test-utils";
import type { Move } from "./moves";

const mv = (from: number | "bar", to: number | "off", die: number): Move => ({ from, to, die });

describe("scoring", () => {
  it("single when the loser has borne off a checker", () => {
    const b = boardFrom({ s0: {}, s1: { 12: 14 } }); // s1 has 1 off
    expect(winKind(b, 0)).toBe("single");
  });

  it("gammon when the loser has borne off none", () => {
    const b = boardFrom({ s0: {}, s1: { 12: 15 } });
    expect(winKind(b, 0)).toBe("gammon");
  });

  it("backgammon when the loser is still on the bar", () => {
    const b = boardFrom({ s0: {}, s1: { 12: 14 }, bar: [0, 1] });
    expect(winKind(b, 0)).toBe("backgammon");
  });

  it("backgammon when the loser has a checker in the winner's home board", () => {
    const b = boardFrom({ s0: {}, s1: { 12: 14, 3: 1 } });
    expect(winKind(b, 0)).toBe("backgammon");
  });

  it("points are multiplied by the cube", () => {
    const b = boardFrom({ s0: {}, s1: { 12: 15 } });
    expect(scoreGame(b, 4)).toEqual({ winner: 0, kind: "gammon", points: 8 });
  });

  it("no result while the game is still going", () => {
    expect(scoreGame(boardFrom({ s0: { 6: 1 }, s1: { 12: 15 } }), 1)).toBeNull();
  });
});

describe("cube", () => {
  it("either player may double a centred cube", () => {
    const c = initialCube(true);
    expect(canDouble(c, 0, false)).toBe(true);
    expect(canDouble(c, 1, false)).toBe(true);
  });

  it("after a take, only the taker may redouble", () => {
    const c = afterTake(initialCube(true), 1);
    expect(c).toEqual({ enabled: true, value: 2, owner: 1 });
    expect(canDouble(c, 0, false)).toBe(false);
    expect(canDouble(c, 1, false)).toBe(true);
  });

  it("no doubling when disabled, in the Crawford game, or at 64", () => {
    expect(canDouble(initialCube(false), 0, false)).toBe(false);
    expect(canDouble(initialCube(true), 0, true)).toBe(false);
    expect(canDouble({ enabled: true, value: 64, owner: null }, 0, false)).toBe(false);
  });
});

describe("match and Crawford rule", () => {
  const win = (winner: 0 | 1, points: number) => ({ winner, kind: "single" as const, points });

  it("adds points and detects the winner", () => {
    const m = afterGame(newMatch(3), win(0, 3));
    expect(m.score).toEqual([3, 0]);
    expect(matchWinner(m)).toBe(0);
  });

  it("the game after reaching match point minus one is Crawford, then never again", () => {
    let m = afterGame(newMatch(5), win(0, 4)); // 4-0: next game is Crawford
    expect(m.crawford).toBe(true);
    m = afterGame(m, win(1, 1));               // Crawford game played
    expect(m.crawford).toBe(false);
    expect(m.postCrawford).toBe(true);
    m = afterGame(m, win(1, 3));               // 4-4: still no second Crawford
    expect(m.crawford).toBe(false);
  });

  it("rejects a bad match length", () => {
    expect(() => newMatch(0)).toThrow(RangeError);
  });
});

describe("game state machine", () => {
  const opened = () => step(newGame({ cube: true }), { type: "openingRoll", dice: [5, 3] });

  it("an opening tie changes nothing", () => {
    const s = newGame({ cube: true });
    expect(step(s, { type: "openingRoll", dice: [4, 4] })).toBe(s);
  });

  it("the higher opening die moves first, using both dice", () => {
    const s = opened();
    expect(s.phase).toBe("awaitMoves");
    expect(s.turn).toBe(0);
    expect(s.dice).toEqual([5, 3]);
  });

  it("a legal play passes the turn", () => {
    const s = step(opened(), { type: "play", turn: [mv(8, 3, 5), mv(6, 3, 3)] });
    expect(s.phase).toBe("awaitRoll");
    expect(s.turn).toBe(1);
    expect(s.dice).toBeNull();
  });

  it("an illegal play throws and the caller keeps the old state", () => {
    expect(() => step(opened(), { type: "play", turn: [mv(8, 3, 5)] })).toThrow(IllegalTurnError);
  });

  it("actions in the wrong phase throw IllegalActionError", () => {
    expect(() => step(opened(), { type: "roll", dice: [1, 2] })).toThrow(IllegalActionError);
    expect(() => step(opened(), { type: "take" })).toThrow(IllegalActionError);
  });

  it("double then take: cube 2, taker owns it, doubler still rolls", () => {
    let s = step(opened(), { type: "play", turn: [mv(8, 3, 5), mv(6, 3, 3)] }); // seat 1 to roll
    s = step(s, { type: "double" });
    expect(s.phase).toBe("cubeOffered");
    s = step(s, { type: "take" });
    expect(s.cube).toEqual({ enabled: true, value: 2, owner: 0 });
    expect(s.phase).toBe("awaitRoll");
    expect(s.turn).toBe(1);
    expect(() => step(s, { type: "double" })).toThrow(IllegalActionError); // seat 1 doesn't own it
  });

  it("double then drop: the doubler wins at the old cube value", () => {
    let s = step(opened(), { type: "play", turn: [mv(8, 3, 5), mv(6, 3, 3)] });
    s = step(step(s, { type: "double" }), { type: "drop" });
    expect(s.phase).toBe("gameOver");
    expect(s.result).toEqual({ winner: 1, kind: "single", points: 1 });
  });

  it("no doubling in the Crawford game", () => {
    let s = step(newGame({ cube: true, crawford: true }), { type: "openingRoll", dice: [5, 3] });
    s = step(s, { type: "play", turn: [mv(8, 3, 5), mv(6, 3, 3)] });
    expect(() => step(s, { type: "double" })).toThrow(IllegalActionError);
  });

  it("bearing off the last checker ends the game with a gammon", () => {
    const start: GameState = {
      ...newGame({ cube: true }),
      board: boardFrom({ s0: { 1: 1 }, s1: { 12: 15 } }),
      phase: "awaitRoll",
    };
    let s = step(start, { type: "roll", dice: [2, 1] });
    s = step(s, { type: "play", turn: [mv(1, "off", 2)] }); // larger-die rule: must use the 2
    expect(s.phase).toBe("gameOver");
    expect(s.result).toEqual({ winner: 0, kind: "gammon", points: 2 });
    expect(() => step(s, { type: "roll", dice: [1, 1] })).toThrow(IllegalActionError);
  });

    it("resigning a gammon with the cube on 2 is worth 4", () => {
        let s = step(opened(), { type: "play", turn: [mv(8, 3, 5), mv(6, 3, 3)] }); // seat 1 to roll
        s = step(step(s, { type: "double" }), { type: "take" });                    // cube 2, owned by seat 0
        expect(s.cube.value).toBe(2);
        s = step(s, { type: "resign", seat: 1, kind: "gammon" });
        expect(s.result).toEqual({ winner: 0, kind: "gammon", points: 4 });
    });

  it("mustPass is true when the roll has no legal move", () => {
    const blocked: GameState = {
      ...newGame({ cube: false }),
      board: boardFrom({
        s0: { 6: 14 },
        s1: { 19: 2, 20: 2, 21: 2, 22: 2, 23: 2, 24: 2 },
        bar: [1, 0],
      }),
      phase: "awaitRoll",
    };
    const s = step(blocked, { type: "roll", dice: [3, 5] });
    expect(mustPass(s)).toBe(true);
    expect(step(s, { type: "play", turn: [] }).turn).toBe(1);
  });
});