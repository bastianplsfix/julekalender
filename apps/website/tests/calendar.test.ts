import { describe, expect, it } from "vite-plus/test";
import {
  doors,
  findDoor,
  formatDate,
  isAnswerRevealed,
  isOpen,
  nextDoor,
  osloTime,
  todayInDecember,
} from "../src/calendar";
import { parseOsloTime } from "../src/clock";

describe("doors", () => {
  it("har en luke hver arbeidsdag fra 1. til 23. desember", () => {
    expect(doors(2026).map((door) => door.day)).toEqual([
      1, 2, 3, 4, 7, 8, 9, 10, 11, 14, 15, 16, 17, 18, 21, 22, 23,
    ]);
  });

  it("åpner klokka 10:00 norsk tid", () => {
    expect(findDoor(1, 2026)?.opensAt.toISOString()).toBe("2026-12-01T09:00:00.000Z");
    expect(findDoor(23, 2026)?.opensAt.toISOString()).toBe("2026-12-23T09:00:00.000Z");
  });

  it("viser fasiten klokka 15:00 norsk tid", () => {
    expect(findDoor(1, 2026)?.answerAt.toISOString()).toBe("2026-12-01T14:00:00.000Z");
  });

  it("har ingen luker i helgene", () => {
    expect(findDoor(5, 2026)).toBeUndefined();
    expect(findDoor(6, 2026)).toBeUndefined();
    expect(findDoor(24, 2026)).toBeUndefined();
  });
});

describe("isOpen", () => {
  const door = findDoor(1, 2026)!;

  it("er stengt til klokka er 10:00", () => {
    expect(isOpen(door, parseOsloTime("2026-11-30T23:59")!)).toBe(false);
    expect(isOpen(door, new Date("2026-12-01T08:59:59.999Z"))).toBe(false);
  });

  it("er åpen fra klokka 10:00 og resten av desember", () => {
    expect(isOpen(door, new Date("2026-12-01T09:00:00.000Z"))).toBe(true);
    expect(isOpen(door, parseOsloTime("2026-12-24T12:00")!)).toBe(true);
  });

  it("holder fasiten skjult til klokka 15:00", () => {
    expect(isAnswerRevealed(door, parseOsloTime("2026-12-01T14:59")!)).toBe(false);
    expect(isAnswerRevealed(door, parseOsloTime("2026-12-01T15:00")!)).toBe(true);
  });
});

describe("nextDoor", () => {
  it("hopper over helgen", () => {
    expect(nextDoor(parseOsloTime("2026-12-04T10:00")!, 2026)?.day).toBe(7);
  });

  it("er tom når alle lukene er åpnet", () => {
    expect(nextDoor(parseOsloTime("2026-12-23T10:00")!, 2026)).toBeUndefined();
  });
});

describe("osloTime", () => {
  it("tar hensyn til sommertid", () => {
    expect(osloTime(2026, 7, 1, 10, 0).toISOString()).toBe("2026-07-01T08:00:00.000Z");
    expect(osloTime(2026, 12, 1, 10, 0).toISOString()).toBe("2026-12-01T09:00:00.000Z");
  });
});

describe("todayInDecember", () => {
  it("bruker norsk dato, ikke UTC", () => {
    expect(todayInDecember(new Date("2026-12-01T23:30:00.000Z"), 2026)).toBe(2);
  });

  it("er tom utenfor desember", () => {
    expect(todayInDecember(new Date("2026-11-30T12:00:00.000Z"), 2026)).toBeUndefined();
  });
});

describe("formatDate", () => {
  it("skriver ukedag og dato på norsk", () => {
    expect(formatDate(findDoor(1, 2026)!)).toBe("tirsdag 1. desember");
    expect(formatDate(findDoor(7, 2026)!)).toBe("mandag 7. desember");
  });
});
