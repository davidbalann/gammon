import { describe, it, expect } from "vitest";
import { legalSingleMoves, applyMove, allHome, type Move } from "./moves";
import { initialBoard, checkersAt, assertValidBoard } from "./board";
import { boardFrom } from "./test-utils";

/** "24/23", "bar/22", "6/off": the standard backgammon notation. */
const fmt = (ms: Move[]) => ms.map((m) => `${m.from}/${m.to}`).sort();

describe("normal moves", () => {
  it("opening position, seat 0, die 1: 13/12 is blocked", () => {
    expect(fmt(legalSingleMoves(initialBoard(), 0, 1))).toEqual(["24/23", "6/5", "8/7"]);
  });

  it("opening position, seat 0, die 6: no bearing off yet", () => {
    expect(fmt(legalSingleMoves(initialBoard(), 0, 6))).toEqual(["13/7", "24/18", "8/2"]);
  });

  it("opening position, seat 1, die 1 mirrors seat 0", () => {
    expect(fmt(legalSingleMoves(initialBoard(), 1, 1))).toEqual(["1/2", "17/18", "19/20"]);
  });

  it("cannot land on 2+ opponent checkers", () => {
    const b = boardFrom({ s0: { 8: 1, 6: 14 }, s1: { 5: 2 } });
    expect(fmt(legalSingleMoves(b, 0, 3))).not.toContain("8/5");
  });
});

describe("the bar", () => {
  it("a checker on the bar must enter first", () => {
    const b = boardFrom({ s0: { 6: 14 }, bar: [1, 0] });
    expect(fmt(legalSingleMoves(b, 0, 3))).toEqual(["bar/22"]);
  });

  it("no moves at all if the entry point is blocked", () => {
    const b = boardFrom({ s0: { 6: 14 }, s1: { 22: 2 }, bar: [1, 0] });
    expect(legalSingleMoves(b, 0, 3)).toEqual([]);
  });

  it("seat 1 enters on point = die", () => {
    const b = boardFrom({ s1: { 19: 14 }, bar: [0, 1] });
    expect(fmt(legalSingleMoves(b, 1, 3))).toEqual(["bar/3"]);
  });
});

describe("hitting", () => {
  it("landing on a blot sends it to the bar", () => {
    const b = boardFrom({ s0: { 8: 1, 6: 14 }, s1: { 5: 1, 19: 14 } });
    const after = applyMove(b, 0, { from: 8, to: 5, die: 3 });
    expect(checkersAt(after, 5, 0)).toBe(1);
    expect(checkersAt(after, 5, 1)).toBe(0);
    expect(after.bar[1]).toBe(1);
    expect(() => assertValidBoard(after)).not.toThrow();
  });

  it("does not change the original board", () => {
    const b = initialBoard();
    applyMove(b, 0, { from: 24, to: 23, die: 1 });
    expect(checkersAt(b, 24, 0)).toBe(2);
  });
});

describe("bearing off", () => {
  it("not allowed while a checker is outside home", () => {
    const b = boardFrom({ s0: { 7: 1, 6: 14 } });
    expect(allHome(b, 0)).toBe(false);
    expect(fmt(legalSingleMoves(b, 0, 6))).toEqual(["7/1"]);
  });

  it("exact die bears off", () => {
    const b = boardFrom({ s0: { 6: 2, 4: 13 } });
    expect(fmt(legalSingleMoves(b, 0, 6))).toEqual(["6/off"]);
  });

  it("higher die bears off from the farthest point only", () => {
    const b = boardFrom({ s0: { 4: 2, 2: 13 } });
    expect(fmt(legalSingleMoves(b, 0, 6))).toEqual(["4/off"]);
  });

  it("lower die can bear off exactly or move inside home", () => {
    const b = boardFrom({ s0: { 4: 2, 2: 13 } });
    expect(fmt(legalSingleMoves(b, 0, 2))).toEqual(["2/off", "4/2"]);
  });

  it("works for seat 1 (home is 19-24)", () => {
    const b = boardFrom({ s1: { 24: 2, 20: 13 } });
    expect(fmt(legalSingleMoves(b, 1, 6))).toEqual(["20/off"]);
  });

  it("applyMove increments off", () => {
    const b = boardFrom({ s0: { 6: 2, 4: 13 } });
    const after = applyMove(b, 0, { from: 6, to: "off", die: 6 });
    expect(after.off[0]).toBe(1);
    expect(() => assertValidBoard(after)).not.toThrow();
  });
});