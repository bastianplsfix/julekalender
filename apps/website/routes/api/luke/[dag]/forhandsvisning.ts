import { defineHandler } from "void";
import { openDoor } from "../../../../src/openDoor";
import { previewUrl } from "../../../../src/puzzles/server";

/**
 * Adressen til forhåndsvisningen for en åpen luke. Nettleseren spiller den selv.
 * Ruten svarer bare med adressen, aldri med lydfila, sangtittelen eller spornummeret.
 */
export const GET = defineHandler(async (c) => {
  const open = openDoor(c.req.param("dag"), c.req.raw);
  const url = open ? await previewUrl(open.content) : null;
  if (!url) return c.text("Fant ikke klippet", 404);
  return c.json({ url });
});
