import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { GET as getPreview } from "../routes/api/luke/[dag]/forhandsvisning";
import { clearPreviewCache } from "../src/puzzles/audio/server";
import { at, fakeContext } from "./context";

const stored = vi.hoisted(() => ({
  objects: new Map<string, string>(),
}));

vi.mock("void/storage", () => ({
  storage: {
    async get(key: string) {
      const text = stored.objects.get(key);
      if (text === undefined) return null;
      return { text: async () => text };
    },
    async put(key: string, body: string) {
      stored.objects.set(key, body);
    },
  },
}));

const PREVIEW =
  "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ab/cd/ef/preview.m4a";

const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) =>
  Response.json({ results: [{ previewUrl: PREVIEW }] }),
);

async function preview(dag = "4") {
  return (await getPreview(
    fakeContext({ path: `/api/luke/${dag}/forhandsvisning`, params: { dag } }),
  )) as Response;
}

beforeEach(() => {
  clearPreviewCache();
  stored.objects.clear();
  fetchMock.mockClear();
  fetchMock.mockImplementation(async () => Response.json({ results: [{ previewUrl: PREVIEW }] }));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("forhåndsvisningen", () => {
  it("finnes ikke før luken åpner", async () => {
    at("2026-12-04T09:59");
    expect((await preview()).status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("gir Apples adresse, men aldri sangen eller spornummeret", async () => {
    at("2026-12-04T10:00");
    const response = await preview();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ url: PREVIEW });
    expect(await (await preview()).json()).toEqual({ url: PREVIEW });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("id=1390562683");
  });

  it("gir 404 når luken ikke strømmer, eller Apple ikke har en forhåndsvisning", async () => {
    at("2026-12-04T10:00");
    expect((await preview("1")).status).toBe(404);

    fetchMock.mockImplementation(async () =>
      Response.json({ results: [{ previewUrl: "https://example.com/x.m4a" }] }),
    );
    expect((await preview()).status).toBe(404);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("spør en annen butikk når Norge har sporet uten forhåndsvisning", async () => {
    at("2026-12-08T10:00");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    fetchMock.mockImplementation(async (url: string) => {
      if (String(url).includes("country=no")) {
        return Response.json({ resultCount: 1, results: [{ trackId: 1876279184 }] });
      }
      return Response.json({ results: [{ previewUrl: PREVIEW }] });
    });

    const response = await preview("8");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ url: PREVIEW });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("id=1876279184");
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("country=no");
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain("country=us");
    expect(console.warn).toHaveBeenCalledOnce();
  });

  it("sender User-Agent og prøver igjen når Apple avviser oppslaget", async () => {
    at("2026-12-04T10:00");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    fetchMock
      .mockImplementationOnce(async () => new Response("Forbidden", { status: 403 }))
      .mockImplementationOnce(async () => Response.json({ resultCount: 0, results: [] }));

    const response = await preview();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ url: PREVIEW });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
    expect(new Headers(init?.headers).get("user-agent")).toBeTruthy();
    expect(console.warn).toHaveBeenCalledTimes(2);
  });

  it("gir opp etter tre forsøk, og bruker da en eldre lagret adresse", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    at("2026-12-04T10:00");
    expect((await preview()).status).toBe(200);

    fetchMock.mockImplementation(async () => new Response("Too Many", { status: 429 }));
    at("2026-12-05T11:00");
    const response = await preview();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ url: PREVIEW });
    expect(fetchMock).toHaveBeenCalledTimes(4);

    clearPreviewCache();
    stored.objects.clear();
    expect((await preview()).status).toBe(404);
  });

  it("bruker en lagret adresse når iTunes svarer 403", async () => {
    at("2026-12-08T10:00");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    stored.objects.set(
      "forhandsvisning/1876279184",
      JSON.stringify({ url: PREVIEW, at: Date.now() }),
    );
    fetchMock.mockImplementation(async () => new Response("Forbidden", { status: 403 }));

    const response = await preview("8");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ url: PREVIEW });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
