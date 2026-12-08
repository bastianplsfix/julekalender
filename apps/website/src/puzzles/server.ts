/**
 * Serverregisteret for oppgavetypene. Brukes bare fra serverkode. Resten av appen
 * går gjennom funksjonene her og vet ikke hvilke typer som finnes.
 */
import { type Door, isAnswerRevealed } from "../calendar";
import { APPLE_PREVIEW } from "./audio/preview";
import { audio } from "./audio/server";
import { connections } from "./connections/server";
import { frames } from "./frames/server";
import { question } from "./question/server";
import { riddles } from "./riddles/server";
import type { DoorContent, PublicPuzzle, PuzzleContext, PuzzleServer, PuzzleType } from "./types";

/** En ny oppgavetype må registreres her (og i `client.tsx`), ellers feiler typesjekken. */
const puzzles: {
  [K in PuzzleType]: PuzzleServer<
    Extract<DoorContent, { type: K }>,
    Extract<PublicPuzzle, { type: K }>
  >;
} = { audio, connections, frames, question, riddles };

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

/** Flere enn dette gir ikke flere forsøk, uansett oppgavetype. */
export const MAX_ATTEMPTS = 24;

/**
 * Maks antall forsøk. Oppgaver med svarsjekk får høyst {@link MAX_ATTEMPTS}.
 * En type kan sette en lavere grense, for eksempel antall bilder i en bildegåte,
 * eller `null` for ingen grense. Uten svarsjekk er det heller ingen grense.
 */
export function attemptLimit(content: DoorContent): number | undefined {
  const server = serverFor(content);
  if (!server.check) return undefined;
  const limit = server.attemptLimit?.(content);
  if (limit === null) return undefined;
  return Math.min(limit ?? MAX_ATTEMPTS, MAX_ATTEMPTS);
}

/** Om et riktig svar gir poeng nå. */
export function countsForScore(content: DoorContent, context: PuzzleContext): boolean {
  return serverFor(content).counts?.(content, context) ?? true;
}

export function imageKeys(content: DoorContent): string[] {
  return serverFor(content).images?.(content) ?? [];
}

export function audioKeys(content: DoorContent): string[] {
  return serverFor(content).audio?.(content) ?? [];
}

/** Forhåndsvisningen nettleseren skal spille, eller `null` når oppgaven ikke har en. */
export async function previewUrl(content: DoorContent): Promise<string | null> {
  const url = await serverFor(content).previewUrl?.(content);
  return typeof url === "string" && APPLE_PREVIEW.test(url) ? url : null;
}

export function validate(content: DoorContent): string[] {
  return serverFor(content).validate(content);
}
