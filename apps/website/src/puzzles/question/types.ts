import type { Answer } from "../answer";
import type { PuzzleBase } from "../types";

/**
 * Et spørsmål der man skriver inn svaret. Man kan prøve så mange ganger man vil.
 * Svaret sjekkes på serveren, og fasiten vises klokka 15:00 samme dag.
 */
export interface QuestionContent extends PuzzleBase {
  type: "question";
  question: string;
  /**
   * Antall svarfelt. Uten dette er det ett felt. Tallene godtas i hvilken
   * som helst rekkefølge, og `answer.title` er tallene med mellomrom.
   */
  fields?: number;
  answer: Answer;
}

export interface PublicQuestion extends Omit<QuestionContent, "answer"> {
  /** Fasiten, når den er ute. */
  answer: string | null;
}
