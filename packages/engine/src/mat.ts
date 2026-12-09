import type { Seat } from "./types";
import { checkersAt, initialBoard, opponent } from "./board";
import { applyMove, type Move } from "./moves";
import type { Dice, Turn } from "./turns";
import type { GameResult } from "./scoring";

/** One thing that happened in a game, in the order it happened. */
export type MatEvent =
  | { readonly type: "move"; readonly seat: Seat; readonly dice: Dice; readonly turn: Turn }
  | { readonly type: "double"; readonly seat: Seat; readonly value: number }
  | { readonly type: "take"; readonly seat: Seat }
  | { readonly type: "drop"; readonly seat: Seat };

export interface MatGameRecord {
  readonly events: readonly MatEvent[];
  readonly result: GameResult | null; // null if the game was not finished
}

export interface MatMatch {
  readonly length: number;                 // match length in points
  readonly names: readonly [string, string];
  readonly games: readonly MatGameRecord[];
}

const COLUMN = 30; // width of the left (seat 0) column

/** .mat files number points from each player's own side: 24 = farthest, 25 = bar, 0 = off. */
function own(seat: Seat, p: number | "bar" | "off"): number {
  if (p === "bar") return 25;
  if (p === "off") return 0;
  return seat === 0 ? p : 25 - p;
}

/** Writes a match in the GNU Backgammon / Jellyfish .mat text format. */
export function toMat(match: MatMatch): string {
  const out: string[] = [` ${match.length} point match`, ""];
  const score: [number, number] = [0, 0];

  match.games.forEach((game, g) => {
    out.push(` Game ${g + 1}`);
    const left = ` ${match.names[0]} : ${score[0]}`;
    out.push(`${left.padEnd(COLUMN + 6)}${match.names[1]} : ${score[1]}`);

    // Lay events out in two columns: seat 0 on the left, seat 1 on the right.
    const lines: { left: string; right: string }[] = [];
    const place = (seat: Seat, text: string) => {
      const last = lines[lines.length - 1];
      if (seat === 1 && last && last.right === "") last.right = text;
      else if (seat === 0) lines.push({ left: text, right: "" });
      else lines.push({ left: "", right: text });
    };

    let board = initialBoard();
    for (const e of game.events) {
      if (e.type === "move") {
        const parts = e.turn.map((m: Move) => {
          const hit = m.to !== "off" && checkersAt(board, m.to, opponent(e.seat)) === 1;
          board = applyMove(board, e.seat, m);
          return `${own(e.seat, m.from)}/${own(e.seat, m.to)}${hit ? "*" : ""}`;
        });
        const [hi, lo] = [...e.dice].sort((a, b) => b - a);
        place(e.seat, `${hi}${lo}: ${parts.join(" ")}`.trimEnd());
      } else if (e.type === "double") {
        place(e.seat, `Doubles => ${e.value}`);
      } else if (e.type === "take") {
        place(e.seat, "Takes");
      } else {
        place(e.seat, "Drops");
      }
    }

    if (game.result) {
      const r = game.result;
      score[r.winner] += r.points;
      const matchOver = score[r.winner] >= match.length;
      place(r.winner, `Wins ${r.points} point${r.points === 1 ? "" : "s"}${matchOver ? " and the match" : ""}`);
    }

    lines.forEach((l, i) => {
      out.push(`${String(i + 1).padStart(3)}) ${l.left.padEnd(COLUMN)}${l.right}`.trimEnd());
    });
    out.push("");
  });

  return out.join("\n");
}