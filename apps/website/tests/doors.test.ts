import { describe, expect, it } from "vite-plus/test";
import { doors } from "../src/calendar";
import { doorContent } from "../src/doors";
import connections1 from "../src/doors/connections-1";
import { attemptLimit, validate } from "../src/puzzles/server";
import type { DoorContent } from "../src/puzzles/types";

const scheduled = doors().flatMap((door) => {
  const content = doorContent(door.day);
  return content ? [{ name: `luke ${door.day}`, content }] : [];
});

// Innhold som er klart, men ikke lagt i noen luke ennå, sjekkes også.
const all: { name: string; content: DoorContent }[] = [
  ...scheduled,
  { name: "connections-1", content: connections1 },
];

describe("innhold", () => {
  it("har en bildegåte i luke 1 og et spørsmål i luke 2", () => {
    expect(doorContent(1)?.type).toBe("frames");
    expect(doorContent(2)?.type).toBe("question");
  });

  it("gir høyst 24 forsøk, og bildegåten stopper når bildene er brukt opp", () => {
    const frames = doorContent(1);
    const question = doorContent(2);
    expect(question && attemptLimit(question)).toBe(24);
    expect(frames && attemptLimit(frames)).toBe(
      frames && "frames" in frames ? frames.frames.length : 0,
    );
  });

  it("legger bare innhold i luker som finnes", () => {
    for (let day = 1; day <= 31; day++) {
      if (doorContent(day)) expect(doors().some((door) => door.day === day)).toBe(true);
    }
  });

  it.each(all)("$name er gyldig", ({ content }) => {
    expect(content.title.trim()).not.toBe("");
    expect(validate(content)).toEqual([]);
  });
});
