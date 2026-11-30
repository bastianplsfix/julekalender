import { defineMiddleware } from "void";
import { DEV_TIME_COOKIE, parseDevTime } from "../src/clock";

/**
 * Bare i utvikling: `?now=…` på en hvilken som helst side lagres i en cookie, så det
 * simulerte tidspunktet gjelder videre når du klikker deg rundt, og for bilder og
 * svarsjekk. `?now=ekte` går tilbake til ekte tid. Gjør ingenting i produksjon.
 */
export default defineMiddleware(async (c, next) => {
  await next();
  if (!import.meta.env.DEV) return;

  const query = c.req.query("now");
  if (query === undefined) return;
  const simulated = parseDevTime(query);
  c.header(
    "Set-Cookie",
    simulated
      ? `${DEV_TIME_COOKIE}=${simulated.value}; Path=/; SameSite=Lax`
      : `${DEV_TIME_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`,
    { append: true },
  );
});
