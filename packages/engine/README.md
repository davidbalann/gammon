# @gammon/engine

Pure TypeScript backgammon rules shared by the client and the server. No I/O, no clock, no randomness: dice are inputs.

## Board model
- `points[i]` is point `i + 1`. Positive = seat 0 checkers, negative = seat 1.
- Seat 0 moves 24 → 1 (home 1–6). Seat 1 moves 1 → 24 (home 19–24).
- `bar` and `off` are `[seat0, seat1]` counts. Boards are immutable.

## Main API
| Function | Use |
| --- | --- |
| `newGame`, `step` | Game state machine: feed every action through `step` |
| `legalTurns` | All legal full turns for a roll (one per distinct result) |
| `isLegalTurn`, `applyTurn` | Server-side validation of a submitted turn |
| `legalFirstMoves` | Client highlights while a player stages moves |
| `scoreGame`, `afterGame`, `matchWinner` | Results, match score, Crawford rule |
| `toMat` | Export a match for GNU Backgammon |

## Tests
```bash
pnpm --filter @gammon/engine test        # run once (also runs in CI)
pnpm --filter @gammon/engine test:watch  # re-run on save
pnpm --filter @gammon/engine typecheck
```
`selfplay.test.ts` plays 230 seeded random games per run and checks invariants after every turn. Raise `GAMES` for a deeper one-off run.