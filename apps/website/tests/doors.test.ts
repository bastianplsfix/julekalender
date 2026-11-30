import { describe, expect, it } from "vite-plus/test";
import { isCorrectGuess } from "../src/answer";
import { doors } from "../src/calendar";
import { doorContent } from "../src/doors";
import connections1 from "../src/doors/connections-1";
import type { ConnectionsDoor, FramesDoor } from "../src/doors/types";
import { IMAGE_KEY } from "../src/images";

const scheduled = doors().flatMap((door) => {
  const content = doorContent(door.day);
  return content ? [{ name: `luke ${door.day}`, content }] : [];
});

// Innhold som er klart, men ikke lagt i noen luke ennå, sjekkes også.
const all = [...scheduled, { name: "connections-1", content: connections1 }];

const connections = all.filter(
  (entry): entry is { name: string; content: ConnectionsDoor } =>
    entry.content.type === "connections",
);
const frames = all.filter(
  (entry): entry is { name: string; content: FramesDoor } => entry.content.type === "frames",
);

describe("innhold", () => {
  it("har en bildegåte i luke 1", () => {
    expect(doorContent(1)?.type).toBe("frames");
  });

  it("legger bare innhold i luker som finnes", () => {
    for (let day = 1; day <= 31; day++) {
      if (doorContent(day)) expect(doors().some((door) => door.day === day)).toBe(true);
    }
  });
});

describe.each(connections)("$name (connections)", ({ content }) => {
  it("har 16 forskjellige ord", () => {
    expect(content.words).toHaveLength(16);
    expect(new Set(content.words).size).toBe(16);
  });

  it("har en fasit med fire grupper på fire ord, én i hver farge", () => {
    const groups = content.answer?.groups ?? [];
    expect(groups.map((group) => group.color).sort()).toEqual([
      "blue",
      "green",
      "purple",
      "yellow",
    ]);
    for (const group of groups) expect(group.words).toHaveLength(4);
  });

  it("bruker nøyaktig de samme ordene i fasiten som på brettet", () => {
    const answerWords = content.answer?.groups.flatMap((group) => group.words) ?? [];
    expect([...answerWords].sort()).toEqual([...content.words].sort());
  });
});

describe.each(frames)("$name (bildegåte)", ({ content }) => {
  it("har mellom to og seks forskjellige bilder", () => {
    expect(content.frames.length).toBeGreaterThanOrEqual(2);
    expect(content.frames.length).toBeLessThanOrEqual(6);
    expect(new Set(content.frames).size).toBe(content.frames.length);
  });

  it("godtar svaret og alle alternativene", () => {
    for (const candidate of [content.answer.title, ...(content.answer.accept ?? [])]) {
      expect(isCorrectGuess(candidate, content.answer)).toBe(true);
    }
  });

  it("bruker R2-nøkler som kan lastes opp (mappe/navn uten filendelse)", () => {
    for (const key of content.frames) expect(key).toMatch(IMAGE_KEY);
  });
});
