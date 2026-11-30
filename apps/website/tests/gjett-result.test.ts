import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { POST as guessHandler } from "../routes/api/luke/[dag]/gjett";
import luke01 from "../src/doors/luke-01";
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

async function guess(body: unknown) {
  return guessHandler(
    fakeContext({ path: "/api/luke/1/gjett", params: { dag: "1" }, body }),
  ) as Promise<{ correct: boolean; answer: string | null }>;
}

afterEach(() => {
  state.user = null;
  state.row = null;
  vi.useRealTimers();
});

describe("forsøk for innloggede", () => {
  it("lar et hopp telle, men ikke bli riktig eller vise svaret", async () => {
    at("2026-12-01T10:00");
    state.user = { id: "bruker" };

    expect(await guess({ guess: "", last: true })).toEqual({ correct: false, answer: null });
    expect(state.row).toEqual({ userId: "bruker", day: 1, attempts: 1, solved: false });
  });

  it("gir svaret på siste hopp uten å registrere luken som løst", async () => {
    at("2026-12-01T10:00");
    state.user = { id: "bruker" };
    state.row = { userId: "bruker", day: 1, attempts: 5, solved: false };

    expect(await guess({ guess: "" })).toEqual({ correct: false, answer: luke01.answer.title });
    expect(state.row).toEqual({ userId: "bruker", day: 1, attempts: 6, solved: false });
  });

  it("gir ikke svaret på nytt når et hopp kommer etter at luken er løst", async () => {
    at("2026-12-01T10:00");
    state.user = { id: "bruker" };
    state.row = { userId: "bruker", day: 1, attempts: 2, solved: true };

    expect(await guess({ guess: "" })).toEqual({ correct: false, answer: null });
    expect(state.row).toEqual({ userId: "bruker", day: 1, attempts: 2, solved: true });
  });
});
