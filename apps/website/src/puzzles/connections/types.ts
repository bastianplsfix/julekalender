import type { PuzzleBase } from "../types";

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
 * Finn fire grupper med fire ord. Man kan fargelegge ordene selv, og fasiten
 * vises klokka 15:00 samme dag.
 */
export interface ConnectionsContent extends PuzzleBase {
  type: "connections";
  /** De 16 ordene i rekkefølgen de vises på brettet. */
  words: string[];
  answer?: ConnectionsAnswer;
}

export interface PublicConnections extends Omit<ConnectionsContent, "answer"> {
  /** Fasiten, når den er ute. */
  answer: ConnectionsAnswer | null;
}
