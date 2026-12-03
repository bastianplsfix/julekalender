import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { GET as getClip } from "../routes/api/luke/[dag]/lyd/[nr]";
import type { AudioContent } from "../src/puzzles/audio/types";
import type { ResultRow } from "../src/results";
import { at, fakeContext } from "./context";

const state = vi.hoisted(() => ({
  user: null as { id: string } | null,
  row: null as ResultRow | null,
  bucket: new Map<string, Uint8Array>(),
}));

const content: AudioContent = {
  type: "audio",
  title: "Julesangen",
  intro: "Hvilken sang?",
  clips: ["luke-09/1", "luke-09/2", "luke-09/3"],
  answer: { title: "Last Christmas" },
};

// Ingen luke har en lydgåte ennå, så vi later som luke 9 har det.
vi.mock("../src/doors", () => ({
  doorContent: (day: number) => (day === 9 ? content : undefined),
}));

vi.mock("void/auth", () => ({ getUser: () => state.user }));

vi.mock("../src/results", () => ({
  findResult: async (userId: string, day: number) =>
    state.row?.userId === userId && state.row.day === day ? state.row : null,
}));

vi.mock("void/storage", () => ({
  storage: {
    async get(key: string) {
      const data = state.bucket.get(key);
      if (!data) return null;
      return {
        body: data,
        httpEtag: `"${key}"`,
        writeHttpMetadata: (headers: Headers) => headers.set("content-type", "audio/mpeg"),
      };
    },
  },
}));

async function clip(nr: string, dag = "9") {
  return (await getClip(
    fakeContext({ path: `/api/luke/${dag}/lyd/${nr}`, params: { dag, nr } }),
  )) as Response;
}

beforeEach(() => {
  for (const key of content.clips ?? []) state.bucket.set(key, new TextEncoder().encode(key));
  state.user = { id: "bruker" };
});

afterEach(() => {
  state.user = null;
  state.row = null;
  state.bucket.clear();
  vi.useRealTimers();
});

describe("lydklippene", () => {
  it("finnes ikke før luken åpner", async () => {
    at("2026-12-09T09:59");
    expect((await clip("1")).status).toBe(404);
  });

  it("gir det første klippet med en gang", async () => {
    at("2026-12-09T10:00");
    const response = await clip("1");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("audio/mpeg");
    expect(await response.text()).toBe("luke-09/1");
  });

  it("låser opp ett klipp til for hvert forsøk", async () => {
    at("2026-12-09T10:00");
    expect((await clip("2")).status).toBe(403);

    state.row = { userId: "bruker", day: 9, attempts: 1, solved: false };
    expect((await clip("2")).status).toBe(200);
    expect((await clip("3")).status).toBe(403);
  });

  it("gir alle klippene når luken er løst", async () => {
    at("2026-12-09T10:00");
    state.row = { userId: "bruker", day: 9, attempts: 1, solved: true };
    expect((await clip("3")).status).toBe(200);
  });

  it("gir bare det første klippet uten innlogging", async () => {
    at("2026-12-09T10:00");
    state.user = null;
    expect((await clip("1")).status).toBe(200);
    expect((await clip("2")).status).toBe(403);
  });

  it("gir 404 for klipp som ikke finnes eller ikke er lastet opp", async () => {
    at("2026-12-09T10:00");
    for (const nr of ["0", "4", "abc", "1.5"]) expect((await clip(nr)).status).toBe(404);
    state.bucket.delete("luke-09/1");
    expect((await clip("1")).status).toBe(404);
    expect((await clip("1", "8")).status).toBe(404);
  });
});
