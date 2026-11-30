import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import devTimeMiddleware from "../middleware/01.dev-time";
import { DEV_TIME_COOKIE, parseDevTime, requestTime } from "../src/clock";

afterEach(() => {
  vi.useRealTimers();
});

describe("parseDevTime", () => {
  it("forstår kortformer for desember", () => {
    expect(parseDevTime("7")?.value).toBe("2026-12-07T10:00");
    expect(parseDevTime("7")?.date.toISOString()).toBe("2026-12-07T09:00:00.000Z");
    expect(parseDevTime("7T15")?.value).toBe("2026-12-07T15:00");
    expect(parseDevTime("7T9:59")?.value).toBe("2026-12-07T09:59");
    expect(parseDevTime("24")?.value).toBe("2026-12-24T10:00");
  });

  it("forstår fulle tidspunkter", () => {
    expect(parseDevTime("2026-11-30T23:59")?.date.toISOString()).toBe("2026-11-30T22:59:00.000Z");
    expect(parseDevTime("2026-12-02")?.value).toBe("2026-12-02T00:00");
  });

  it("avviser alt annet, som betyr ekte tid", () => {
    for (const value of ["ekte", "", "abc", "0", "32", "7T24", "7T10:60", "2026-13-01", null]) {
      expect(parseDevTime(value), String(value)).toBeUndefined();
    }
  });
});

describe("requestTime i utvikling", () => {
  const cookie = `${DEV_TIME_COOKIE}=2026-12-07T10:00`;

  function request(path: string, headers: Record<string, string> = {}) {
    return new Request(`https://julekalender.test${path}`, { headers });
  }

  it("bruker ?now= først, så cookien, ellers klokka", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-30T12:00:00Z"));

    expect(requestTime(request("/?now=8T15", { cookie })).toISOString()).toBe(
      "2026-12-08T14:00:00.000Z",
    );
    expect(requestTime(request("/", { cookie: `annen=1; ${cookie}` })).toISOString()).toBe(
      "2026-12-07T09:00:00.000Z",
    );
    expect(requestTime(request("/")).toISOString()).toBe("2026-11-30T12:00:00.000Z");
  });

  it("går tilbake til ekte tid med ?now=ekte, selv om cookien er satt", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-30T12:00:00Z"));
    expect(requestTime(request("/?now=ekte", { cookie })).toISOString()).toBe(
      "2026-11-30T12:00:00.000Z",
    );
  });
});

describe("dev-middleware", () => {
  async function setCookieFor(path: string) {
    const url = new URL(`https://julekalender.test${path}`);
    const header = vi.fn();
    const context = {
      req: { query: (name: string) => url.searchParams.get(name) ?? undefined },
      header,
    };
    await devTimeMiddleware(context as never, async () => {});
    return header.mock.calls.map(([, value]) => value as string);
  }

  it("husker ?now= i en cookie", async () => {
    expect(await setCookieFor("/luke/1?now=7T15")).toEqual([
      `${DEV_TIME_COOKIE}=2026-12-07T15:00; Path=/; SameSite=Lax`,
    ]);
  });

  it("sletter cookien med ?now=ekte", async () => {
    expect(await setCookieFor("/?now=ekte")).toEqual([
      `${DEV_TIME_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`,
    ]);
  });

  it("gjør ingenting uten ?now=", async () => {
    expect(await setCookieFor("/luke/1")).toEqual([]);
  });
});
