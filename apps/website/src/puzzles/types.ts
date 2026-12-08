/**
 * Felles typer for oppgavene i lukene. Hver oppgavetype har en egen mappe her med
 * `types.ts`, `server.ts` og en komponent. Se README for hvordan du lager en ny type.
 */
import type { AudioContent, PublicAudio } from "./audio/types";
import type { ConnectionsContent, PublicConnections } from "./connections/types";
import type { FramesContent, PublicFrames } from "./frames/types";
import type { PublicQuestion, QuestionContent } from "./question/types";
import type { PublicRiddles, RiddlesContent } from "./riddles/types";

/** Felles for innholdet i alle oppgavetyper. */
export interface PuzzleBase {
  /** Overskriften, som også står på luken i kalenderen når den er åpnet. */
  title: string;
  /** Linjen under overskriften. */
  intro: string;
  /** Linjene som står under oppgaven. */
  notes?: string[];
}

/** Innholdet i en luke, med fasit. Finnes bare på serveren. */
export type DoorContent =
  | AudioContent
  | ConnectionsContent
  | FramesContent
  | QuestionContent
  | RiddlesContent;

export type PuzzleType = DoorContent["type"];

/** Den delen av innholdet som kan sendes til nettleseren. */
export type PublicPuzzle =
  | PublicAudio
  | PublicConnections
  | PublicFrames
  | PublicQuestion
  | PublicRiddles;

/** Det en oppgavetype får vite om luken når siden lages. */
export interface PuzzleContext {
  day: number;
  /** Når fasiten for luken skal vises (klokka 15:00 samme dag). */
  answerAt: Date;
  answerRevealed: boolean;
}

/** Serverdelen av en oppgavetype. Ligger i `<type>/server.ts`. */
export interface PuzzleServer<C extends DoorContent, P extends PublicPuzzle> {
  /**
   * Det som sendes med siden. Ta bare med fasiten når typen vil vise den. `refreshAt`
   * er når siden skal hente seg selv på nytt, for eksempel når fasiten blir synlig.
   */
  toPublic(content: C, context: PuzzleContext): { puzzle: P; refreshAt: Date | null };
  /**
   * Sjekker et svar sendt til `POST /api/luke/[dag]/gjett`. `input` er JSON-innholdet
   * og kan være hva som helst. For innloggede setter ruten `input.last` til om dette
   * er siste forsøk, hvis gjettet bruker et. Typer uten svarsjekk lar den være.
   */
  check?(content: C, input: Record<string, unknown>): CheckResult;
  /**
   * Hvor mange forsøk oppgaven har. `null` betyr ingen grense, så man kan gjette
   * til den er løst. Uten metoden brukes høyst 24.
   */
  attemptLimit?(content: C): number | null;
  /**
   * Om et riktig svar skal gi poeng akkurat nå. Standard er ja. Brukes når fasiten
   * allerede vises, så det ikke gir poeng å skrive den av.
   */
  counts?(content: C, context: PuzzleContext): boolean;
  /** R2-nøklene til bildene, i rekkefølgen de hentes fra `/api/luke/[dag]/bilder/[nr]`. */
  images?(content: C): string[];
  /**
   * R2-nøklene til lydklippene, i rekkefølgen de hentes fra `/api/luke/[dag]/lyd/[nr]`.
   * Klipp nummer `nr` gis bare når man har brukt `nr - 1` forsøk, eller har løst oppgaven.
   */
  audio?(content: C): string[];
  /**
   * Adressen til en forhåndsvisning nettleseren spiller selv. `null` når oppgaven
   * ikke har en. Filen lagres ikke hos oss, og adressen gis bare ut etter at luken har åpnet.
   */
  previewUrl?(content: C): Promise<string | null>;
  /** Feil i innholdet, som en liste med meldinger. Testene kjører den på alle lukene. */
  validate(content: C): string[];
}

/** Det klientkomponenten til en oppgavetype får. */
export interface PuzzleProps<P extends PublicPuzzle = PublicPuzzle> {
  day: number;
  /** Nøkkel i `localStorage` for fremgangen i denne luken. */
  storageKey: string;
  puzzle: P;
  /** Forsøk som allerede er registrert på serveren. */
  attemptsUsed?: number;
  /** Maks antall forsøk, når oppgaven har en grense. */
  attemptLimit?: number | null;
}

/** Det ruten leser av svaret fra `check`. Typene legger til det klienten trenger. */
export interface CheckResult {
  /** Oppgaven er løst. */
  correct: boolean;
  /** Et riktig delsvar som ikke løser oppgaven. Det bruker ikke et forsøk. */
  partial?: boolean;
}

/** Svaret fra svarsjekken for typer som gjetter på ett svar. */
export interface GuessResult extends CheckResult {
  /** Svaret, når det er gjettet riktig eller spillet er over. Ellers `null`. */
  answer: string | null;
  /** Lenke til sangen, når svaret vises og oppgaven har en. */
  listen?: string;
}
