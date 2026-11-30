import type { PuzzleServer } from "../types";
import type { ConnectionsContent, GroupColor, PublicConnections } from "./types";

const COLORS: GroupColor[] = ["yellow", "green", "blue", "purple"];

export const connections: PuzzleServer<ConnectionsContent, PublicConnections> = {
  toPublic(content, { answerAt, answerRevealed }) {
    const { answer, ...puzzle } = content;
    return {
      puzzle: { ...puzzle, answer: answerRevealed ? (answer ?? null) : null },
      refreshAt: answer && !answerRevealed ? answerAt : null,
    };
  },

  validate({ words, answer }) {
    const errors: string[] = [];
    if (words.length !== 16) errors.push(`Brettet har ${words.length} ord, ikke 16`);
    if (new Set(words).size !== words.length) errors.push("Brettet har samme ord flere ganger");
    if (!answer) return errors;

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
