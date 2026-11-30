/** Hjelpere for klientkomponentene til oppgavetypene. */
import { fetch } from "void/client";
import { YEAR } from "../calendar";

/** Sender et svar til svarsjekken for luken (`check` i oppgavetypens `server.ts`). */
export async function submitGuess<R>(day: number, body: Record<string, unknown>): Promise<R> {
  return (await fetch("/api/luke/[dag]/gjett", {
    method: "POST",
    params: { dag: String(day) },
    body,
  })) as R;
}

/** Nøkkelen fremgangen i en luke lagres under i `localStorage` (typen legges bak). */
export function progressKey(day: number): string {
  return `julekalender:${YEAR}:luke-${day}`;
}

/** Leser lagret fremgang. Gir `null` når det ikke finnes noe, eller det ikke kan leses. */
export function loadProgress(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

export function saveProgress(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Privat modus eller full lagring: fremgangen varer bare til siden lukkes.
  }
}

/** Kopierer et resultat til utklippstavlen. Gir meldingen som skal vises. */
export async function copyResult(text: string): Promise<string> {
  const url = `${window.location.origin}${window.location.pathname}`;
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    return "Resultatet er kopiert. Lim det inn der du vil dele det.";
  } catch {
    return "Klarte ikke å kopiere resultatet.";
  }
}
