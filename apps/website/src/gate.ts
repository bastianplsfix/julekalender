const AUTH_PAGES = ["/innlogging", "/registrer"];

/**
 * Sider og API-er som kan brukes uten innlogging. I utvikling må også
 * Vite sine kildefiler slippe gjennom, ellers får nettleseren HTML i stedet
 * for modulene siden skal laste.
 */
export function allowsAnonymous(pathname: string, dev = false): boolean {
  return (
    pathname.startsWith("/__") ||
    pathname === "/api/auth" ||
    pathname.startsWith("/api/auth/") ||
    pathname.startsWith("/api/admin/") ||
    pathname.startsWith("/assets/") ||
    pathname === "/favicon.svg" ||
    AUTH_PAGES.includes(pathname) ||
    (dev && isDevModule(pathname))
  );
}

function isDevModule(pathname: string): boolean {
  return (
    pathname.startsWith("/@") ||
    pathname.startsWith("/src/") ||
    pathname.startsWith("/pages/") ||
    pathname.startsWith("/node_modules/") ||
    pathname.startsWith("/.vite/")
  );
}

/**
 * Stien man skal til etter innlogging. Bare stier på dette nettstedet, og
 * aldri tilbake til innloggingssidene.
 */
export function nextPath(value: string | null): string {
  if (
    value === null ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.startsWith("/\\")
  ) {
    return "/";
  }

  let url: URL;
  try {
    url = new URL(value, "https://julekalender.local");
  } catch {
    return "/";
  }
  if (url.origin !== "https://julekalender.local") return "/";

  const path = `${url.pathname}${url.search}`;
  if (AUTH_PAGES.some((page) => path === page || path.startsWith(`${page}?`))) return "/";
  return path;
}
