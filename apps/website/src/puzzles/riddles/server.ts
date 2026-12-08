import { isCorrectGuess, validateAnswer } from "../answer";
import type { PuzzleServer } from "../types";
import type { PublicRiddles, RiddlesContent, RiddlesResult } from "./types";

export const riddles: PuzzleServer<RiddlesContent, PublicRiddles> = {
  toPublic(content, { answerAt, answerRevealed }) {
    return {
      puzzle: {
        ...content,
        riddles: content.riddles.map((riddle) => riddle.text),
        answer: answerRevealed ? titles(content) : null,
      },
      refreshAt: answerRevealed ? null : answerAt,
    };
  },

  /**
   * `{ riddle, guess, found, last }`: `riddle` er nummeret på gåten fra 0, og `found`
   * er svarene på gåtene som allerede er løst, på samme plass som gåten. Serveren
   * husker ikke hvilke gåter som er løst, men godtar bare svar som stemmer, så `found`
   * kan ikke brukes til å jukse.
   */
  check(content, input): RiddlesResult {
    const index = Number.isInteger(input.riddle) ? (input.riddle as number) : -1;
    const riddle = content.riddles[index];
    const hit = riddle !== undefined && isCorrectGuess(text(input.guess), riddle.answer);
    const found = Array.isArray(input.found) ? input.found : [];
    const correct =
      hit &&
      content.riddles.every(
        (other, i) => i === index || isCorrectGuess(text(found[i]), other.answer),
      );
    const over = correct || (content.mistakes !== undefined && !hit && input.last === true);
    return {
      correct,
      partial: hit && !correct,
      solved: hit ? riddle.answer.title : null,
      answer: over ? titles(content) : null,
    };
  },

  attemptLimit: (content) => content.mistakes ?? null,

  counts: (_content, context) => !context.answerRevealed,

  validate({ riddles, mistakes }) {
    const errors: string[] = [];
    if (riddles.length === 0) errors.push("Det er ingen gåter");
    riddles.forEach(({ text, answer }, index) => {
      if (!text.trim()) errors.push(`Gåte ${index + 1} er tom`);
      for (const error of validateAnswer(answer)) errors.push(`Gåte ${index + 1}: ${error}`);
    });
    if (mistakes !== undefined && (!Number.isInteger(mistakes) || mistakes < 1 || mistakes > 24)) {
      errors.push(`Antall feil må være et helt tall fra 1 til 24, ikke ${mistakes}`);
    }
    return errors;
  },
};

function titles(content: RiddlesContent): string[] {
  return content.riddles.map((riddle) => riddle.answer.title);
}

function text(value: unknown): string {
  return typeof value === "string" ? value.slice(0, 200) : "";
}
