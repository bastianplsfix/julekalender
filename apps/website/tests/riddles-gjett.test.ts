import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { POST as guessHandler } from "../routes/api/luke/[dag]/gjett";
import luke08 from "../src/doors/luke-08";
import type { RiddlesResult } from "../src/puzzles/riddles/types";
import type { ResultRow } from "../src/results";
import { at, fakeContext } from "./context";

const state = vi.hoisted(() => ({
  user: null as { id: string } | null,
  row: null as ResultRow | null,
}));

vi.mock("void/auth", () => ({
  getUser: () => state.user,
}));

vi.mock("../src/results", () => ({
  findResult: async (userId: string, day: number) =>
    state.row?.userId === userId && state.row.day === day ? state.row : null,
  saveResult: async (row: ResultRow) => {
    state.row = row;
  },
}));

const answers = luke08.riddles.map((riddle) => riddle.answer.title) as [string, string, string];
const limit = luke08.mistakes;

async function guess(body: unknown) {
  return guessHandler(
    fakeContext({ path: "/api/luke/8/gjett", params: { dag: "8" }, body }),
  ) as Promise<RiddlesResult>;
}

afterEach(() => {
  state.user = null;
  state.row = null;
  vi.useRealTimers();
});

describe("gåter for innloggede", () => {
  it("bruker ikke et forsøk på en riktig gåte som ikke løser luken", async () => {
    at("2026-12-08T10:00");
    state.user = { id: "bruker" };
    state.row = { userId: "bruker", day: 8, attempts: 1, solved: false };

    expect(await guess({ riddle: 0, guess: answers[0] })).toMatchObject({ partial: true });
    expect(state.row).toEqual({ userId: "bruker", day: 8, attempts: 1, solved: false });
  });

  it("bruker et forsøk på hver feil", async () => {
    at("2026-12-08T10:00");
    state.user = { id: "bruker" };

    expect(await guess({ riddle: 1, guess: "Sørøya" })).toMatchObject({ answer: null });
    expect(state.row).toEqual({ userId: "bruker", day: 8, attempts: 1, solved: false });
  });

  it("gir fasiten på siste feil, selv om klienten ikke sier at det er siste", async () => {
    at("2026-12-08T10:00");
    state.user = { id: "bruker" };
    state.row = { userId: "bruker", day: 8, attempts: limit - 1, solved: false };

    expect(await guess({ riddle: 2, guess: "Narvik", last: false })).toMatchObject({
      answer: answers,
    });
    expect(state.row).toEqual({ userId: "bruker", day: 8, attempts: limit, solved: false });
  });

  it("registrerer luken som løst når den siste gåten løses", async () => {
    at("2026-12-08T10:00");
    state.user = { id: "bruker" };
    state.row = { userId: "bruker", day: 8, attempts: 2, solved: false };

    expect(
      await guess({ riddle: 2, guess: answers[2], found: [answers[0], answers[1]] }),
    ).toMatchObject({ correct: true });
    expect(state.row).toEqual({ userId: "bruker", day: 8, attempts: 3, solved: true });
  });

  it("gir ikke poeng når forsøkene er brukt opp", async () => {
    at("2026-12-08T10:00");
    state.user = { id: "bruker" };
    state.row = { userId: "bruker", day: 8, attempts: limit, solved: false };

    await guess({ riddle: 2, guess: answers[2], found: [answers[0], answers[1]] });
    expect(state.row).toEqual({ userId: "bruker", day: 8, attempts: limit, solved: false });
  });

  it("gir ikke poeng etter at fasiten er ute klokka 15:00", async () => {
    at("2026-12-08T15:00");
    state.user = { id: "bruker" };

    await guess({ riddle: 2, guess: answers[2], found: [answers[0], answers[1]] });
    expect(state.row).toBeNull();
  });
});
