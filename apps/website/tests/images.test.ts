import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { GET as listImages } from "../routes/api/admin/bilder/index";
import { PUT as uploadImage } from "../routes/api/admin/bilder/[mappe]/[navn]";
import { GET as getImage } from "../routes/api/luke/[dag]/bilder/[nr]";
import { at, fakeContext } from "./context";

const TOKEN = "en-lang-test-nokkel-123";

const { bucket, mockEnv } = vi.hoisted(() => ({
  bucket: new Map<string, { data: Uint8Array; contentType: string }>(),
  mockEnv: { ADMIN_TOKEN: undefined as string | undefined },
}));

// R2 i minnet.
vi.mock("void/storage", () => ({
  storage: {
    async get(key: string) {
      const object = bucket.get(key);
      if (!object) return null;
      return {
        body: object.data,
        httpEtag: `"${key}"`,
        writeHttpMetadata: (headers: Headers) => headers.set("content-type", object.contentType),
      };
    },
    async put(key: string, value: ArrayBuffer, options: { httpMetadata: { contentType: string } }) {
      bucket.set(key, {
        data: new Uint8Array(value),
        contentType: options.httpMetadata.contentType,
      });
    },
    async list() {
      return {
        truncated: false,
        objects: [...bucket].map(([key, object]) => ({
          key,
          size: object.data.byteLength,
          uploaded: new Date("2026-11-30T12:00:00Z"),
        })),
      };
    },
  },
}));

vi.mock("void/env", () => ({ env: mockEnv }));

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);

function upload(
  mappe: string,
  navn: string,
  {
    token = TOKEN,
    type = "image/png",
    body = PNG,
  }: { token?: string; type?: string; body?: Uint8Array } = {},
) {
  return uploadImage(
    fakeContext({
      path: `/api/admin/bilder/${mappe}/${navn}`,
      params: { mappe, navn },
      headers: { authorization: `Bearer ${token}`, "content-type": type },
      body,
    }),
  ) as Promise<Response | { key: string; size: number }>;
}

function image(dag: string, nr: string) {
  return getImage(
    fakeContext({ path: `/api/luke/${dag}/bilder/${nr}`, params: { dag, nr } }),
  ) as Promise<Response>;
}

beforeEach(() => {
  bucket.clear();
  mockEnv.ADMIN_TOKEN = TOKEN;
});

afterEach(() => {
  vi.useRealTimers();
});

describe("opplasting", () => {
  it("lagrer bildet i R2 med riktig content-type", async () => {
    expect(await upload("luke-01", "1")).toEqual({ key: "luke-01/1", size: PNG.byteLength });
    expect(bucket.get("luke-01/1")).toEqual({ data: PNG, contentType: "image/png" });
  });

  it("tar også imot lydklipp til lydgåter", async () => {
    const MP3 = new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0]);
    expect(await upload("luke-09", "1", { type: "audio/mpeg", body: MP3 })).toEqual({
      key: "luke-09/1",
      size: MP3.byteLength,
    });
    expect(bucket.get("luke-09/1")).toEqual({ data: MP3, contentType: "audio/mpeg" });
  });

  it("krever riktig ADMIN_TOKEN", async () => {
    expect(((await upload("luke-01", "1", { token: "feil" })) as Response).status).toBe(401);
    expect(bucket.size).toBe(0);
  });

  it("er slått av når ADMIN_TOKEN mangler eller er for kort", async () => {
    mockEnv.ADMIN_TOKEN = undefined;
    expect(((await upload("luke-01", "1", { token: "" })) as Response).status).toBe(401);
    mockEnv.ADMIN_TOKEN = "kort";
    expect(((await upload("luke-01", "1", { token: "kort" })) as Response).status).toBe(401);
  });

  it("avviser ugyldige nøkler, filer som ikke er bilder og tomme filer", async () => {
    expect(((await upload("Luke-01", "1")) as Response).status).toBe(400);
    expect(((await upload("luke-01", "1.png")) as Response).status).toBe(400);
    expect(((await upload("luke-01", "1", { type: "text/html" })) as Response).status).toBe(415);
    expect(((await upload("luke-01", "1", { body: new Uint8Array() })) as Response).status).toBe(
      400,
    );
    expect(bucket.size).toBe(0);
  });

  it("lister det som ligger i R2, men bare med riktig nøkkel", async () => {
    await upload("luke-01", "1");
    const list = (headers: Record<string, string>) =>
      listImages(fakeContext({ path: "/api/admin/bilder", headers })) as Promise<unknown>;
    expect(await list({ authorization: `Bearer ${TOKEN}` })).toEqual({
      objects: [{ key: "luke-01/1", size: PNG.byteLength, uploaded: "2026-11-30T12:00:00.000Z" }],
    });
    expect(((await list({})) as Response).status).toBe(401);
  });
});

describe("bildevisning", () => {
  beforeEach(async () => {
    await upload("luke-01", "1");
  });

  it("viser ikke bildene før luken åpner", async () => {
    at("2026-12-01T09:59");
    expect((await image("1", "1")).status).toBe(404);
  });

  it("henter bildet fra R2 når luken er åpen", async () => {
    at("2026-12-01T10:00");
    const response = await image("1", "1");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(PNG);
  });

  it("gir 404 for bilder som ikke finnes eller ikke er lastet opp", async () => {
    at("2026-12-01T10:00");
    for (const nr of ["0", "2", "7", "1.5", "abc"]) {
      expect((await image("1", nr)).status, nr).toBe(404);
    }
    expect((await image("2", "1")).status).toBe(404);
  });
});
