import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { loader as calendarLoader } from "../pages/index.server";
import type { Props as CalendarProps } from "../pages/index.server";
import { loader as doorLoader } from "../pages/luke/[dag].server";
import type { Props as DoorProps } from "../pages/luke/[dag].server";
import { parseOsloTime } from "../src/clock";

function context(path: string, params: Record<string, string> = {}) {
  return {
    req: { url: `https://julekalender.test${path}`, param: () => params },
    notFound: () => new Response(null, { status: 404 }),
  } as never;
}

async function loadDoor(dag: string): Promise<DoorProps | Response> {
  return (await doorLoader(context(`/luke/${dag}`, { dag }))) as DoorProps | Response;
}

async function loadCalendar(): Promise<CalendarProps> {
  return (await calendarLoader(context("/"))) as CalendarProps;
}

function at(time: string) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(parseOsloTime(time)!);
}

afterEach(() => {
  vi.useRealTimers();
});

describe("lukesiden", () => {
  it("sender ikke innholdet før luken åpner", async () => {
    at("2026-12-01T09:59");
    const result = await loadDoor("1");
    expect(result).toMatchObject({ day: 1, status: "locked" });
    expect(JSON.stringify(result)).not.toContain("SLEDE");
  });

  it("sender brettet, men ikke fasiten, fra klokka 10:00", async () => {
    at("2026-12-01T10:00");
    const result = await loadDoor("1");
    expect(result).toMatchObject({ status: "open", answer: null });
    expect(JSON.stringify(result)).toContain("SLEDE");
    expect(JSON.stringify(result)).not.toContain("Julenissen");
  });

  it("sender fasiten fra klokka 15:00", async () => {
    at("2026-12-01T15:00");
    const result = await loadDoor("1");
    expect(result).toMatchObject({ status: "open" });
    expect(JSON.stringify(result)).toContain("Julenissen");
  });

  it("gir 404 for dager uten luke", async () => {
    at("2026-12-24T12:00");
    for (const dag of ["5", "24", "0", "abc", "01x"]) {
      const result = await loadDoor(dag);
      expect(result).toBeInstanceOf(Response);
      expect((result as Response).status).toBe(404);
    }
  });
});

describe("kalendersiden", () => {
  it("viser bare titler på luker som er åpnet", async () => {
    at("2026-12-01T09:00");
    const before = await loadCalendar();
    expect(before.doors[0]).toMatchObject({ day: 1, open: false, title: null, isToday: true });
    expect(before.nextOpensAt?.toISOString()).toBe("2026-12-01T09:00:00.000Z");

    at("2026-12-01T10:00");
    const after = await loadCalendar();
    expect(after.doors[0]).toMatchObject({ day: 1, open: true, title: "Connections" });
    expect(after.doors[1]).toMatchObject({ day: 2, open: false, title: null });
  });
});
