import type { Seat } from "./types";

export const MAX_CUBE = 64;

export interface CubeState {
  readonly enabled: boolean;
  readonly value: number;      // 1, 2, 4, ... 64
  readonly owner: Seat | null; // null = in the middle, either player may double
}

export function initialCube(enabled: boolean): CubeState {
  return { enabled, value: 1, owner: null };
}

/** May `seat` offer a double right now? (The caller checks it is before rolling.) */
export function canDouble(cube: CubeState, seat: Seat, crawfordGame: boolean): boolean {
  return (
    cube.enabled &&
    !crawfordGame &&
    cube.value < MAX_CUBE &&
    (cube.owner === null || cube.owner === seat)
  );
}

/** The cube after `taker` accepts a double: value doubles, taker owns it. */
export function afterTake(cube: CubeState, taker: Seat): CubeState {
  return { ...cube, value: cube.value * 2, owner: taker };
}