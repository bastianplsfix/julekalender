import { vi } from "vite-plus/test";
import { parseOsloTime } from "../src/clock";

interface Request {
  path: string;
  params?: Record<string, string>;
  headers?: Record<string, string>;
  /** JSON-innhold for `c.req.json()`, eller rå bytes for `c.req.arrayBuffer()`. */
  body?: unknown;
}

/** En minimal Hono-kontekst for å kalle loadere og ruter direkte. */
export function fakeContext({ path, params = {}, headers = {}, body }: Request) {
  const lowerHeaders = Object.fromEntries(
    Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value]),
  );
  return {
    req: {
      url: `https://julekalender.test${path}`,
      param: (name?: string) => (name === undefined ? params : params[name]),
      header: (name: string) => lowerHeaders[name.toLowerCase()],
      json: async () => body,
      arrayBuffer: async () =>
        body instanceof Uint8Array ? body.slice().buffer : new ArrayBuffer(0),
    },
    notFound: () => new Response(null, { status: 404 }),
    json: (data: unknown, status = 200) => Response.json(data, { status }),
    text: (text: string, status = 200) => new Response(text, { status }),
  } as never;
}

/** Later som klokka er `time` (norsk tid). */
export function at(time: string): void {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(parseOsloTime(time)!);
}
