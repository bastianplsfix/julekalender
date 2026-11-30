import type { Answer } from "../answer";
import type { PuzzleBase } from "../types";

/**
 * Et spørsmål der man skriver inn svaret. Man kan prøve så mange ganger man vil.
 * Svaret sjekkes på serveren, og fasiten vises klokka 15:00 samme dag.
 */
export interface QuestionContent extends PuzzleBase {
  type: "question";
  question: string;
  answer: Answer;
}

export interface PublicQuestion extends Omit<QuestionContent, "answer"> {
  /** Fasiten, når den er ute. */
  answer: string | null;
}
