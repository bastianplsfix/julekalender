import type { CheckResult, PuzzleBase } from "../types";

/** Fargene går fra lettest (gul) til vanskeligst (lilla). */
export type GroupColor = "yellow" | "green" | "blue" | "purple";

export interface ConnectionsGroup {
  color: GroupColor;
  title: string;
  words: string[];
}

export interface ConnectionsAnswer {
  groups: ConnectionsGroup[];
}

/**
 * Finn fire grupper med fire ord. Man velger fire ord og sender dem inn. En riktig
 * gruppe koster ingenting, og etter fire feil er spillet over. Fasiten vises
 * klokka 15:00 samme dag.
 */
export interface ConnectionsContent extends PuzzleBase {
  type: "connections";
  /** De 16 ordene i rekkefølgen de vises på brettet. */
  words: string[];
  answer: ConnectionsAnswer;
}

export interface PublicConnections extends Omit<ConnectionsContent, "answer"> {
  /** Fasiten, når den er ute. */
  answer: ConnectionsAnswer | null;
}

/** Svaret fra svarsjekken på `{ guess, found, last }`. */
export interface ConnectionsResult extends CheckResult {
  /** Gruppen de fire ordene utgjør, eller `null` når de ikke hører sammen. */
  group: ConnectionsGroup | null;
  /** Tre av de fire ordene hører sammen. */
  oneAway: boolean;
  /** Hele fasiten, når spillet er over. */
  answer: ConnectionsAnswer | null;
}
