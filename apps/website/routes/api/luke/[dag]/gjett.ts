import { defineHandler } from "void";
import { isCorrectGuess } from "../../../../src/answer";
import { openDoor } from "../../../../src/openDoor";

/**
 * Sjekker et gjett i en bildegåte. Svaret sendes bare tilbake når gjettet er
 * riktig, eller når det var siste forsøk (`last`) og spillet er over.
 */
export const POST = defineHandler(async (c) => {
  const open = openDoor(c.req.param("dag"), c.req.url);
  if (open?.content.type !== "frames") {
    return c.json({ error: "Fant ikke luken" }, 404);
  }
  const { answer } = open.content;

  const body: unknown = await c.req.json().catch(() => null);
  const input = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  const guess = typeof input.guess === "string" ? input.guess.slice(0, 200) : "";
  const last = input.last === true;

  const correct = isCorrectGuess(guess, answer);
  return { correct, answer: correct || last ? answer.title : null };
});
