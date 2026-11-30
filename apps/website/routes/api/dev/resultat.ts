import { defineHandler } from "void";
import { getUser } from "void/auth";

/**
 * Nullstiller innlogget brukers resultat i utvikling, så dev-panelet kan
 * starte en luke på nytt. Finnes ikke i produksjon.
 */
export const POST = defineHandler(async (c) => {
  if (!import.meta.env.DEV) return c.json({ error: "Bare i utvikling" }, 404);

  const user = getUser();
  if (!user) return c.json({ error: "Ikke innlogget" }, 401);

  const body: unknown = await c.req.json().catch(() => null);
  const requested =
    body && typeof body === "object" && "day" in body ? Number(body.day) : undefined;
  if (
    requested !== undefined &&
    (!Number.isInteger(requested) || requested < 1 || requested > 23)
  ) {
    return c.json({ error: "Ukjent luke" }, 400);
  }

  const { deleteResults } = await import("../../../src/results");
  await deleteResults(user.id, requested);
  return { ok: true };
});
