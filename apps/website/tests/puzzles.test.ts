import { describe, expect, it } from "vite-plus/test";
import luke03 from "../src/doors/luke-03";
import type { ConnectionsContent } from "../src/puzzles/connections/types";
import type { FramesContent } from "../src/puzzles/frames/types";
import type { QuestionContent } from "../src/puzzles/question/types";
import { checkGuess, imageKeys, toPublic, validate } from "../src/puzzles/server";
import type { PuzzleContext } from "../src/puzzles/types";

const before: PuzzleContext = {
  day: 7,
  answerAt: new Date("2026-12-07T14:00:00Z"),
  answerRevealed: false,
};
const after: PuzzleContext = { ...before, answerRevealed: true };

const frames: FramesContent = {
  type: "frames",
  title: "Julefilmen",
  intro: "Hvilken film?",
  frames: ["luke-07/1", "luke-07/2", "luke-07/3"],
  answer: { title: "Hjem alene", accept: ["Home Alone"] },
};

const question: QuestionContent = {
  type: "question",
  title: "Dagens spørsmål",
  intro: "",
  question: "Hva heter nissens rein med rød nese?",
  answer: { title: "Rudolf", accept: ["Rudolph"] },
};

describe("bildegåte", () => {
  it("sender bilde-URL-er, men aldri R2-nøkler eller svaret", () => {
    for (const context of [before, after]) {
      const { puzzle, refreshAt } = toPublic(frames, context);
      expect(puzzle).toMatchObject({
        frames: ["/api/luke/7/bilder/1", "/api/luke/7/bilder/2", "/api/luke/7/bilder/3"],
      });
      expect(JSON.stringify(puzzle)).not.toMatch(/Hjem alene|luke-07/);
      expect(refreshAt).toBeNull();
    }
  });

  it("gir svaret ved riktig gjett eller siste forsøk", () => {
    expect(checkGuess(frames, { guess: "home alone" })).toEqual({
      correct: true,
      answer: "Hjem alene",
    });
    expect(checkGuess(frames, { guess: "Grinchen" })).toEqual({ correct: false, answer: null });
    expect(checkGuess(frames, { guess: "", last: true })).toEqual({
      correct: false,
      answer: "Hjem alene",
    });
  });

  it("har bildene i R2", () => {
    expect(imageKeys(frames)).toEqual(frames.frames);
  });

  it("finner feil i innholdet", () => {
    expect(validate({ ...frames, frames: ["luke-07/1"] })).toHaveLength(1);
    expect(validate({ ...frames, frames: ["luke-07/1", "Luke 7/2.jpg"] })).toHaveLength(1);
    expect(validate({ ...frames, answer: { title: "!!!" } })).toHaveLength(1);
  });
});

describe("spørsmål", () => {
  it("sender spørsmålet, og fasiten først når den er ute", () => {
    const hidden = toPublic(question, before);
    expect(hidden.puzzle).toMatchObject({ question: question.question, answer: null });
    expect(JSON.stringify(hidden.puzzle)).not.toContain("Rudolf");
    expect(hidden.refreshAt).toEqual(before.answerAt);

    const shown = toPublic(question, after);
    expect(shown.puzzle).toMatchObject({ answer: "Rudolf" });
    expect(shown.refreshAt).toBeNull();
  });

  it("gir svaret bare ved riktig gjett", () => {
    expect(checkGuess(question, { guess: "rudolph" })).toEqual({ correct: true, answer: "Rudolf" });
    expect(checkGuess(question, { guess: "Komet" })).toEqual({ correct: false, answer: null });
    expect(checkGuess(question, { guess: "", last: true })).toEqual({
      correct: false,
      answer: null,
    });
  });

  it("har ingen bilder", () => {
    expect(imageKeys(question)).toEqual([]);
  });

  it("finner feil i innholdet", () => {
    expect(validate({ ...question, question: " " })).toHaveLength(1);
    expect(validate({ ...question, answer: { title: "Rudolf", accept: [""] } })).toHaveLength(1);
  });
});

describe("connections", () => {
  const content: ConnectionsContent = luke03;

  it("sender fasiten først når den er ute", () => {
    const hidden = toPublic(content, before);
    expect(hidden.puzzle).toMatchObject({ answer: null });
    expect(hidden.refreshAt).toEqual(before.answerAt);

    const shown = toPublic(content, after);
    expect(shown.puzzle).toMatchObject({ answer: content.answer });
    expect(shown.refreshAt).toBeNull();
  });

  const [yellow, green, blue, purple] = content.answer.groups.map((group) => group.words) as [
    string[],
    string[],
    string[],
    string[],
  ];

  it("godtar en riktig gruppe som delsvar, uansett rekkefølge på ordene", () => {
    expect(checkGuess(content, { guess: [...yellow].reverse() })).toEqual({
      correct: false,
      partial: true,
      group: content.answer.groups[0],
      oneAway: false,
      answer: null,
    });
  });

  it("sier fra når tre av fire ord hører sammen", () => {
    const guess = [...yellow.slice(0, 3), green[0]];
    expect(checkGuess(content, { guess })).toMatchObject({
      correct: false,
      partial: false,
      group: null,
      oneAway: true,
    });
    expect(
      checkGuess(content, { guess: [yellow[0], yellow[1], green[0], green[1]] }),
    ).toMatchObject({ group: null, oneAway: false });
  });

  it("er løst når den siste gruppen sendes inn, og gir da hele fasiten", () => {
    expect(checkGuess(content, { guess: purple, found: [yellow, green, blue] })).toEqual({
      correct: true,
      partial: false,
      group: content.answer.groups[3],
      oneAway: false,
      answer: content.answer,
    });
  });

  it("teller bare funnede grupper som stemmer med fasiten", () => {
    const forged = [yellow, [...green.slice(0, 3), blue[0]], [...blue.slice(1), green[3]]];
    expect(checkGuess(content, { guess: purple, found: forged })).toMatchObject({
      correct: false,
      partial: true,
    });
    expect(checkGuess(content, { guess: purple, found: [yellow, yellow, yellow] })).toMatchObject({
      correct: false,
    });
  });

  it("gir fasiten etter siste feil, men ikke når siste forsøk er en riktig gruppe", () => {
    const wrong = [yellow[0], green[0], blue[0], purple[0]];
    expect(checkGuess(content, { guess: wrong, last: true })).toMatchObject({
      answer: content.answer,
    });
    expect(checkGuess(content, { guess: yellow, last: true })).toMatchObject({ answer: null });
  });

  it("regner ugyldige gjett som feil", () => {
    for (const guess of ["SLEDE", [yellow[0], yellow[0], yellow[1], yellow[2]], yellow.slice(1)]) {
      expect(checkGuess(content, { guess })).toMatchObject({ correct: false, group: null });
    }
  });

  it("finner feil i innholdet", () => {
    expect(validate({ ...content, words: content.words.slice(1) }).length).toBeGreaterThan(0);
    const [first, ...rest] = content.answer!.groups;
    expect(
      validate({ ...content, answer: { groups: [{ ...first!, color: "green" }, ...rest] } }),
    ).toContain("Fasiten må ha én gruppe i hver farge: gul, grønn, blå og lilla");
  });
});
