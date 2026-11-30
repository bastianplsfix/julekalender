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

  /** `{ guess }` for ett felt, eller `{ parts }` med ett tall per felt. */
  check(content, input): GuessResult {
    const correct = content.fields
      ? sameNumbers(fieldGuess(input.parts, content.fields), numbersIn(content.answer.title))
      : isCorrectGuess(
          typeof input.guess === "string" ? input.guess.slice(0, 200) : "",
          content.answer,
        );
    return { correct, answer: correct ? content.answer.title : null };
  },

  counts: (_content, context) => !context.answerRevealed,

  validate({ question, answer, fields }) {
    const errors = validateAnswer(answer);
    if (!question.trim()) errors.push("Spørsmålet er tomt");
    if (fields !== undefined) {
      const values = numbersIn(answer.title);
      if (!values || values.length !== fields) {
        errors.push(`Svaret må være ${fields} tall, som i «3 3 8»`);
      }
    }
    return errors;
  },
};

/** Tallene i et svar som «3 3 8», sortert. `null` når teksten ikke er bare tall. */
function numbersIn(text: string): number[] | null {
  const parts = text.trim().split(/\s+/);
  if (parts.length === 0 || parts.some((part) => !/^\d+$/.test(part))) return null;
  return parts.map(Number).sort((a, b) => a - b);
}

function fieldGuess(parts: unknown, count: number): number[] | null {
  if (!Array.isArray(parts) || parts.length !== count) return null;
  const values = parts.map((part) => (typeof part === "string" ? part.trim() : ""));
  if (values.some((part) => !/^\d{1,4}$/.test(part))) return null;
  return values.map(Number).sort((a, b) => a - b);
}

function sameNumbers(guess: number[] | null, answer: number[] | null): boolean {
  return guess !== null && answer !== null && guess.join() === answer.join();
}
