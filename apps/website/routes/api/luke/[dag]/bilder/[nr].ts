import { defineHandler } from "void";
import { openDoor } from "../../../../../src/openDoor";
import { imageKeys } from "../../../../../src/puzzles/server";
import { storedFile } from "../../../../../src/storedFile";

/**
 * Bilde nummer `nr` (fra 1) i oppgaven, hentet fra R2. Hvilke bilder en oppgave har,
 * bestemmer `images` i oppgavetypens `server.ts`. Finnes bare når luken har åpnet,
 * så bildene kan ikke hentes på forhånd.
 */
export const GET = defineHandler(async (c) => {
  const open = openDoor(c.req.param("dag"), c.req.raw);
  const nr = Number(c.req.param("nr"));
  const key = open && Number.isInteger(nr) ? imageKeys(open.content)[nr - 1] : undefined;
  return (key && (await storedFile(key))) || c.text("Fant ikke bildet", 404);
});
