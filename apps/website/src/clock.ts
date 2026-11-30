import { YEAR, osloTime } from "./calendar";

/** Cookien som husker det simulerte tidspunktet i utvikling (se middleware/01.dev-time.ts). */
export const DEV_TIME_COOKIE = "julekalender-now";

/**
 * Tidspunktet en forespørsel skal vurderes mot.
 *
 * I utvikling kan du late som det er et annet tidspunkt med `?now=` eller dev-panelet,
 * se README. I produksjon brukes alltid serverens klokke, så ingen kan åpne luker før tiden.
 */
export function requestTime(request: Request): Date {
  if (import.meta.env.DEV) {
    const simulated = devTime(request);
    if (simulated) return simulated.date;
  }
  return new Date();
}

/**
 * Det simulerte tidspunktet for forespørselen: `?now=` hvis den er med, ellers cookien.
 * `?now=ekte` (eller noe annet som ikke er et tidspunkt) betyr ekte tid.
 */
export function devTime(request: Request): DevTime | undefined {
  const query = new URL(request.url).searchParams.get("now");
  if (query !== null) return parseDevTime(query);
  return parseDevTime(readCookie(request.headers.get("cookie"), DEV_TIME_COOKIE));
}

export interface DevTime {
  date: Date;
  /** Tidspunktet skrevet ut fullt, for eksempel «2026-12-07T10:00». */
  value: string;
}

/**
 * Leser et tidspunkt i norsk tid. Godtar `2026-12-07T10:00` og `2026-12-07`, og kortformer
 * for desember i kalenderåret: `7` (klokka 10:00), `7T15` og `7T09:59`.
 */
export function parseDevTime(value: string | null | undefined): DevTime | undefined {
  const full = value?.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/);
  const short = value?.match(/^(\d{1,2})(?:T(\d{1,2})(?::(\d{2}))?)?$/);
  const parts = full
    ? [full[1], full[2], full[3], full[4] ?? "0", full[5] ?? "0"]
    : short
      ? [String(YEAR), "12", short[1], short[2] ?? "10", short[3] ?? "0"]
      : undefined;
  if (!parts) return undefined;

  const [year, month, day, hour, minute] = parts.map(Number) as [
    number,
    number,
    number,
    number,
    number,
  ];
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return undefined;

  return {
    date: osloTime(year, month, day, hour, minute),
    value: `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}`,
  };
}

/** Tidspunktet som `Date`, for tester og andre steder som bare trenger det. */
export function parseOsloTime(value: string | null): Date | undefined {
  return parseDevTime(value)?.date;
}

function readCookie(header: string | null, name: string): string | undefined {
  for (const part of header?.split(";") ?? []) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return undefined;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}
