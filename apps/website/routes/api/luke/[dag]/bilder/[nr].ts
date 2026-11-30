import { defineHandler } from "void";
import { storage } from "void/storage";
import { openDoor } from "../../../../../src/openDoor";

/**
 * Bilde nummer `nr` (fra 1) i en bildegåte, hentet fra R2. Finnes bare når
 * luken har åpnet, så bildene kan ikke hentes på forhånd.
 */
export const GET = defineHandler(async (c) => {
  const open = openDoor(c.req.param("dag"), c.req.url);
  const nr = Number(c.req.param("nr"));
  const key =
    open?.content.type === "frames" && Number.isInteger(nr)
      ? open.content.frames[nr - 1]
      : undefined;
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
