import { describe, expect, it } from "vite-plus/test";
import luke02 from "../src/doors/luke-02";
import type { AudioContent } from "../src/puzzles/audio/types";
import type { ConnectionsContent } from "../src/puzzles/connections/types";
import type { FramesContent } from "../src/puzzles/frames/types";
import type { QuestionContent } from "../src/puzzles/question/types";
import type { RiddlesContent } from "../src/puzzles/riddles/types";
import {
  attemptLimit,
  audioKeys,
  checkGuess,
  countsForScore,
  imageKeys,
  toPublic,
  validate,
} from "../src/puzzles/server";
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

const audio: AudioContent = {
  type: "audio",
  title: "Julesangen",
  intro: "Hvilken sang?",
  clips: ["luke-07/1", "luke-07/2", "luke-07/3"],
  answer: { title: "Last Christmas" },
};

describe("lydgåte", () => {
  it("sender klipp-URL-er, men aldri R2-nøkler eller svaret", () => {
    for (const context of [before, after]) {
      const { puzzle, refreshAt } = toPublic(audio, context);
      expect(puzzle).toMatchObject({
        clips: ["/api/luke/7/lyd/1", "/api/luke/7/lyd/2", "/api/luke/7/lyd/3"],
      });
      expect(JSON.stringify(puzzle)).not.toMatch(/Last Christmas|luke-07/);
      expect(refreshAt).toBeNull();
    }
  });

  it("gir svaret ved riktig gjett eller siste forsøk", () => {
    expect(checkGuess(audio, { guess: "last christmas" })).toEqual({
      correct: true,
      answer: "Last Christmas",
    });
    expect(checkGuess(audio, { guess: "Jingle Bells" })).toEqual({ correct: false, answer: null });
    expect(checkGuess(audio, { guess: "", last: true })).toEqual({
      correct: false,
      answer: "Last Christmas",
    });
  });

  it("har ett forsøk per klipp, og klippene som lyd, ikke som bilder", () => {
    expect(attemptLimit(audio)).toBe(3);
    expect(audioKeys(audio)).toEqual(audio.clips);
    expect(imageKeys(audio)).toEqual([]);
    expect(audioKeys(frames)).toEqual([]);
  });

  it("finner feil i innholdet", () => {
    expect(validate(audio)).toEqual([]);
    expect(validate({ ...audio, clips: ["luke-07/1"] })).toHaveLength(1);
    expect(validate({ ...audio, clips: ["luke-07/1", "luke-07/1"] })).toHaveLength(1);
    expect(validate({ ...audio, clips: ["luke-07/1", "Luke 7/2.mp3"] })).toHaveLength(1);
  });
});

const preview: AudioContent = {
  type: "audio",
  title: "Hva hører du?",
  intro: "Hvilken sang?",
  preview: {
    trackId: 1390562683,
    lengths: [1, 2, 4, 7, 11, 16],
    listen: "https://music.apple.com/no/album/engel/1390562159?i=1390562683",
  },
  answer: { title: "Engel", accept: ["Rammstein Engel"] },
};

describe("forhåndsvisning", () => {
  it("sender lengdene, men aldri låta, sporet eller lenken", () => {
    for (const context of [before, after]) {
      const { puzzle, refreshAt } = toPublic(preview, context);
      expect(puzzle).toMatchObject({
        clips: [],
        preview: {
          href: "/api/luke/7/forhandsvisning",
          lengths: [1, 2, 4, 7, 11, 16],
        },
      });
      expect(JSON.stringify(puzzle)).not.toMatch(/Engel|1390562683|music\.apple|itunes/);
      expect(refreshAt).toBeNull();
    }
  });

  it("gir svaret og lenken ved riktig gjett eller siste forsøk", () => {
    expect(checkGuess(preview, { guess: "engel" })).toEqual({
      correct: true,
      answer: "Engel",
      listen: preview.preview?.listen,
    });
    expect(checkGuess(preview, { guess: "Du hast" })).toEqual({ correct: false, answer: null });
    expect(checkGuess(preview, { guess: "", last: true })).toEqual({
      correct: false,
      answer: "Engel",
      listen: preview.preview?.listen,
    });
  });

  it("har ett forsøk per lengde, og ingen filer i R2", () => {
    expect(attemptLimit(preview)).toBe(6);
    expect(audioKeys(preview)).toEqual([]);
  });

  it("finner feil i forhåndsvisningen", () => {
    expect(validate(preview)).toEqual([]);
    expect(validate({ ...preview, clips: ["luke-07/1", "luke-07/2"] })).toHaveLength(1);
    expect(validate({ ...audio, clips: undefined })).toHaveLength(1);
    const source = preview.preview;
    if (!source) throw new Error("mangler forhåndsvisning");
    expect(validate({ ...preview, preview: { ...source, lengths: [1] } })).toHaveLength(1);
    expect(validate({ ...preview, preview: { ...source, lengths: [4, 2] } })).toHaveLength(1);
    expect(validate({ ...preview, preview: { ...source, lengths: [1, 31] } })).toHaveLength(1);
    expect(
      validate({ ...preview, preview: { ...source, start: 10, lengths: [1, 21] } }),
    ).toHaveLength(1);
    expect(
      validate({ ...preview, preview: { ...source, listen: "https://example.com/engel" } }),
    ).toHaveLength(1);
  });
});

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

const riddles: RiddlesContent = {
  type: "riddles",
  title: "Stedsgåter",
  intro: "",
  mistakes: 4,
  riddles: [
    { text: "Verktøyselskap", answer: { title: "Hammerfest" } },
    { text: "Utsultet holme", answer: { title: "Magerøy", accept: ["Magerøya"] } },
    { text: "Hadde du vannfall i ryggen?", answer: { title: "Bardufoss" } },
  ],
};

describe("gåter", () => {
  it("sender gåtene, og fasiten først når den er ute", () => {
    const hidden = toPublic(riddles, before);
    expect(hidden.puzzle).toMatchObject({
      riddles: ["Verktøyselskap", "Utsultet holme", "Hadde du vannfall i ryggen?"],
      answer: null,
    });
    expect(JSON.stringify(hidden.puzzle)).not.toMatch(/Hammerfest|Magerøy|Bardufoss/);
    expect(hidden.refreshAt).toEqual(before.answerAt);

    const shown = toPublic(riddles, after);
    expect(shown.puzzle).toMatchObject({ answer: ["Hammerfest", "Magerøy", "Bardufoss"] });
    expect(JSON.stringify(shown.puzzle)).not.toContain("Magerøya");
    expect(shown.refreshAt).toBeNull();
  });

  it("godtar en riktig gåte som delsvar, uten å vise de andre svarene", () => {
    expect(checkGuess(riddles, { riddle: 1, guess: "magerøya" })).toEqual({
      correct: false,
      partial: true,
      solved: "Magerøy",
      answer: null,
    });
    expect(checkGuess(riddles, { riddle: 0, guess: "Magerøy" })).toEqual({
      correct: false,
      partial: false,
      solved: null,
      answer: null,
    });
  });

  it("er løst når siste gåte er riktig og de andre er løst", () => {
    expect(
      checkGuess(riddles, { riddle: 2, guess: "bardufoss", found: ["Hammerfest", "Magerøy"] }),
    ).toEqual({
      correct: true,
      partial: false,
      solved: "Bardufoss",
      answer: ["Hammerfest", "Magerøy", "Bardufoss"],
    });
  });

  it("godtar ikke løste gåter som ikke stemmer, så `found` kan ikke brukes til å jukse", () => {
    for (const found of [["Hammerfest", "Oslo"], ["Hammerfest"], "Hammerfest", null]) {
      expect(checkGuess(riddles, { riddle: 2, guess: "Bardufoss", found })).toMatchObject({
        correct: false,
        partial: true,
        answer: null,
      });
    }
  });

  it("gir fasiten etter siste feil, men ikke når siste forsøk er riktig", () => {
    expect(checkGuess(riddles, { riddle: 0, guess: "Tromsø", last: true })).toMatchObject({
      correct: false,
      answer: ["Hammerfest", "Magerøy", "Bardufoss"],
    });
    expect(checkGuess(riddles, { riddle: 0, guess: "Hammerfest", last: true })).toMatchObject({
      partial: true,
      answer: null,
    });
  });

  it("tåler ugyldige gåtenumre", () => {
    for (const riddle of [undefined, 3, -1, 0.5, "0", "length"]) {
      expect(checkGuess(riddles, { riddle, guess: "Hammerfest" })).toMatchObject({
        correct: false,
        partial: false,
        solved: null,
      });
    }
  });

  it("har forsøk felles for hele luken, og gir ikke poeng etter at fasiten er ute", () => {
    expect(attemptLimit(riddles)).toBe(4);
    expect(countsForScore(riddles, before)).toBe(true);
    expect(countsForScore(riddles, after)).toBe(false);
    expect(imageKeys(riddles)).toEqual([]);
  });

  it("finner feil i innholdet", () => {
    expect(validate(riddles)).toEqual([]);
    expect(validate({ ...riddles, riddles: [] })).toHaveLength(1);
    expect(validate({ ...riddles, riddles: [{ text: " ", answer: { title: "Oslo" } }] })).toEqual([
      "Gåte 1 er tom",
    ]);
    expect(
      validate({ ...riddles, riddles: [{ text: "By", answer: { title: "?" } }] }),
    ).toHaveLength(1);
    for (const mistakes of [0, 1.5, 25]) expect(validate({ ...riddles, mistakes })).toHaveLength(1);
  });

  it("kan prøves så mange ganger man vil når grensen mangler", () => {
    const { mistakes: _mistakes, ...open } = riddles;
    expect(validate(open)).toEqual([]);
    expect(attemptLimit(open)).toBeUndefined();
    expect(checkGuess(open, { riddle: 0, guess: "Tromsø", last: true })).toEqual({
      correct: false,
      partial: false,
      solved: null,
      answer: null,
    });
    expect(
      checkGuess(open, { riddle: 2, guess: "bardufoss", found: ["Hammerfest", "Magerøy"] }),
    ).toMatchObject({ correct: true, partial: false });
  });
});

describe("connections", () => {
  const content: ConnectionsContent = luke02;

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
