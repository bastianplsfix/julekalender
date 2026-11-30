/**
 * Når lukene åpner. Alle tider er norsk tid (Europe/Oslo), uansett hvor
 * serveren eller nettleseren befinner seg.
 */

export const YEAR = 2026;
export const TIME_ZONE = "Europe/Oslo";

/** Klokkeslett luken åpner. */
export const OPENS_AT = { hour: 10, minute: 0 };

/** Klokkeslett fasiten for dagens luke vises ("på slutten av dagen"). */
export const ANSWER_AT = { hour: 15, minute: 0 };

/** Siste luke åpnes denne datoen i desember. */
export const LAST_DAY = 23;

/** Ukedager indeksert etter `Date#getUTCDay()` (0 = søndag). */
const WEEKDAYS = ["søndag", "mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag"];

export interface Door {
  /** Datoen i desember. Brukes også som lukenummer og i URL-en. */
  day: number;
  /** 1 = mandag … 5 = fredag. */
  weekday: number;
  opensAt: Date;
  answerAt: Date;
}

/** Arbeidsdager (mandag–fredag) fra 1. desember til og med {@link LAST_DAY}. */
export function doors(year = YEAR): Door[] {
  const result: Door[] = [];
  for (let day = 1; day <= LAST_DAY; day++) {
    const weekday = new Date(Date.UTC(year, 11, day)).getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    result.push({
      day,
      weekday,
      opensAt: osloTime(year, 12, day, OPENS_AT.hour, OPENS_AT.minute),
      answerAt: osloTime(year, 12, day, ANSWER_AT.hour, ANSWER_AT.minute),
    });
  }
  return result;
}

export function findDoor(day: number, year = YEAR): Door | undefined {
  return doors(year).find((door) => door.day === day);
}

export function isOpen(door: Door, now: Date): boolean {
  return now.getTime() >= door.opensAt.getTime();
}

export function isAnswerRevealed(door: Door, now: Date): boolean {
  return now.getTime() >= door.answerAt.getTime();
}

/** Neste luke som ikke er åpnet ennå, eller `undefined` når alle er åpne. */
export function nextDoor(now: Date, year = YEAR): Door | undefined {
  return doors(year).find((door) => !isOpen(door, now));
}

/** «tirsdag 1. desember» */
export function formatDate(door: Pick<Door, "day" | "weekday">): string {
  return `${WEEKDAYS[door.weekday]} ${door.day}. desember`;
}

/** «10:00» */
export function formatTime(time: { hour: number; minute: number }): string {
  return `${pad(time.hour)}:${pad(time.minute)}`;
}

/** Dagens dato i desember, norsk tid, eller `undefined` utenfor desember. */
export function todayInDecember(now: Date, year = YEAR): number | undefined {
  const parts = osloParts(now);
  return parts.year === year && parts.month === 12 ? parts.day : undefined;
}

/**
 * Tidspunktet da klokka i Oslo viser den gitte datoen og tiden.
 * Regner ut UTC-forskyvningen for akkurat det tidspunktet, så sommertid blir riktig.
 */
export function osloTime(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): Date {
  const asUtc = Date.UTC(year, month - 1, day, hour, minute);
  const parts = osloParts(new Date(asUtc));
  const offset = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) - asUtc;
  return new Date(asUtc - offset);
}

const osloFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  hourCycle: "h23",
});

function osloParts(date: Date) {
  const parts: Record<string, number> = {};
  for (const part of osloFormat.formatToParts(date)) {
    if (part.type !== "literal") parts[part.type] = Number(part.value);
  }
  return {
    year: parts.year!,
    month: parts.month!,
    day: parts.day!,
    hour: parts.hour!,
    minute: parts.minute!,
  };
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}
