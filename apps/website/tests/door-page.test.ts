import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { loader as calendarLoader } from "../pages/index.server";
import type { Props as CalendarProps } from "../pages/index.server";
import { loader as doorLoader } from "../pages/luke/[dag].server";
import type { Props as DoorProps } from "../pages/luke/[dag].server";
import { POST as guessHandler } from "../routes/api/luke/[dag]/gjett";
import luke01 from "../src/doors/luke-01";
import luke14 from "../src/doors/luke-14";
import luke03 from "../src/doors/luke-03";
import luke07 from "../src/doors/luke-07";
import luke04 from "../src/doors/luke-04";
import luke08 from "../src/doors/luke-08";
import luke21 from "../src/doors/luke-21";
import { at, fakeContext } from "./context";

const FRAMES = luke01.answer.title;
const QUESTION = luke03.answer.title;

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
      expect(page).not.toContain(FRAMES);
      for (const key of luke01.frames) expect(page).not.toContain(key);
    }
  });

  it("sender stedsgåtene i luke 9 uten svarene", async () => {
    at("2026-12-09T10:00");
    const result = await loadDoor("9");
    expect(result).toMatchObject({
      status: "open",
      attemptLimit: null,
      puzzle: {
        type: "riddles",
        title: "Vi skal frem til et sted",
        riddles: ["Verktøyselskap", "Utsultet holme", "Hadde du vannfall i ryggen?"],
        answer: null,
      },
    });
    expect(JSON.stringify(result)).not.toMatch(/Hammerfest|Magerøy|Bardufoss/);
  });

  it("sender rebusen i luke 14 uten svarene", async () => {
    at("2026-12-14T10:00");
    const result = await loadDoor("14");
    expect(result).toMatchObject({
      status: "open",
      attemptLimit: null,
      puzzle: {
        type: "riddles",
        title: "Emoji-rebus",
        riddles: luke14.riddles.map((riddle) => riddle.text),
        answer: null,
      },
    });
    const page = JSON.stringify(result);
    for (const riddle of luke14.riddles) expect(page).not.toContain(riddle.answer.title);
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
    const result = await guess("1", { guess: FRAMES, last: true });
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
    expect(await guess("1", { guess: "boratt", last: false })).toEqual({
      correct: true,
      answer: FRAMES,
    });
  });

  it("gir svaret når siste forsøk er brukt opp", async () => {
    at("2026-12-01T10:00");
    expect(await guess("1", { guess: "", last: true })).toEqual({
      correct: false,
      answer: FRAMES,
    });
  });

  it("tåler ugyldig innhold", async () => {
    at("2026-12-01T10:00");
    expect(await guess("1", null)).toEqual({ correct: false, answer: null });
    expect(await guess("1", { guess: 42 })).toEqual({ correct: false, answer: null });
  });

  it("gir 404 for luker uten oppgave", async () => {
    at("2026-12-22T10:00");
    const result = await guess("22", { guess: "noe", last: true });
    expect((result as Response).status).toBe(404);
  });

  it("holder stedene hemmelig til alle tre er riktige", async () => {
    at("2026-12-09T10:00");
    expect(await guess("9", { riddle: 0, guess: "Tromsø", last: true })).toMatchObject({
      correct: false,
      solved: null,
      answer: null,
    });
    expect(
      await guess("9", { riddle: 2, guess: "Bardufoss", found: ["Hammerfest", "Magerøy"] }),
    ).toMatchObject({
      correct: true,
      solved: "Bardufoss",
      answer: ["Hammerfest", "Magerøy", "Bardufoss"],
    });
  });
});

describe("bildegåte i luke 7", () => {
  const film = luke07.answer.title;

  it("sender bilde-URL-er, men aldri nøklene eller svaret", async () => {
    at("2026-12-07T09:59");
    expect(await loadDoor("7")).toMatchObject({ day: 7, status: "locked" });

    at("2026-12-07T10:00");
    const result = await loadDoor("7");
    expect(result).toMatchObject({
      status: "open",
      puzzle: {
        type: "frames",
        frames: luke07.frames.map((_key, index) => `/api/luke/7/bilder/${index + 1}`),
      },
    });
    const page = JSON.stringify(result);
    expect(page).not.toContain(film);
    for (const key of luke07.frames) expect(page).not.toContain(key);
  });

  it("gir svaret bare når det er gjettet eller forsøkene er brukt opp", async () => {
    at("2026-12-07T10:00");
    expect(await guess("7", { guess: "Skyfall" })).toEqual({ correct: false, answer: null });
    expect(await guess("7", { guess: film })).toEqual({ correct: true, answer: film });
  });
});

describe("lydgåte i luke 4", () => {
  const song = luke04.answer.title;

  it("sender lengdene, men aldri sangen, sporet eller lenken", async () => {
    at("2026-12-04T09:59");
    expect(await loadDoor("4")).toMatchObject({ day: 4, status: "locked" });

    at("2026-12-04T10:00");
    const result = await loadDoor("4");
    expect(result).toMatchObject({
      status: "open",
      refreshAt: null,
      puzzle: {
        type: "audio",
        clips: [],
        preview: { href: "/api/luke/4/forhandsvisning", lengths: [1, 2, 4, 7, 11, 16] },
      },
    });
    expect(JSON.stringify(result)).not.toMatch(
      new RegExp(`${song}|1390562683|music\\.apple|itunes`),
    );
  });

  it("gir sangen og lenken bare når svaret vises", async () => {
    at("2026-12-04T10:00");
    expect(await guess("4", { guess: "Du hast" })).toEqual({ correct: false, answer: null });
    expect(await guess("4", { guess: song })).toEqual({
      correct: true,
      answer: song,
      listen: luke04.preview?.listen,
    });
  });
});

describe("spørsmål i luke 3", () => {
  it("sender spørsmålet uten fasit, og henter siden på nytt når fasiten kommer", async () => {
    at("2026-12-03T10:00");
    const result = await loadDoor("3");
    expect(result).toMatchObject({
      status: "open",
      puzzle: { type: "question", question: luke03.question, fields: 3, answer: null },
    });
    expect((result as DoorProps & { refreshAt: Date }).refreshAt.toISOString()).toBe(
      "2026-12-03T14:00:00.000Z",
    );
    expect(JSON.stringify(result)).not.toContain(QUESTION);
  });

  it("viser fasiten fra klokka 15:00", async () => {
    at("2026-12-03T15:00");
    expect(await loadDoor("3")).toMatchObject({ puzzle: { answer: QUESTION }, refreshAt: null });
  });

  it("sjekker svaret, og gir det bare ved riktig gjett", async () => {
    at("2026-12-03T10:00");
    expect(await guess("3", { parts: ["2", "4", "9"] })).toEqual({
      correct: false,
      answer: null,
    });
    expect(await guess("3", { parts: ["8", "3", "3"] })).toEqual({
      correct: true,
      answer: QUESTION,
    });
  });

  it("svarer ikke før luken åpner", async () => {
    at("2026-12-03T09:59");
    expect(((await guess("3", { guess: QUESTION })) as Response).status).toBe(404);
  });
});

describe("lydgåte i luke 8", () => {
  const song = luke08.answer.title;

  it("sender lengdene, men aldri sangen, sporet eller lenken", async () => {
    at("2026-12-08T09:59");
    expect(await loadDoor("8")).toMatchObject({ day: 8, status: "locked" });

    at("2026-12-08T10:00");
    const result = await loadDoor("8");
    expect(result).toMatchObject({
      status: "open",
      refreshAt: null,
      puzzle: {
        type: "audio",
        clips: [],
        preview: { href: "/api/luke/8/forhandsvisning", lengths: [1, 2, 4, 7, 11, 16], start: 0 },
      },
    });
    expect(JSON.stringify(result)).not.toMatch(
      new RegExp(`${song}|1876279184|music\\.apple|itunes`, "i"),
    );
  });

  it("gir sangen og lenken bare når svaret vises", async () => {
    at("2026-12-08T10:00");
    expect(await guess("8", { guess: "Engel" })).toEqual({ correct: false, answer: null });
    expect(await guess("8", { guess: song })).toEqual({
      correct: true,
      answer: song,
      listen: luke08.preview?.listen,
    });
  });
});

describe("lydgåte i luke 21", () => {
  const song = luke21.answer.title;

  it("starter ti sekunder inn, uten å røpe sangen", async () => {
    at("2026-12-21T09:59");
    expect(await loadDoor("21")).toMatchObject({ day: 21, status: "locked" });

    at("2026-12-21T10:00");
    const result = await loadDoor("21");
    expect(result).toMatchObject({
      status: "open",
      puzzle: {
        type: "audio",
        clips: [],
        preview: { href: "/api/luke/21/forhandsvisning", lengths: [1, 2, 4, 7, 11, 20], start: 10 },
      },
    });
    expect(JSON.stringify(result)).not.toMatch(
      new RegExp(`${song}|1669409103|music\\.apple|itunes`, "i"),
    );
  });

  it("gir sangen og lenken bare når svaret vises", async () => {
    at("2026-12-21T10:00");
    expect(await guess("21", { guess: "Engel" })).toEqual({ correct: false, answer: null });
    expect(await guess("21", { guess: song })).toEqual({
      correct: true,
      answer: song,
      listen: luke21.preview?.listen,
    });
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
