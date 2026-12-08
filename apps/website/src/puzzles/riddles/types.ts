import type { Answer } from "../answer";
import type { CheckResult, PuzzleBase } from "../types";

export interface Riddle {
  /** Gåten slik den vises, for eksempel «Verktøyselskap». */
  text: string;
  answer: Answer;
}

/**
 * Flere gåter i samme luke, hver med sitt eget svar. Et riktig svar koster ingenting,
 * mens hvert feil svar bruker ett av forsøkene i `mistakes`, som er felles for hele luken.
 * Uten `mistakes` kan man prøve så mange ganger man vil. Luken er løst når alle gåtene
 * er løst, og det gir ett poeng. Fasiten vises når forsøkene er brukt opp, og klokka 15:00.
 * Uten grense vises den bare klokka 15:00.
 */
export interface RiddlesContent extends PuzzleBase {
  type: "riddles";
  riddles: Riddle[];
  /** Hvor mange feil svar man kan gi til sammen før spillet er over (høyst 24). Uten dette er det ingen grense. */
  mistakes?: number;
}

export interface PublicRiddles extends Omit<RiddlesContent, "riddles"> {
  /** Gåtene, uten svar. */
  riddles: string[];
  /** Svaret på hver gåte, når fasiten er ute. */
  answer: string[] | null;
}

/** Svaret fra svarsjekken på `{ riddle, guess, found, last }`. */
export interface RiddlesResult extends CheckResult {
  /** Svaret på gåten det ble gjettet på, når gjettet var riktig. Ellers `null`. */
  solved: string | null;
  /** Svaret på hver gåte, når spillet er over. Ellers `null`. */
  answer: string[] | null;
}
