import type { Answer } from "../answer";
import type { PuzzleBase } from "../types";

/**
 * Lydgåte: gjett svaret ut fra lydklipp, for eksempel en sang. Man hører det første
 * klippet, og hvert feil svar eller hopp låser opp det neste, som vanligvis er lengre.
 * Svaret sjekkes på serveren og vises når spillet er over.
 *
 * Enten ligger klippene i R2 (`clips`), eller nettleseren strømmer én forhåndsvisning
 * fra Apple Music (`preview`) og stopper den tidligere for hvert forsøk.
 */
export interface AudioContent extends PuzzleBase {
  type: "audio";
  /**
   * R2-nøklene til klippene i rekkefølgen de låses opp, vanligvis seks, fra kortest
   * til lengst. Filen `bilder/luke-09/1.mp3` lastes opp som `luke-09/1` med
   * scripts/last-opp-bilder.ts. Nøklene sendes aldri til nettleseren. Utelates når
   * `preview` er satt.
   */
  clips?: string[];
  /** Én forhåndsvisning som spilles lenger for hvert forsøk. Utelates når `clips` er satt. */
  preview?: AudioPreview;
  answer: Answer;
}

/** Apple Music-forhåndsvisning. Selve lydfila hentes av nettleseren, og lagres ikke hos oss. */
export interface AudioPreview {
  /** iTunes-spornummeret. Brukes til å slå opp forhåndsvisningen når noen skal høre den. */
  trackId: number;
  /** Sekunder for hvert forsøk, kortest først. Hvert klipp er lengre enn det forrige. */
  lengths: number[];
  /**
   * Hvor i forhåndsvisningen klippene starter, i sekunder. Standard er 0.
   * Starten pluss det lengste klippet kan ikke gå forbi 30 sekunder.
   */
  start?: number;
  /** Apple Music-siden for sporet. Sendes bare sammen med svaret. */
  listen: string;
}

export interface PublicAudio extends Omit<AudioContent, "answer" | "clips" | "preview"> {
  /** URL-ene klippene hentes fra. Tom når oppgaven bruker `preview`. */
  clips: string[];
  /**
   * Forhåndsvisningen, når oppgaven strømmer den. `href` peker på vår rute, som svarer
   * med Apples adresse. Spornummer, tittel og Apple Music-lenke er ikke med.
   */
  preview: { href: string; lengths: number[]; start: number } | null;
}
