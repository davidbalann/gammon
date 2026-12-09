import { describe, it, expect } from "vitest";
import { newGame, step, type GameState } from "./game";
import { legalTurns, type Dice } from "./turns";
import { isLegalTurn, legalFirstMoves } from "./validate";
import { assertValidBoard, pipCount, opponent } from "./board";
import { canDouble } from "./cube";
import { KIND_POINTS } from "./scoring";
import type { Move } from "./moves";
import { mulberry32, rollDie } from "./test-utils";

const GAMES = 200;      // raise locally (e.g. 10_000) for a deeper run
const MAX_TURNS = 2000;  // a game longer than this means something is stuck

/** Fail with the seed in the message, so the exact game can be replayed. */
function check(cond: boolean, seed: number, msg: string): void {
  if (!cond) throw new Error(`seed ${seed}: ${msg}`);
}

const sameMove = (a: Move, b: Move) => a.from === b.from && a.to === b.to && a.die === b.die;

/** Play one complete random game, checking invariants after every turn. */
function playRandomGame(seed: number, checkHighlights = false): { final: GameState; turns: number; log: string[] } {
  const rng = mulberry32(seed);
  const roll = (): Dice => [rollDie(rng), rollDie(rng)];
  const log: string[] = [];

  let s = newGame({ cube: true });
  while (s.phase === "opening") s = step(s, { type: "openingRoll", dice: roll() });

  let turns = 0;
  while (s.phase !== "gameOver") {
    check(++turns <= MAX_TURNS, seed, "game did not end");

    if (s.phase === "awaitRoll") {
      // Occasionally exercise the cube: double, then take (80%) or drop.
      if (canDouble(s.cube, s.turn, s.crawford) && rng() < 0.03) {
        s = step(s, { type: "double" });
        s = step(s, { type: rng() < 0.8 ? "take" : "drop" });
        log.push(`cube ${s.cube.value}`);
        continue;
      }
      s = step(s, { type: "roll", dice: roll() });
    }

    if (s.phase !== "awaitMoves" || s.dice === null) continue;
    const { board, turn: seat, dice } = s;

    // Pick a random legal turn and verify the validator agrees.
    const options = legalTurns(board, seat, dice);
    const chosen = options[Math.floor(rng() * options.length)];
    check(isLegalTurn(board, seat, dice, chosen), seed, "legalTurns produced a turn isLegalTurn rejects");

    // Every step of the chosen turn must be offered as a UI highlight.
    if (checkHighlights) {
      for (let i = 0; i < chosen.length; i++) {
        const offered = legalFirstMoves(board, seat, dice, chosen.slice(0, i));
        check(offered.some((m) => sameMove(m, chosen[i])), seed, `move ${i} of a legal turn was not highlighted`);
      }
    }

    const moverBefore = pipCount(board, seat);
    const oppBefore = pipCount(board, opponent(seat));
    s = step(s, { type: "play", turn: chosen });

    // Invariants after every turn.
    assertValidBoard(s.board); // 15 checkers each, 24 points
    const moverAfter = pipCount(s.board, seat);
    const oppAfter = pipCount(s.board, opponent(seat));
    if (chosen.length > 0) check(moverAfter < moverBefore, seed, "mover's pip count did not go down");
    else check(moverAfter === moverBefore, seed, "a pass changed the mover's pip count");
    check(oppAfter >= oppBefore, seed, "opponent's pip count went down on my turn");

    log.push(`${dice.join("-")}: ${chosen.map((m) => `${m.from}/${m.to}`).join(" ")}`);
  }
  return { final: s, turns, log };
}

describe("self-play property tests", () => {
  it(`${GAMES} random games end with a valid result`, () => {
    const kinds = { single: 0, gammon: 0, backgammon: 0 };
    for (let seed = 1; seed <= GAMES; seed++) {
      const { final } = playRandomGame(seed);
      const r = final.result;
      check(r !== null, seed, "game over without a result");
      if (!r) continue;
      kinds[r.kind]++;
      if (final.board.off[r.winner] === 15) {
        check(r.points === KIND_POINTS[r.kind] * final.cube.value, seed, "points do not match kind x cube");
      } else {
        // The game ended by a dropped double: worth the cube value before the double.
        check(r.kind === "single" && r.points === final.cube.value, seed, "bad result for a dropped double");
      }
    }
    // Random play should produce every kind of result at least once.
    expect(kinds.single).toBeGreaterThan(0);
    expect(kinds.gammon).toBeGreaterThan(0);
    expect(kinds.backgammon).toBeGreaterThan(0);
  }, 120_000);

  it("every move of every legal turn is offered as a highlight", () => {
    for (let seed = 1; seed <= 30; seed++) playRandomGame(seed, true);
  }, 120_000);

  it("the same seed replays the exact same game", () => {
    expect(playRandomGame(42).log).toEqual(playRandomGame(42).log);
  });
});