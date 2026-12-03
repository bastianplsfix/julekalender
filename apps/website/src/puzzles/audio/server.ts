import { routeUrl } from "void/routes";
import { IMAGE_KEY } from "../../images";
import { isCorrectGuess, validateAnswer } from "../answer";
import type { GuessResult, PuzzleServer } from "../types";
import type { AudioContent, PublicAudio } from "./types";

export const audio: PuzzleServer<AudioContent, PublicAudio> = {
  toPublic(content, { day }) {
    const { answer: _answer, clips, ...puzzle } = content;
    return {
      puzzle: {
        ...puzzle,
        clips: clips.map((_key, index) =>
          routeUrl("/api/luke/[dag]/lyd/[nr]", { params: { dag: day, nr: index + 1 } }),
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

  attemptLimit: (content) => content.clips.length,

  audio: (content) => content.clips,

  validate({ clips, answer }) {
    const errors = validateAnswer(answer);
    if (clips.length < 2 || clips.length > 6) {
      errors.push(`Lydgåten har ${clips.length} klipp, men skal ha mellom to og seks`);
    }
    if (new Set(clips).size !== clips.length) errors.push("Samme klipp er brukt flere ganger");
    for (const key of clips) {
      if (!IMAGE_KEY.test(key)) errors.push(`«${key}» er ikke en gyldig R2-nøkkel (luke-09/1)`);
    }
    return errors;
  },
};
