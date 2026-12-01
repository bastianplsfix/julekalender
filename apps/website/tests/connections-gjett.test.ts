import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { POST as guessHandler } from "../routes/api/luke/[dag]/gjett";
import luke02 from "../src/doors/luke-02";
import type { ConnectionsResult } from "../src/puzzles/connections/types";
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

const [yellow, green, blue, purple] = luke02.answer.groups.map((group) => group.words) as [
  string[],
  string[],
  string[],
  string[],
];
const wrong = [yellow[0], green[0], blue[0], purple[0]];

async function guess(body: unknown) {
  return guessHandler(
    fakeContext({ path: "/api/luke/2/gjett", params: { dag: "2" }, body }),
  ) as Promise<ConnectionsResult>;
}

afterEach(() => {
  state.user = null;
  state.row = null;
  vi.useRealTimers();
});

describe("Connections for innloggede", () => {
  it("bruker ikke et forsøk på en riktig gruppe som ikke løser brettet", async () => {
    at("2026-12-02T10:00");
    state.user = { id: "bruker" };
    state.row = { userId: "bruker", day: 2, attempts: 2, solved: false };

    expect(await guess({ guess: yellow })).toMatchObject({ partial: true });
    expect(state.row).toEqual({ userId: "bruker", day: 2, attempts: 2, solved: false });
  });

  it("bruker et forsøk på hver feil", async () => {
    at("2026-12-02T10:00");
    state.user = { id: "bruker" };

    expect(await guess({ guess: wrong })).toMatchObject({ group: null, answer: null });
    expect(state.row).toEqual({ userId: "bruker", day: 2, attempts: 1, solved: false });
  });

  it("gir fasiten på fjerde feil, selv om klienten ikke sier at det er siste", async () => {
    at("2026-12-02T10:00");
    state.user = { id: "bruker" };
    state.row = { userId: "bruker", day: 2, attempts: 3, solved: false };

    expect(await guess({ guess: wrong, last: false })).toMatchObject({
      answer: luke02.answer,
    });
    expect(state.row).toEqual({ userId: "bruker", day: 2, attempts: 4, solved: false });
  });

  it("registrerer luken som løst når den siste gruppen sendes inn", async () => {
    at("2026-12-02T10:00");
    state.user = { id: "bruker" };
    state.row = { userId: "bruker", day: 2, attempts: 1, solved: false };

    expect(await guess({ guess: purple, found: [yellow, green, blue] })).toMatchObject({
      correct: true,
    });
    expect(state.row).toEqual({ userId: "bruker", day: 2, attempts: 2, solved: true });
  });

  it("gir ikke poeng etter fire feil", async () => {
    at("2026-12-02T10:00");
    state.user = { id: "bruker" };
    state.row = { userId: "bruker", day: 2, attempts: 4, solved: false };

    await guess({ guess: purple, found: [yellow, green, blue] });
    expect(state.row).toEqual({ userId: "bruker", day: 2, attempts: 4, solved: false });
  });

  it("gir ikke poeng etter at fasiten er ute klokka 15:00", async () => {
    at("2026-12-02T15:00");
    state.user = { id: "bruker" };

    expect(await guess({ guess: purple, found: [yellow, green, blue] })).toMatchObject({
      correct: true,
    });
    expect(state.row).toBeNull();
  });
});
