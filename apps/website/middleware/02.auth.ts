import { defineMiddleware } from "void";
import type { Href } from "void/routes";
import { routeUrl } from "void/routes";
import { getUser } from "void/auth";
import { allowsAnonymous, nextPath } from "../src/gate";

/** Kalenderen, lukene og svar-API-et krever en innlogget bruker. */
export default defineMiddleware(async (c, next) => {
  const path = new URL(c.req.url).pathname;
  const user = getUser();

  if (user && (path === "/innlogging" || path === "/registrer")) {
    return c.redirect(nextPath(c.req.query("neste") ?? null) as Href);
  }
  if (user || allowsAnonymous(path, import.meta.env.DEV)) return next();

  if (path.startsWith("/api/")) return c.json({ error: "Ikke innlogget" }, 401);

  const url = new URL(c.req.url);
  return c.redirect(routeUrl("/innlogging", { query: { neste: `${url.pathname}${url.search}` } }));
});
