import { defineHandler } from "void";
import { storage } from "void/storage";
import { isAdmin } from "../../../../../src/adminAuth";
import { IMAGE_KEY, MAX_IMAGE_BYTES, UPLOAD_CONTENT_TYPES } from "../../../../../src/images";

/** Laster opp ett bilde eller lydklipp til R2. Brukes av scripts/last-opp-bilder.ts. */
export const PUT = defineHandler(async (c) => {
  if (!isAdmin(c.req.header("authorization"))) {
    return c.json({ error: "Ugyldig eller manglende ADMIN_TOKEN" }, 401);
  }

  const key = `${c.req.param("mappe")}/${c.req.param("navn")}`;
  if (!IMAGE_KEY.test(key)) {
    return c.json({ error: "Nøkkelen må se ut som luke-01/1 (små bokstaver, tall og -)" }, 400);
  }

  const contentType = c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!UPLOAD_CONTENT_TYPES.has(contentType)) {
    return c.json(
      { error: `Ikke et bilde eller lydklipp: ${contentType || "mangler content-type"}` },
      415,
    );
  }

  if (Number(c.req.header("content-length") ?? 0) > MAX_IMAGE_BYTES) {
    return c.json({ error: "Bildet er større enn 10 MB" }, 413);
  }
  const body = await c.req.arrayBuffer();
  if (body.byteLength === 0) return c.json({ error: "Bildet er tomt" }, 400);
  if (body.byteLength > MAX_IMAGE_BYTES)
    return c.json({ error: "Bildet er større enn 10 MB" }, 413);

  await storage.put(key, body, { httpMetadata: { contentType } });
  return { key, size: body.byteLength };
});
