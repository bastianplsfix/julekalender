import type { PuzzleServer } from "../types";
import type {
  ConnectionsContent,
  ConnectionsGroup,
  ConnectionsResult,
  GroupColor,
  PublicConnections,
} from "./types";

const COLORS: GroupColor[] = ["yellow", "green", "blue", "purple"];

/** Som i originalen: fire feil, så er spillet over. */
export const MISTAKES = 4;

export const connections: PuzzleServer<ConnectionsContent, PublicConnections> = {
  toPublic(content, { answerAt, answerRevealed }) {
    const { answer, ...puzzle } = content;
    return {
      puzzle: { ...puzzle, answer: answerRevealed ? answer : null },
      refreshAt: answerRevealed ? null : answerAt,
    };
  },

  /**
   * `{ guess, found, last }`: `guess` er fire ord, og `found` er gruppene som
   * allerede er funnet. Serveren husker ikke gruppene selv, men godtar bare
   * grupper som stemmer med fasiten, så `found` kan ikke brukes til å jukse.
   */
  check(content, input): ConnectionsResult {
    const { groups } = content.answer;
    const guess = boardWords(input.guess, content.words);
    const group = guess ? (groups.find((g) => overlap(g, guess) === 4) ?? null) : null;

    const found = new Set<ConnectionsGroup>();
    if (Array.isArray(input.found)) {
      for (const words of input.found) {
        const match = boardWords(words, content.words);
        const known = match && groups.find((g) => overlap(g, match) === 4);
        if (known) found.add(known);
      }
    }
    if (group) found.add(group);

    const correct = group !== null && found.size === groups.length;
    const oneAway = guess !== null && !group && groups.some((g) => overlap(g, guess) === 3);
    const over = correct || (!group && input.last === true);
    return {
      correct,
      partial: group !== null && !correct,
      group,
      oneAway,
      answer: over ? content.answer : null,
    };
  },

  attemptLimit: () => MISTAKES,

  counts: (_content, context) => !context.answerRevealed,

  validate({ words, answer }) {
    const errors: string[] = [];
    if (words.length !== 16) errors.push(`Brettet har ${words.length} ord, ikke 16`);
    if (new Set(words).size !== words.length) errors.push("Brettet har samme ord flere ganger");

    const colors = answer.groups.map((group) => group.color).sort();
    if (colors.join() !== [...COLORS].sort().join()) {
      errors.push("Fasiten må ha én gruppe i hver farge: gul, grønn, blå og lilla");
    }
    for (const group of answer.groups) {
      if (group.words.length !== 4) errors.push(`«${group.title}» har ${group.words.length} ord`);
    }
    const answerWords = answer.groups.flatMap((group) => group.words).sort();
    if (answerWords.join() !== [...words].sort().join()) {
      errors.push("Fasiten bruker ikke nøyaktig de samme ordene som brettet");
    }
    return errors;
  },
};

/** Fire forskjellige ord fra brettet, ellers `null`. */
function boardWords(value: unknown, board: string[]): string[] | null {
  if (!Array.isArray(value) || value.length !== 4) return null;
  if (!value.every((word) => typeof word === "string" && board.includes(word))) return null;
  return new Set(value).size === 4 ? (value as string[]) : null;
}

function overlap(group: ConnectionsGroup, words: string[]): number {
  return words.filter((word) => group.words.includes(word)).length;
}
