/**
 * Koden som kreves ved registrering. Skal bare importeres fra serverkode
 * (`auth.ts`), så den ikke havner i JavaScript-en som sendes til nettleseren.
 */
const ACCESS_CODE = "Jul2010";

/** `null` når koden er godkjent, ellers meldingen som skal vises. */
export function accessCodeError(code: unknown): string | null {
  if (typeof code !== "string" || code.trim() === "") return "Skriv inn koden.";
  return constantTimeEqual(code.trim(), ACCESS_CODE) ? null : "Feil kode.";
}

/** Sammenligner uten å røpe gjennom svartiden hvor mange tegn som stemte. */
function constantTimeEqual(a: string, b: string): boolean {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  let diff = left.length ^ right.length;
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  }
  return diff === 0;
}
