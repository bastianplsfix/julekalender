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
 * «Hjem alene (1990)» og «hjemalene» regnes som det samme. Ett tastefeil
 * godtas også: en bokstav for mye, for lite, eller to nabo-bokstaver byttet om.
 */
export function isCorrectGuess(guess: string, answer: Answer): boolean {
  const normalized = normalize(guess);
  if (!normalized) return false;
  return candidates(answer).some((candidate) => oneTypoApart(normalized, normalize(candidate)));
}

/** Lik, eller nøyaktig ett innskudd, én sletting eller ett bytte av to nabo-bokstaver. */
function oneTypoApart(guess: string, answer: string): boolean {
  if (guess === answer) return true;
  const diff = guess.length - answer.length;
  if (diff === 0) return oneSwap(guess, answer);
  if (Math.abs(diff) !== 1) return false;
  const [shorter, longer] = diff < 0 ? [guess, answer] : [answer, guess];
  let index = 0;
  while (index < shorter.length && shorter[index] === longer[index]) index++;
  return shorter.slice(index) === longer.slice(index + 1);
}

function oneSwap(guess: string, answer: string): boolean {
  let index = 0;
  while (index < guess.length && guess[index] === answer[index]) index++;
  if (index >= guess.length - 1) return false;
  return (
    guess[index] === answer[index + 1] &&
    guess[index + 1] === answer[index] &&
    guess.slice(index + 2) === answer.slice(index + 2)
  );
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
