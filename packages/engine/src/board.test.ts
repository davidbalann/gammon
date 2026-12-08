import { describe, it, expect } from "vitest";
import {
  initialBoard, pipCount, totalCheckers, checkersAt,
  opponent, distanceToOff, assertValidBoard,
} from "./board";
import type { Board } from "./types";

describe("initialBoard", () => {
  const b = initialBoard();

  it("has 15 checkers per side", () => {
    expect(totalCheckers(b, 0)).toBe(15);
    expect(totalCheckers(b, 1)).toBe(15);
    expect(() => assertValidBoard(b)).not.toThrow();
  });

  it("places seat 0 on 24, 13, 8, 6", () => {
    expect(checkersAt(b, 24, 0)).toBe(2);
    expect(checkersAt(b, 13, 0)).toBe(5);
    expect(checkersAt(b, 8, 0)).toBe(3);
    expect(checkersAt(b, 6, 0)).toBe(5);
  });

  it("is a mirror image for seat 1", () => {
    for (let p = 1; p <= 24; p++) {
      expect(checkersAt(b, p, 0)).toBe(checkersAt(b, 25 - p, 1));
    }
  });

  it("starts both pip counts at 167", () => {
    expect(pipCount(b, 0)).toBe(167);
    expect(pipCount(b, 1)).toBe(167);
  });
});

describe("pipCount", () => {
  it("counts bar checkers as 25", () => {
    const points = new Array<number>(24).fill(0);
    points[0] = 14; // 14 seat-0 checkers on point 1 = 14 pips
    const b: Board = { points, bar: [1, 0], off: [0, 15] };
    expect(pipCount(b, 0)).toBe(14 + 25);
    expect(pipCount(b, 1)).toBe(0);
  });
});

describe("helpers", () => {
  it("opponent flips the seat", () => {
    expect(opponent(0)).toBe(1);
    expect(opponent(1)).toBe(0);
  });

  it("distanceToOff mirrors between seats", () => {
    expect(distanceToOff(1, 0)).toBe(1);
    expect(distanceToOff(1, 1)).toBe(24);
    expect(distanceToOff(24, 1)).toBe(1);
  });

  it("assertValidBoard catches a missing checker", () => {
    const b = initialBoard();
    const broken: Board = { ...b, off: [0, -1] as const } as unknown as Board;
    expect(() => assertValidBoard(broken)).toThrow();
  });
});