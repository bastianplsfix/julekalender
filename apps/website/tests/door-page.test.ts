import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { loader as calendarLoader } from "../pages/index.server";
import type { Props as CalendarProps } from "../pages/index.server";
import { loader as doorLoader } from "../pages/luke/[dag].server";
import type { Props as DoorProps } from "../pages/luke/[dag].server";
import { POST as guessHandler } from "../routes/api/luke/[dag]/gjett";
import luke01 from "../src/doors/luke-01";
import luke02 from "../src/doors/luke-02";
import { at, fakeContext } from "./context";

const ANSWER = luke01.answer.title;

async function loadDoor(dag: string): Promise<DoorProps | Response> {
  return (await doorLoader(fakeContext({ path: `/luke/${dag}`, params: { dag } }))) as
    | DoorProps
    | Response;
}

async function loadCalendar(): Promise<CalendarProps> {
  return (await calendarLoader(fakeContext({ path: "/" }))) as CalendarProps;
}

type GuessResult = { correct: boolean; answer: string | null } | Response;

async function guess(dag: string, body: unknown): Promise<GuessResult> {
  return (await guessHandler(
    fakeContext({ path: `/api/luke/${dag}/gjett`, params: { dag }, body }),
  )) as GuessResult;
}

afterEach(() => {
  vi.useRealTimers();
});

describe("lukesiden", () => {
  it("sender ikke bildene før luken åpner", async () => {
    at("2026-12-01T09:59");
    const result = await loadDoor("1");
    expect(result).toMatchObject({ day: 1, status: "locked" });
    expect(result).not.toHaveProperty("puzzle");
  });

  it("sender bilde-URL-er, men aldri R2-nøklene eller svaret, når luken er åpen", async () => {
    for (const time of ["2026-12-01T10:00", "2026-12-01T15:00", "2026-12-24T12:00"]) {
      at(time);
      const result = await loadDoor("1");
      expect(result).toMatchObject({ status: "open", refreshAt: null });
      expect(result).toHaveProperty(
        "puzzle.frames",
        luke01.frames.map((_key, index) => `/api/luke/1/bilder/${index + 1}`),
      );
      const page = JSON.stringify(result);
      expect(page).not.toContain(ANSWER);
      for (const key of luke01.frames) expect(page).not.toContain(key);
    }
  });

  it("gir 404 for dager uten luke", async () => {
    at("2026-12-24T12:00");
    for (const dag of ["5", "24", "0", "abc", "01x"]) {
      const result = await loadDoor(dag);
      expect(result).toBeInstanceOf(Response);
      expect((result as Response).status).toBe(404);
    }
  });
});

describe("gjett-API-et", () => {
  it("svarer ikke før luken åpner, så svaret ikke kan hentes ut", async () => {
    at("2026-12-01T09:59");
    const result = await guess("1", { guess: ANSWER, last: true });
    expect(result).toBeInstanceOf(Response);
    expect((result as Response).status).toBe(404);
  });

  it("holder svaret hemmelig ved feil gjett", async () => {
    at("2026-12-01T10:00");
    expect(await guess("1", { guess: "Pepperkakehus", last: false })).toEqual({
      correct: false,
      answer: null,
    });
  });

  it("gir svaret ved riktig gjett", async () => {
    at("2026-12-01T10:00");
    expect(await guess("1", { guess: ` ${ANSWER.toUpperCase()}! `, last: false })).toEqual({
      correct: true,
      answer: ANSWER,
    });
  });

  it("gir svaret når siste forsøk er brukt opp", async () => {
    at("2026-12-01T10:00");
    expect(await guess("1", { guess: "", last: true })).toEqual({
      correct: false,
      answer: ANSWER,
    });
  });

  it("tåler ugyldig innhold", async () => {
    at("2026-12-01T10:00");
    expect(await guess("1", null)).toEqual({ correct: false, answer: null });
    expect(await guess("1", { guess: 42 })).toEqual({ correct: false, answer: null });
  });

  it("gir 404 for luker uten oppgave", async () => {
    at("2026-12-03T10:00");
    const result = await guess("3", { guess: "noe", last: true });
    expect((result as Response).status).toBe(404);
  });
});

describe("spørsmål i luke 2", () => {
  const ANSWER_2 = luke02.answer.title;

  it("sender spørsmålet uten fasit, og henter siden på nytt når fasiten kommer", async () => {
    at("2026-12-02T10:00");
    const result = await loadDoor("2");
    expect(result).toMatchObject({
      status: "open",
      puzzle: { type: "question", question: luke02.question, answer: null },
    });
    expect((result as DoorProps & { refreshAt: Date }).refreshAt.toISOString()).toBe(
      "2026-12-02T14:00:00.000Z",
    );
    expect(JSON.stringify(result)).not.toContain(ANSWER_2);
  });

  it("viser fasiten fra klokka 15:00", async () => {
    at("2026-12-02T15:00");
    expect(await loadDoor("2")).toMatchObject({ puzzle: { answer: ANSWER_2 }, refreshAt: null });
  });

  it("sjekker svaret, og gir det bare ved riktig gjett", async () => {
    at("2026-12-02T10:00");
    expect(await guess("2", { guess: "Paris", last: true })).toEqual({
      correct: false,
      answer: null,
    });
    expect(await guess("2", { guess: ANSWER_2.toLowerCase() })).toEqual({
      correct: true,
      answer: ANSWER_2,
    });
  });

  it("svarer ikke før luken åpner", async () => {
    at("2026-12-02T09:59");
    expect(((await guess("2", { guess: ANSWER_2 })) as Response).status).toBe(404);
  });
});

describe("kalendersiden", () => {
  it("viser bare titler på luker som er åpnet", async () => {
    at("2026-12-01T09:00");
    const before = await loadCalendar();
    expect(before.doors[0]).toMatchObject({ day: 1, open: false, title: null, isToday: true });
    expect(before.nextOpensAt?.toISOString()).toBe("2026-12-01T09:00:00.000Z");

    at("2026-12-01T10:00");
    const after = await loadCalendar();
    expect(after.doors[0]).toMatchObject({ day: 1, open: true, title: luke01.title });
    expect(after.doors[1]).toMatchObject({ day: 2, open: false, title: null });
  });
});
