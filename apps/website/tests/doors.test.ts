import { describe, expect, it } from "vite-plus/test";
import { doors } from "../src/calendar";
import { doorContent } from "../src/doors";

const withContent = doors().flatMap((door) => {
  const content = doorContent(door.day);
  return content ? [{ day: door.day, content }] : [];
});

describe("innhold", () => {
  it("har innhold i luke 1", () => {
    expect(doorContent(1)?.title).toBe("Connections");
  });

  it("legger bare innhold i luker som finnes", () => {
    for (let day = 1; day <= 31; day++) {
      if (doorContent(day)) expect(doors().some((door) => door.day === day)).toBe(true);
    }
  });

  describe.each(withContent)("luke $day", ({ content }) => {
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
});
