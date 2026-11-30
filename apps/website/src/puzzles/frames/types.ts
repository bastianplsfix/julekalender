import type { Answer } from "../answer";
import type { PuzzleBase } from "../types";

/**
 * Gjett svaret ut fra bilder. Man ser det første bildet, og hvert feil svar eller
 * hopp viser det neste. Svaret sjekkes på serveren og vises når spillet er over.
 */
export interface FramesContent extends PuzzleBase {
  type: "frames";
  /**
   * R2-nøklene til bildene i rekkefølgen de vises, vanligvis seks, fra vanskeligst
   * til lettest. Filen `bilder/luke-01/1.jpg` lastes opp som `luke-01/1` med
   * scripts/last-opp-bilder.ts. Nøklene sendes aldri til nettleseren.
   */
  frames: string[];
  answer: Answer;
}

export interface PublicFrames extends Omit<FramesContent, "answer" | "frames"> {
  /** URL-ene bildene hentes fra. */
  frames: string[];
}
