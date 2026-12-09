import { describe, it, expect } from "vitest";
import {
  isLegalTurn, applyTurn, legalFirstMoves, IllegalTurnError, replayTurn,
} from "./validate";
import { initialBoard, checkersAt } from "./board";
import { boardFrom } from "./test-utils";
import type { Move } from "./moves";

const mv = (from: number | "bar", to: number | "off", die: number): Move => ({ from, to, die });
const fmt = (ms: Move[]) => ms.map((m) => `${m.from}/${m.to}`).sort();

describe("isLegalTurn", () => {
  const start = initialBoard();

  it("accepts the classic 3-1 opening", () => {
    expect(isLegalTurn(start, 0, [3, 1], [mv(8, 5, 3), mv(6, 5, 1)])).toBe(true);
  });

  it("accepts the same play reached by either path", () => {
    expect(isLegalTurn(start, 0, [3, 1], [mv(24, 21, 3), mv(21, 20, 1)])).toBe(true);
    expect(isLegalTurn(start, 0, [3, 1], [mv(24, 23, 1), mv(23, 20, 3)])).toBe(true);
  });

  it("rejects a partial turn when both dice can be used", () => {
    expect(isLegalTurn(start, 0, [3, 1], [mv(8, 5, 3)])).toBe(false);
  });

  it("rejects a die that was not rolled", () => {
    expect(isLegalTurn(start, 0, [3, 1], [mv(8, 6, 2), mv(6, 5, 1)])).toBe(false);
  });

  it("rejects using the same die twice", () => {
    expect(isLegalTurn(start, 0, [3, 1], [mv(8, 5, 3), mv(6, 3, 3)])).toBe(false);
  });

  it("rejects a made-up jump that reaches a legal-looking position", () => {
    expect(isLegalTurn(start, 0, [3, 1], [mv(24, 20, 4)])).toBe(false);
  });

  it("enforces the larger-die rule", () => {
    const b = boardFrom({ s0: { 10: 1 }, s1: { 3: 2 } });
    expect(isLegalTurn(b, 0, [5, 2], [mv(10, 5, 5)])).toBe(true);
    expect(isLegalTurn(b, 0, [5, 2], [mv(10, 8, 2)])).toBe(false);
  });

  it("accepts a pass only when no move exists", () => {
    const blocked = boardFrom({
      s0: { 6: 14 },
      s1: { 19: 2, 20: 2, 21: 2, 22: 2, 23: 2, 24: 2 },
      bar: [1, 0],
    });
    expect(isLegalTurn(blocked, 0, [3, 5], [])).toBe(true);
    expect(isLegalTurn(start, 0, [3, 5], [])).toBe(false);
  });
});

describe("applyTurn", () => {
  it("returns the new board for a legal turn", () => {
    const after = applyTurn(initialBoard(), 0, [3, 1], [mv(8, 5, 3), mv(6, 5, 1)]);
    expect(checkersAt(after, 5, 0)).toBe(2);
    expect(checkersAt(after, 8, 0)).toBe(2);
    expect(checkersAt(after, 6, 0)).toBe(4);
  });

  it("throws IllegalTurnError for an illegal turn", () => {
    expect(() => applyTurn(initialBoard(), 0, [3, 1], [mv(8, 5, 3)])).toThrow(IllegalTurnError);
  });
});

describe("legalFirstMoves", () => {
  it("hides a move that is legal alone but leads to a dead end", () => {
    const b = boardFrom({ s0: { 10: 1 }, s1: { 3: 2 } });
    expect(fmt(legalFirstMoves(b, 0, [5, 2], []))).toEqual(["10/5"]);
  });

  it("after staging one move, only the other die is offered", () => {
    const next = legalFirstMoves(initialBoard(), 0, [3, 1], [mv(8, 5, 3)]);
    expect(next.length).toBeGreaterThan(0);
    for (const m of next) expect(m.die).toBe(1);
  });

  it("offers nothing once the turn is complete", () => {
    expect(legalFirstMoves(initialBoard(), 0, [3, 1], [mv(8, 5, 3), mv(6, 5, 1)])).toEqual([]);
  });

  it("offers nothing if the staged moves are invalid", () => {
    expect(legalFirstMoves(initialBoard(), 0, [3, 1], [mv(24, 20, 4)])).toEqual([]);
  });

  it("every highlighted path can be completed into a legal turn", () => {
    const b = initialBoard();
    const dice = [6, 6] as const;
    // Greedy walk: always take the first highlight until none remain, then it must be legal.
    const staged: Move[] = [];
    let options = legalFirstMoves(b, 0, dice, staged);
    while (options.length > 0) {
      staged.push(options[0]);
      options = legalFirstMoves(b, 0, dice, staged);
    }
    expect(isLegalTurn(b, 0, dice, staged)).toBe(true);
    expect(() => replayTurn(b, 0, staged)).not.toThrow();
  });
});