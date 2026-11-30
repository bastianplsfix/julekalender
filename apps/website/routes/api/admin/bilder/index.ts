import { defineHandler } from "void";
import { storage } from "void/storage";
import { isAdmin } from "../../../../src/adminAuth";

/** Viser hvilke bilder som ligger i R2. */
export const GET = defineHandler(async (c) => {
  if (!isAdmin(c.req.header("authorization"))) {
    return c.json({ error: "Ugyldig eller manglende ADMIN_TOKEN" }, 401);
  }

  const objects: { key: string; size: number; uploaded: string }[] = [];
  let cursor: string | undefined;
  do {
    const page = await storage.list({ cursor });
    for (const object of page.objects) {
      objects.push({ key: object.key, size: object.size, uploaded: object.uploaded.toISOString() });
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);

  return { objects };
});
