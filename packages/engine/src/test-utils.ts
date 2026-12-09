import type { Board } from "./types";

type Spec = {
  s0?: Record<number, number>; // point -> count for seat 0
  s1?: Record<number, number>; // point -> count for seat 1
  bar?: [number, number];
};

export function boardFrom(spec: Spec): Board {
  const points = new Array<number>(24).fill(0);
  let on0 = 0;
  let on1 = 0;
  for (const [p, n] of Object.entries(spec.s0 ?? {})) {
    points[Number(p) - 1] = n;
    on0 += n;
  }
  for (const [p, n] of Object.entries(spec.s1 ?? {})) {
    points[Number(p) - 1] = -n;
    on1 += n;
  }
  const bar = spec.bar ?? [0, 0];
  return { points, bar, off: [15 - on0 - bar[0], 15 - on1 - bar[1]] };
}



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