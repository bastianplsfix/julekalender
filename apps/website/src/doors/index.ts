/**
 * Innholdet i lukene. Importer bare denne modulen fra `.server.ts`-filer, så
 * innholdet aldri havner i JavaScript-koden som sendes til nettleseren.
 */
import luke01 from "./luke-01";
import type { DoorContent } from "./types";

const content: Partial<Record<number, DoorContent>> = {
  1: luke01,
};

export function doorContent(day: number): DoorContent | undefined {
  return content[day];
}
