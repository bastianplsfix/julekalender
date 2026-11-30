import { defineHandler } from "void";
import { getUser } from "void/auth";
import { requestTime } from "../../../../src/clock";
import { openDoor } from "../../../../src/openDoor";
import {
  attemptLimit,
  checkGuess,
  countsForScore,
  puzzleContext,
} from "../../../../src/puzzles/server";
/**
 * Sjekker et svar for oppgaven i en åpen luke. For innloggede brukere telles
 * forsøket, og et riktig svar gir ett poeng. Hva som sendes inn og tilbake,
 * bestemmer `check` i oppgavetypens `server.ts`.
 */
export const POST = defineHandler(async (c) => {
  const open = openDoor(c.req.param("dag"), c.req.raw);
  const body: unknown = await c.req.json().catch(() => null);
  const input = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  if (!open) return c.json({ error: "Fant ingen oppgave å sjekke svar på" }, 404);

  const user = getUser();
  if (user) {
    const recorded = await recordAttempt(user.id, open, input, c.req.raw);
    if (recorded) return recorded;
  }

  const result = checkGuess(open.content, input);
  if (!result) return c.json({ error: "Fant ingen oppgave å sjekke svar på" }, 404);
  return result;
});

async function recordAttempt(
  userId: string,
  open: NonNullable<ReturnType<typeof openDoor>>,
  input: Record<string, unknown>,
  request: Request,
): Promise<object | undefined> {
  const { findResult, saveResult } = await import("../../../../src/results");
  const existing = await findResult(userId, open.door.day);
  const limit = attemptLimit(open.content);
  const finished =
    existing?.solved === true || (limit !== undefined && (existing?.attempts ?? 0) >= limit);
  if (finished) {
    const closed = checkGuess(open.content, { guess: "", last: true });
    if (!closed) return undefined;
    return existing?.solved === true ? { ...closed, correct: true } : closed;
  }

  // Fasiten er allerede synlig, så flere forsøk endrer ikke poengsummen.
  if (!countsForScore(open.content, puzzleContext(open.door, requestTime(request))))
    return undefined;

  const attempts = (existing?.attempts ?? 0) + 1;
  const result = checkGuess(open.content, {
    ...input,
    last: limit !== undefined && attempts >= limit,
  });
  if (!result) return undefined;

  await saveResult({
    userId,
    day: open.door.day,
    attempts,
    solved: isCorrect(result),
  });
  return result;
}

function isCorrect(result: object): boolean {
  return "correct" in result && result.correct === true;
}
