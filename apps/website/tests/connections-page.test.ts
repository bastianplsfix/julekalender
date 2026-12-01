import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { loader } from "../pages/luke/[dag].server";
import { at, fakeContext } from "./context";

async function loadDoor2(time: string) {
  at(time);
  return JSON.stringify(await loader(fakeContext({ path: "/luke/2", params: { dag: "2" } })));
}

afterEach(() => {
  vi.useRealTimers();
});

describe("Connections-luke", () => {
  it("sender ikke ordene før luken åpner", async () => {
    expect(await loadDoor2("2026-12-02T09:59")).not.toContain("SLEDE");
  });

  it("sender brettet, men ikke fasiten, fra klokka 10:00", async () => {
    const page = await loadDoor2("2026-12-02T10:00");
    expect(page).toContain("SLEDE");
    expect(page).not.toContain("Julenissen");
    expect(page).toContain('"refreshAt":"2026-12-02T14:00:00.000Z"');
  });

  it("sender fasiten fra klokka 15:00", async () => {
    const page = await loadDoor2("2026-12-02T15:00");
    expect(page).toContain("Julenissen");
    expect(page).toContain('"refreshAt":null');
  });
});
