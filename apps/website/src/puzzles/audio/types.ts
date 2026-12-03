import type { Answer } from "../answer";
import type { PuzzleBase } from "../types";

/**
 * Lydgåte: gjett svaret ut fra lydklipp, for eksempel en sang. Man hører det første
 * klippet, og hvert feil svar eller hopp låser opp det neste, som vanligvis er lengre.
 * Svaret sjekkes på serveren og vises når spillet er over.
 */
export interface AudioContent extends PuzzleBase {
  type: "audio";
  /**
   * R2-nøklene til klippene i rekkefølgen de låses opp, vanligvis seks, fra kortest
   * til lengst. Filen `bilder/luke-09/1.mp3` lastes opp som `luke-09/1` med
   * scripts/last-opp-bilder.ts. Nøklene sendes aldri til nettleseren.
   */
  clips: string[];
  answer: Answer;
}

export interface PublicAudio extends Omit<AudioContent, "answer" | "clips"> {
  /** URL-ene klippene hentes fra. Serveren gir bare klipp som er låst opp. */
  clips: string[];
}
