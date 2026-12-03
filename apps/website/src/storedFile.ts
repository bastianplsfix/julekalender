/** Brukes bare fra serverkode. */
import { storage } from "void/storage";

/** En fil fra R2 som svar, eller `null` når den ikke finnes. */
export async function storedFile(key: string): Promise<Response | null> {
  const object = await storage.get(key);
  if (!object) return null;

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("cache-control", "private, max-age=300");
  // Et opplastet SVG-bilde skal aldri kunne kjøre som en side på domenet.
  headers.set("x-content-type-options", "nosniff");
  headers.set("content-disposition", "attachment");
  return new Response(object.body, { headers });
}
