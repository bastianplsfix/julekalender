import { defineConfig } from "void/config";

export default defineConfig({
  routing: {
    // Lukene låses opp etter klokka. Sidene må derfor rendres på hver
    // forespørsel og aldri caches på edge.
    isr: false,
    typedRoutes: true,
  },
  head: {
    title: "Julekalender",
    titleTemplate: "%s · Julekalender",
    htmlAttrs: { lang: "nb" },
    meta: [
      { charset: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#b3203a" },
    ],
    link: [{ rel: "icon", type: "image/svg+xml", href: "/favicon.svg" }],
  },
  cloudflare: {
    // Navnet på Workeren, og dermed adressen julekalender.<konto>.workers.dev.
    name: "julekalender",
    // Må stå her, ellers nekter neste publisering å røre synligheten som
    // dashbordet satte da Workeren ble opprettet.
    workers_dev: true,
    preview_urls: true,
    routes: [],
  },
  storage: {
    // Bøtta for bildene. Gjelder bare når den opprettes ved første deploy.
    locationHint: "weur",
  },
  worker: {
    compatibility_date: "2026-02-24",
  },
});
