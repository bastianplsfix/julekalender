import { defineHandler } from "void";
import { getUser } from "void/auth";
import { openDoor } from "../../../../../src/openDoor";
import { audioKeys } from "../../../../../src/puzzles/server";
import { storedFile } from "../../../../../src/storedFile";

/**
 * Lydklipp nummer `nr` (fra 1) i oppgaven, hentet fra R2. Hvilke klipp en oppgave har,
 * bestemmer `audio` i oppgavetypens `server.ts`. Klippene låses opp ett og ett: klipp
 * `nr` gis først når man har brukt `nr - 1` forsøk, eller har løst oppgaven, så de
 * lengre klippene ikke kan hentes på forhånd.
 */
export const GET = defineHandler(async (c) => {
  const open = openDoor(c.req.param("dag"), c.req.raw);
  const nr = Number(c.req.param("nr"));
  const key = open && Number.isInteger(nr) ? audioKeys(open.content)[nr - 1] : undefined;
  if (!open || !key) return c.text("Fant ikke klippet", 404);

  if (nr > 1) {
    const user = getUser();
    const { findResult } = await import("../../../../../src/results");
    const result = user ? await findResult(user.id, open.door.day) : null;
    if (!result?.solved && (result?.attempts ?? 0) < nr - 1) {
      return c.text("Klippet er ikke låst opp ennå", 403);
    }
  }
  return (await storedFile(key)) ?? c.text("Fant ikke klippet", 404);
});
