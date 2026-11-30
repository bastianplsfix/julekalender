/** Et svar som skal skrives inn, med eventuelle andre svar som også godtas. */
export interface Answer {
  /** Svaret slik det vises når det er gjettet eller fasiten er ute. */
  title: string;
  /** Andre svar som også godtas, for eksempel en originaltittel eller et kallenavn. */
  accept?: string[];
}

/**
 * Sammenligner et gjett med svaret. Store og små bokstaver, tegnsetting,
 * mellomrom, æøå og et årstall bak tittelen spiller ingen rolle, så
 * «Hjem alene (1990)» og «hjemalene» regnes som det samme.
 */
export function isCorrectGuess(guess: string, answer: Answer): boolean {
  const normalized = normalize(guess);
  if (!normalized) return false;
  return candidates(answer).some((candidate) => normalize(candidate) === normalized);
}

/** Feil i et svar, for `validate` i oppgavetypene. */
export function validateAnswer(answer: Answer): string[] {
  return candidates(answer)
    .filter((candidate) => !normalize(candidate))
    .map((candidate) => `Svaret «${candidate}» kan ikke gjettes (er det tomt?)`);
}

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s*\(?\b(1[89]|20)\d{2}\)?\s*$/, "")
    .replace(/æ/g, "ae")
    .replace(/ø/g, "o")
    .replace(/&/g, "og")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function candidates(answer: Answer): string[] {
  return [answer.title, ...(answer.accept ?? [])];
}
