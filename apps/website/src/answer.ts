/**
 * Sammenligner et gjett med svaret. Store og små bokstaver, tegnsetting,
 * mellomrom, æøå og et årstall bak tittelen spiller ingen rolle, så
 * «Hjem alene (1990)» og «hjemalene» regnes som det samme.
 */
export function isCorrectGuess(guess: string, answer: { title: string; accept?: string[] }) {
  const normalized = normalize(guess);
  if (!normalized) return false;
  return [answer.title, ...(answer.accept ?? [])].some(
    (candidate) => normalize(candidate) === normalized,
  );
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
