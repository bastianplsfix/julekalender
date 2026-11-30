import { describe, expect, it } from "vite-plus/test";
import { accessCodeError } from "../src/access";
import { allowsAnonymous, nextPath } from "../src/gate";

describe("registreringskoden", () => {
  it("godtar bare Jul2010", () => {
    expect(accessCodeError("Jul2010")).toBeNull();
    expect(accessCodeError("  Jul2010  ")).toBeNull();
    expect(accessCodeError("jul2010")).toBe("Feil kode.");
    expect(accessCodeError("Jul2010 ")).toBeNull();
    expect(accessCodeError("Jul2011")).toBe("Feil kode.");
    expect(accessCodeError("")).toBe("Skriv inn koden.");
    expect(accessCodeError(undefined)).toBe("Skriv inn koden.");
  });
});

describe("hvem som slipper inn", () => {
  it("lar innlogging, registrering, auth-API og opplasting være åpne", () => {
    for (const path of [
      "/innlogging",
      "/registrer",
      "/api/auth/sign-in/email",
      "/api/admin/bilder",
      "/assets/layout.css",
      "/favicon.svg",
    ]) {
      expect(allowsAnonymous(path)).toBe(true);
    }
  });

  it("stenger kalenderen, lukene og svar-API-et", () => {
    for (const path of ["/", "/luke/1", "/api/luke/1/gjett", "/api/luke/1/bilder/1"]) {
      expect(allowsAnonymous(path)).toBe(false);
    }
  });

  it("slipper gjennom Vite-modulene bare i utvikling", () => {
    for (const path of [
      "/pages/innlogging.tsx",
      "/pages/_error.tsx",
      "/src/styles.css",
      "/@vite/client",
      "/node_modules/react/index.js",
    ]) {
      expect(allowsAnonymous(path, true)).toBe(true);
      expect(allowsAnonymous(path)).toBe(false);
    }
  });

  it("sender folk tilbake dit de kom fra, men bare på dette nettstedet", () => {
    expect(nextPath("/luke/1")).toBe("/luke/1");
    expect(nextPath(null)).toBe("/");
    expect(nextPath("https://example.com")).toBe("/");
    expect(nextPath("//example.com")).toBe("/");
    expect(nextPath("/innlogging")).toBe("/");
    expect(nextPath("/registrer?neste=/")).toBe("/");
  });
});
