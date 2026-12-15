import { describe, expect, it } from "vite-plus/test";
import { doors } from "../src/calendar";
import { doorContent } from "../src/doors";
import { attemptLimit, validate } from "../src/puzzles/server";
import type { DoorContent } from "../src/puzzles/types";

const all: { name: string; content: DoorContent }[] = doors().flatMap((door) => {
  const content = doorContent(door.day);
  return content ? [{ name: `luke ${door.day}`, content }] : [];
});

describe("innhold", () => {
  it("har en bildegåte i luke 1, 7 og 16, Connections i luke 2, 10, 15, 17 og 23, et spørsmål i luke 3, 18 og 22, en lydgåte i luke 4, 8, 11 og 21, stedsgåter i luke 9 og rebus i luke 14", () => {
    expect(doorContent(1)?.type).toBe("frames");
    expect(doorContent(2)?.type).toBe("connections");
    expect(doorContent(3)?.type).toBe("question");
    expect(doorContent(4)?.type).toBe("audio");
    expect(doorContent(7)?.type).toBe("frames");
    expect(doorContent(8)?.type).toBe("audio");
    expect(doorContent(9)?.type).toBe("riddles");
    expect(doorContent(10)?.type).toBe("connections");
    expect(doorContent(11)?.type).toBe("audio");
    expect(doorContent(14)?.type).toBe("riddles");
    expect(doorContent(15)?.type).toBe("connections");
    expect(doorContent(16)?.type).toBe("frames");
    expect(doorContent(17)?.type).toBe("connections");
    expect(doorContent(18)?.type).toBe("question");
    expect(doorContent(21)?.type).toBe("audio");
    expect(doorContent(22)?.type).toBe("question");
    expect(doorContent(23)?.type).toBe("connections");
  });

  it("gir høyst 24 forsøk, og bildegåten stopper når bildene er brukt opp", () => {
    const frames = doorContent(1);
    const question = doorContent(3);
    expect(question && attemptLimit(question)).toBe(24);
    expect(attemptLimit(doorContent(9)!)).toBeUndefined();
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
