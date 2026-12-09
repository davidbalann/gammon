import { describe, it, expect } from "vitest";
import { toMat, type MatEvent } from "./mat";
import type { Move } from "./moves";

const mv = (from: number | "bar", to: number | "off", die: number): Move => ({ from, to, die });

// Opening 3-1 for seat 0, then seat 1 plays 4-2 (its own 8/4 6/4 = board 17/21 19/21).
const opening: MatEvent[] = [
  { type: "move", seat: 0, dice: [3, 1], turn: [mv(8, 5, 3), mv(6, 5, 1)] },
  { type: "move", seat: 1, dice: [4, 2], turn: [mv(17, 21, 4), mv(19, 21, 2)] },
];

describe("toMat", () => {
  const text = toMat({
    length: 1,
    names: ["Alice", "Bob"],
    games: [{
      events: [
        ...opening,
        { type: "double", seat: 0, value: 2 },
        { type: "drop", seat: 1 },
      ],
      result: { winner: 0, kind: "single", points: 1 },
    }],
  });
  const lines = text.split("\n");

  it("writes the match header and game header", () => {
    expect(lines[0]).toBe(" 1 point match");
    expect(lines[2]).toBe(" Game 1");
    expect(lines[3]).toMatch(/^ Alice : 0\s+Bob : 0$/);
  });

  it("puts both players' moves on the same numbered line", () => {
    expect(lines[4]).toMatch(/^ {2}1\) 31: 8\/5 6\/5\s+42: 8\/4 6\/4$/);
  });

  it("writes seat 1's moves from its own side of the board", () => {
    expect(text).toContain("42: 8/4 6/4");
  });

  it("records the cube and the result", () => {
    expect(lines[5]).toMatch(/^ {2}2\) Doubles => 2\s+Drops$/);
    expect(lines[6]).toBe("  3) Wins 1 point and the match");
  });

  it("marks hits with * and writes bar and off as 25 and 0", () => {
    const t = toMat({
      length: 3,
      names: ["A", "B"],
      games: [{
        events: [
          { type: "move", seat: 0, dice: [6, 2], turn: [mv(24, 18, 6), mv(13, 11, 2)] }, // leaves a blot on 18
          { type: "move", seat: 1, dice: [6, 3], turn: [mv(12, 18, 6), mv(1, 4, 3)] },   // hits it
        ],
        result: null,
      }],
    });
    expect(t).toContain("62: 24/18 13/11");
    expect(t).toContain("63: 13/7* 24/21");
    expect(toMat({
      length: 1, names: ["A", "B"],
      games: [{ events: [{ type: "move", seat: 1, dice: [5, 2], turn: [mv("bar", 5, 5), mv(24, "off", 2)] }], result: null }],
    })).toContain("52: 25/20 1/0");
  });

  it("starts the right column when seat 1 moves first", () => {
    const t = toMat({
      length: 1, names: ["A", "B"],
      games: [{ events: [opening[1]], result: null }],
    });
    expect(t.split("\n")[4]).toMatch(/^ {2}1\) \s+42: 8\/4 6\/4$/);
  });
});