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