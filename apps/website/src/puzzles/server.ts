/**
 * Serverregisteret for oppgavetypene. Brukes bare fra serverkode. Resten av appen
 * går gjennom funksjonene her og vet ikke hvilke typer som finnes.
 */
import { type Door, isAnswerRevealed } from "../calendar";
import { connections } from "./connections/server";
import { frames } from "./frames/server";
import { question } from "./question/server";
import type { DoorContent, PublicPuzzle, PuzzleContext, PuzzleServer, PuzzleType } from "./types";

/** En ny oppgavetype må registreres her (og i `client.tsx`), ellers feiler typesjekken. */
const puzzles: {
  [K in PuzzleType]: PuzzleServer<
    Extract<DoorContent, { type: K }>,
    Extract<PublicPuzzle, { type: K }>
  >;
} = { connections, frames, question };

function serverFor(content: DoorContent) {
  // Typen til `content` og oppgavetypen hører alltid sammen, men det klarer ikke
  // TypeScript å se gjennom oppslaget.
  return puzzles[content.type] as unknown as PuzzleServer<DoorContent, PublicPuzzle>;
}

export function puzzleContext(door: Door, now: Date): PuzzleContext {
  return {
    day: door.day,
    answerAt: door.answerAt,
    answerRevealed: isAnswerRevealed(door, now),
  };
}

export function toPublic(content: DoorContent, context: PuzzleContext) {
  return serverFor(content).toPublic(content, context);
}

/** Resultatet av svarsjekken, eller `undefined` når typen ikke sjekker svar. */
export function checkGuess(content: DoorContent, input: Record<string, unknown>) {
  return serverFor(content).check?.(content, input);
}

/** Maks antall forsøk, eller `undefined` når man kan gjette helt til svaret er riktig. */
export function attemptLimit(content: DoorContent): number | undefined {
  return serverFor(content).attemptLimit?.(content);
}

/** Om et riktig svar gir poeng nå. */
export function countsForScore(content: DoorContent, context: PuzzleContext): boolean {
  return serverFor(content).counts?.(content, context) ?? true;
}

export function imageKeys(content: DoorContent): string[] {
  return serverFor(content).images?.(content) ?? [];
}

export function validate(content: DoorContent): string[] {
  return serverFor(content).validate(content);
}
