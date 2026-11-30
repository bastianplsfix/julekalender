/**
 * Hvilket innhold som ligger i hvilken luke. Importer bare denne modulen fra
 * serverkode (`.server.ts` og `routes/`), så innholdet aldri havner i
 * JavaScript-koden som sendes til nettleseren.
 */
import type { DoorContent } from "../puzzles/types";
import luke01 from "./luke-01";
import luke02 from "./luke-02";

// Klar til bruk, men ikke lagt i noen luke ennå: ./connections-1.ts

const content: Partial<Record<number, DoorContent>> = {
  1: luke01,
  2: luke02,
};

export function doorContent(day: number): DoorContent | undefined {
  return content[day];
}
