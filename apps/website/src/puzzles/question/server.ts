import { isCorrectGuess, validateAnswer } from "../answer";
import type { GuessResult, PuzzleServer } from "../types";
import type { PublicQuestion, QuestionContent } from "./types";

export const question: PuzzleServer<QuestionContent, PublicQuestion> = {
  toPublic(content, { answerAt, answerRevealed }) {
    const { answer, ...puzzle } = content;
    return {
      puzzle: { ...puzzle, answer: answerRevealed ? answer.title : null },
      refreshAt: answerRevealed ? null : answerAt,
    };
  },

  /** `{ guess }`: svaret sendes bare tilbake når gjettet er riktig. */
  check(content, input): GuessResult {
    const guess = typeof input.guess === "string" ? input.guess.slice(0, 200) : "";
    const correct = isCorrectGuess(guess, content.answer);
    return { correct, answer: correct ? content.answer.title : null };
  },

  counts: (_content, context) => !context.answerRevealed,

  validate({ question, answer }) {
    const errors = validateAnswer(answer);
    if (!question.trim()) errors.push("Spørsmålet er tomt");
    return errors;
  },
};
