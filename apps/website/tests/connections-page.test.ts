import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { loader } from "../pages/luke/[dag].server";
import { at, fakeContext } from "./context";

// Ingen luke bruker Connections akkurat nå, så vi later som luke 1 gjør det.
vi.mock("../src/doors", async (importOriginal) => {
  const original = await importOriginal<typeof import("../src/doors")>();
  const { default: connections } = await import("../src/doors/connections-1");
  return { ...original, doorContent: (day: number) => (day === 1 ? connections : undefined) };
});

async function loadDoor1(time: string) {
  at(time);
  return JSON.stringify(await loader(fakeContext({ path: "/luke/1", params: { dag: "1" } })));
}

afterEach(() => {
  vi.useRealTimers();
});

describe("Connections-luke", () => {
  it("sender ikke ordene før luken åpner", async () => {
    expect(await loadDoor1("2026-12-01T09:59")).not.toContain("SLEDE");
  });

  it("sender brettet, men ikke fasiten, fra klokka 10:00", async () => {
    const page = await loadDoor1("2026-12-01T10:00");
    expect(page).toContain("SLEDE");
    expect(page).not.toContain("Julenissen");
    expect(page).toContain('"refreshAt":"2026-12-01T14:00:00.000Z"');
  });

  it("sender fasiten fra klokka 15:00", async () => {
    const page = await loadDoor1("2026-12-01T15:00");
    expect(page).toContain("Julenissen");
    expect(page).toContain('"refreshAt":null');
  });
});
