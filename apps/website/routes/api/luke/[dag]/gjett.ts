import { defineHandler } from "void";
import { openDoor } from "../../../../src/openDoor";
import { checkGuess } from "../../../../src/puzzles/server";

/**
 * Sjekker et svar for oppgaven i en åpen luke. Hva som sendes inn og tilbake,
 * bestemmer `check` i oppgavetypens `server.ts`.
 */
export const POST = defineHandler(async (c) => {
  const open = openDoor(c.req.param("dag"), c.req.raw);
  const body: unknown = await c.req.json().catch(() => null);
  const input = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};

  const result = open ? checkGuess(open.content, input) : undefined;
  if (!result) return c.json({ error: "Fant ingen oppgave å sjekke svar på" }, 404);
  return result;
});
