import { describe, it, expect } from "vitest";
import { legalTurns, boardKey, type Turn } from "./turns";
import { applyMove } from "./moves";
import { initialBoard } from "./board";
import { boardFrom } from "./test-utils";
import type { Board, Seat } from "./types";

/** Order-independent notation for a turn, e.g. "6/5 8/5". */
const norm = (t: Turn) => t.map((m) => `${m.from}/${m.to}`).sort().join(" ");
const all = (ts: Turn[]) => ts.map(norm).sort();

/** The set of positions a list of turns leads to: path-independent. */
const finals = (b: Board, seat: Seat, ts: Turn[]) =>
  ts.map((t) => boardKey(t.reduce((acc, m) => applyMove(acc, seat, m), b))).sort();

describe("legalTurns: basics", () => {
  it("opening 3-1 includes the classic 8/5 6/5", () => {
    expect(all(legalTurns(initialBoard(), 0, [3, 1]))).toContain("6/5 8/5");
  });

  it("every turn uses both dice when possible", () => {
    for (const t of legalTurns(initialBoard(), 0, [3, 1])) expect(t).toHaveLength(2);
  });

  it("doubles give four moves", () => {
    const turns = legalTurns(initialBoard(), 0, [6, 6]);
    expect(turns.length).toBeGreaterThan(0);
    for (const t of turns) expect(t).toHaveLength(4);
  });

  it("dice order does not matter to the caller", () => {
    const b = initialBoard();
    expect(finals(b, 0, legalTurns(b, 0, [1, 3]))).toEqual(finals(b, 0, legalTurns(b, 0, [3, 1])));
  });
});

describe("legalTurns: the tricky rules", () => {
  it("must use both dice: only 5-then-1 works", () => {
    // Point 8 is blocked, so the 1 can't be played first from 9.
    const b = boardFrom({ s0: { 9: 1 }, s1: { 8: 2 } });
    expect(all(legalTurns(b, 0, [5, 1]))).toEqual(["4/3 9/4"]);
  });

  it("larger-die rule: either die alone is playable, but not both", () => {
    // 10/5 then 5/3 is blocked; 10/8 then 8/3 is blocked. Must play the 5.
    const b = boardFrom({ s0: { 10: 1 }, s1: { 3: 2 } });
    expect(all(legalTurns(b, 0, [5, 2]))).toEqual(["10/5"]);
  });

  it("doubles: play as many as possible, here only one", () => {
    const b = boardFrom({ s0: { 8: 1 }, s1: { 4: 2 } });
    expect(all(legalTurns(b, 0, [2, 2]))).toEqual(["8/6"]);
  });

  it("no legal move gives one empty turn (pass)", () => {
    const b = boardFrom({
      s0: { 6: 14 },
      s1: { 19: 2, 20: 2, 21: 2, 22: 2, 23: 2, 24: 2 },
      bar: [1, 0],
    });
    expect(legalTurns(b, 0, [3, 5])).toEqual([[]]);
  });

  it("different move orders with the same result count once", () => {
    // 8/6 6/5 and 8/7 7/5 both end with the checker on 5.
    const b = boardFrom({ s0: { 8: 1 } });
    expect(legalTurns(b, 0, [2, 1])).toHaveLength(1);
  });
});

describe("legalTurns: performance", () => {
  it("handles doubles from the opening quickly", () => {
    const start = Date.now();
    for (let d = 1; d <= 6; d++) legalTurns(initialBoard(), 0, [d, d]);
    expect(Date.now() - start).toBeLessThan(200);
  });
});


/**
 * Seeded pseudo-random number generator (mulberry32).
 * Same seed -> same sequence, so any failing random game can be replayed exactly.
 * For tests only: the server uses crypto.getRandomValues for real dice.
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A die roll 1..6 from a random source. */
export function rollDie(rng: () => number): number {
  return 1 + Math.floor(rng() * 6);
}