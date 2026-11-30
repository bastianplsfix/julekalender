import { defineHandler } from "void";
import { storage } from "void/storage";
import { openDoor } from "../../../../../src/openDoor";
import { imageKeys } from "../../../../../src/puzzles/server";

/**
 * Bilde nummer `nr` (fra 1) i oppgaven, hentet fra R2. Hvilke bilder en oppgave har,
 * bestemmer `images` i oppgavetypens `server.ts`. Finnes bare når luken har åpnet,
 * så bildene kan ikke hentes på forhånd.
 */
export const GET = defineHandler(async (c) => {
  const open = openDoor(c.req.param("dag"), c.req.raw);
  const nr = Number(c.req.param("nr"));
  const key = open && Number.isInteger(nr) ? imageKeys(open.content)[nr - 1] : undefined;
  const object = key ? await storage.get(key) : null;
  if (!object) return c.text("Fant ikke bildet", 404);

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("cache-control", "private, max-age=300");
  // Et opplastet SVG-bilde skal aldri kunne kjøre som en side på domenet.
  headers.set("x-content-type-options", "nosniff");
  headers.set("content-disposition", "attachment");
  return new Response(object.body, { headers });
});
