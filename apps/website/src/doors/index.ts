/**
 * Innholdet i lukene. Importer bare denne modulen fra serverkode (`.server.ts` og
 * `routes/`), så innholdet aldri havner i JavaScript-koden som sendes til nettleseren.
 */
import { routeUrl } from "void/routes";
import luke01 from "./luke-01";
import type { DoorContent, PublicPuzzle } from "./types";

// Klar til bruk, men ikke lagt i noen luke ennå: ./connections-1.ts

const content: Partial<Record<number, DoorContent>> = {
  1: luke01,
};

export function doorContent(day: number): DoorContent | undefined {
  return content[day];
}

/**
 * Innholdet uten fasit, slik det kan sendes til nettleseren. `query` legges bak
 * bilde-URL-ene (brukes for `?now=` i utvikling).
 */
export function publicPuzzle(day: number, door: DoorContent, query = ""): PublicPuzzle {
  switch (door.type) {
    case "connections": {
      const { answer: _answer, ...puzzle } = door;
      return puzzle;
    }
    case "frames": {
      const { answer: _answer, frames, ...puzzle } = door;
      return {
        ...puzzle,
        frames: frames.map(
          (_key, index) =>
            routeUrl("/api/luke/[dag]/bilder/[nr]", { params: { dag: day, nr: index + 1 } }) +
            query,
        ),
      };
    }
  }
}
