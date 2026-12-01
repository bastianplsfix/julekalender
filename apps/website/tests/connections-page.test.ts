import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { loader } from "../pages/luke/[dag].server";
import { at, fakeContext } from "./context";

async function loadDoor3(time: string) {
  at(time);
  return JSON.stringify(await loader(fakeContext({ path: "/luke/3", params: { dag: "3" } })));
}

afterEach(() => {
  vi.useRealTimers();
});

describe("Connections-luke", () => {
  it("sender ikke ordene før luken åpner", async () => {
    expect(await loadDoor3("2026-12-03T09:59")).not.toContain("SLEDE");
  });

  it("sender brettet, men ikke fasiten, fra klokka 10:00", async () => {
    const page = await loadDoor3("2026-12-03T10:00");
    expect(page).toContain("SLEDE");
    expect(page).not.toContain("Julenissen");
    expect(page).toContain('"refreshAt":"2026-12-03T14:00:00.000Z"');
  });

  it("sender fasiten fra klokka 15:00", async () => {
    const page = await loadDoor3("2026-12-03T15:00");
    expect(page).toContain("Julenissen");
    expect(page).toContain('"refreshAt":null');
  });
});
