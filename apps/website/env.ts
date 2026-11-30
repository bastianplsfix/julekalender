import { defineEnv, string } from "void/env";

export default defineEnv({
  /**
   * Nøkkelen opplastingsskriptet (scripts/last-opp-bilder.ts) bruker for å legge
   * bilder i R2. Bruk en lang, tilfeldig verdi, for eksempel fra `openssl rand -hex 32`.
   * Uten den er opplasting slått av.
   */
  ADMIN_TOKEN: string().optional(),
});
