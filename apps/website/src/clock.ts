import { osloTime } from "./calendar";

/**
 * Tidspunktet en forespørsel skal vurderes mot.
 *
 * I utvikling kan du late som det er et annet tidspunkt med
 * `?now=2026-12-07T10:00` (norsk tid). I produksjon brukes alltid serverens klokke,
 * så ingen kan åpne luker før tiden.
 */
export function requestTime(url: string): Date {
  if (import.meta.env.DEV) {
    const override = parseOsloTime(new URL(url).searchParams.get("now"));
    if (override) return override;
  }
  return new Date();
}

/** `?now=…` fra forespørselen i utvikling, så bildene bruker samme tidspunkt som siden. */
export function devTimeQuery(url: string): string {
  if (!import.meta.env.DEV) return "";
  const now = new URL(url).searchParams.get("now");
  return now ? `?now=${encodeURIComponent(now)}` : "";
}

export function parseOsloTime(value: string | null): Date | undefined {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/);
  if (!match) return undefined;
  const [, year, month, day, hour = "0", minute = "0"] = match;
  return osloTime(Number(year), Number(month), Number(day), Number(hour), Number(minute));
}
