import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { POST as guessHandler } from "../routes/api/luke/[dag]/gjett";
import type { RiddlesContent, RiddlesResult } from "../src/puzzles/riddles/types";
import type { ResultRow } from "../src/results";
import { at, fakeContext } from "./context";

// Luke 8 er en lydgåte. Gåtene testes mot en luke som bare finnes i denne filen.
const riddles = vi.hoisted(
  () =>
    ({
      type: "riddles",
      title: "Hvor skal vi?",
      intro: "Vi skal frem til et sted. Hvilket sted skjuler seg bak hver gåte?",
      mistakes: 4,
      riddles: [
        { text: "Verktøyselskap", answer: { title: "Hammerfest" } },
        { text: "Utsultet holme", answer: { title: "Magerøy", accept: ["Magerøya"] } },
        { text: "Hadde du vannfall i ryggen?", answer: { title: "Bardufoss" } },
      ],
    }) satisfies RiddlesContent,
);

const state = vi.hoisted(() => ({
  user: null as { id: string } | null,
  row: null as ResultRow | null,
  unlimited: false,
}));

vi.mock("../src/doors", () => ({
  doorContent: (day: number) => {
    if (day !== 9) return undefined;
    if (!state.unlimited) return riddles;
    const { mistakes: _mistakes, ...open } = riddles;
    return open;
  },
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

const answers = riddles.riddles.map((riddle) => riddle.answer.title) as [string, string, string];
const limit = riddles.mistakes;

async function guess(body: unknown) {
  return guessHandler(
    fakeContext({ path: "/api/luke/9/gjett", params: { dag: "9" }, body }),
  ) as Promise<RiddlesResult>;
}

afterEach(() => {
  state.user = null;
  state.row = null;
  state.unlimited = false;
  vi.useRealTimers();
});

describe("gåter for innloggede", () => {
  it("bruker ikke et forsøk på en riktig gåte som ikke løser luken", async () => {
    at("2026-12-09T10:00");
    state.user = { id: "bruker" };
    state.row = { userId: "bruker", day: 9, attempts: 1, solved: false };

    expect(await guess({ riddle: 0, guess: answers[0] })).toMatchObject({ partial: true });
    expect(state.row).toEqual({ userId: "bruker", day: 9, attempts: 1, solved: false });
  });

  it("bruker et forsøk på hver feil", async () => {
    at("2026-12-09T10:00");
    state.user = { id: "bruker" };

    expect(await guess({ riddle: 1, guess: "Sørøya" })).toMatchObject({ answer: null });
    expect(state.row).toEqual({ userId: "bruker", day: 9, attempts: 1, solved: false });
  });

  it("gir fasiten på siste feil, selv om klienten ikke sier at det er siste", async () => {
    at("2026-12-09T10:00");
    state.user = { id: "bruker" };
    state.row = { userId: "bruker", day: 9, attempts: limit - 1, solved: false };

    expect(await guess({ riddle: 2, guess: "Narvik", last: false })).toMatchObject({
      answer: answers,
    });
    expect(state.row).toEqual({ userId: "bruker", day: 9, attempts: limit, solved: false });
  });

  it("registrerer luken som løst når den siste gåten løses", async () => {
    at("2026-12-09T10:00");
    state.user = { id: "bruker" };
    state.row = { userId: "bruker", day: 9, attempts: 2, solved: false };

    expect(
      await guess({ riddle: 2, guess: answers[2], found: [answers[0], answers[1]] }),
    ).toMatchObject({ correct: true });
    expect(state.row).toEqual({ userId: "bruker", day: 9, attempts: 3, solved: true });
  });

  it("gir ikke poeng når forsøkene er brukt opp", async () => {
    at("2026-12-09T10:00");
    state.user = { id: "bruker" };
    state.row = { userId: "bruker", day: 9, attempts: limit, solved: false };

    await guess({ riddle: 2, guess: answers[2], found: [answers[0], answers[1]] });
    expect(state.row).toEqual({ userId: "bruker", day: 9, attempts: limit, solved: false });
  });

  it("gir ett poeng når alle tre er løst, også etter mange feil", async () => {
    at("2026-12-09T10:00");
    state.user = { id: "bruker" };
    state.unlimited = true;
    state.row = { userId: "bruker", day: 9, attempts: 20, solved: false };

    expect(await guess({ riddle: 0, guess: "Tromsø", last: true })).toMatchObject({
      answer: null,
      correct: false,
    });
    expect(state.row).toEqual({ userId: "bruker", day: 9, attempts: 21, solved: false });

    expect(await guess({ riddle: 0, guess: answers[0] })).toMatchObject({ partial: true });
    expect(await guess({ riddle: 1, guess: answers[1], found: [answers[0]] })).toMatchObject({
      partial: true,
    });
    expect(
      await guess({ riddle: 2, guess: answers[2], found: [answers[0], answers[1]] }),
    ).toMatchObject({ correct: true });
    expect(state.row).toEqual({ userId: "bruker", day: 9, attempts: 22, solved: true });
  });

  it("gir ikke poeng etter at fasiten er ute klokka 15:00", async () => {
    at("2026-12-09T15:00");
    state.user = { id: "bruker" };

    await guess({ riddle: 2, guess: answers[2], found: [answers[0], answers[1]] });
    expect(state.row).toBeNull();
  });
});
