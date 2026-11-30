import { routeUrl } from "void/routes";
import { IMAGE_KEY } from "../../images";
import { isCorrectGuess, validateAnswer } from "../answer";
import type { GuessResult, PuzzleServer } from "../types";
import type { FramesContent, PublicFrames } from "./types";

export const frames: PuzzleServer<FramesContent, PublicFrames> = {
  toPublic(content, { day }) {
    const { answer: _answer, frames, ...puzzle } = content;
    return {
      puzzle: {
        ...puzzle,
        frames: frames.map((_key, index) =>
          routeUrl("/api/luke/[dag]/bilder/[nr]", { params: { dag: day, nr: index + 1 } }),
        ),
      },
      // Svaret kommer fra svarsjekken når spillet er over, aldri med siden.
      refreshAt: null,
    };
  },

  /** `{ guess, last }`: svaret sendes bare når gjettet er riktig, eller det var siste forsøk. */
  check(content, input): GuessResult {
    const guess = typeof input.guess === "string" ? input.guess.slice(0, 200) : "";
    const correct = isCorrectGuess(guess, content.answer);
    return { correct, answer: correct || input.last === true ? content.answer.title : null };
  },

  attemptLimit: (content) => content.frames.length,

  images: (content) => content.frames,

  validate({ frames, answer }) {
    const errors = validateAnswer(answer);
    if (frames.length < 2 || frames.length > 6) {
      errors.push(`Bildegåten har ${frames.length} bilder, men skal ha mellom to og seks`);
    }
    if (new Set(frames).size !== frames.length) errors.push("Samme bilde er brukt flere ganger");
    for (const key of frames) {
      if (!IMAGE_KEY.test(key)) errors.push(`«${key}» er ikke en gyldig R2-nøkkel (luke-01/1)`);
    }
    return errors;
  },
};
