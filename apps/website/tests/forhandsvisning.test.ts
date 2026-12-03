import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { GET as getPreview } from "../routes/api/luke/[dag]/forhandsvisning";
import { clearPreviewCache } from "../src/puzzles/audio/server";
import { at, fakeContext } from "./context";

const PREVIEW =
  "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ab/cd/ef/preview.m4a";

const fetchMock = vi.fn(async (_url: string) =>
  Response.json({ results: [{ previewUrl: PREVIEW }] }),
);

async function preview(dag = "4") {
  return (await getPreview(
    fakeContext({ path: `/api/luke/${dag}/forhandsvisning`, params: { dag } }),
  )) as Response;
}

beforeEach(() => {
  clearPreviewCache();
  fetchMock.mockClear();
  fetchMock.mockImplementation(async () => Response.json({ results: [{ previewUrl: PREVIEW }] }));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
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
  });
});
