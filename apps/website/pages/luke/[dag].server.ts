import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import type { PageParams } from "void/routes";
import { getUser } from "void/auth";
import { doors, findDoor, isOpen } from "../../src/calendar";
import { requestTime } from "../../src/clock";
import { doorContent } from "../../src/doors";
import { attemptLimit, puzzleContext, toPublic } from "../../src/puzzles/server";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const { dag } = c.req.param() as PageParams<"/luke/[dag]">;
  const door = /^\d{1,2}$/.test(dag) ? findDoor(Number(dag)) : undefined;
  if (!door) return c.notFound();

  const now = requestTime(c.req.raw);
  const all = doors();
  const index = all.findIndex((d) => d.day === door.day);
  const base = {
    day: door.day,
    weekday: door.weekday,
    opensAt: door.opensAt,
    now,
    previousDay: all[index - 1]?.day ?? null,
    nextDay: all[index + 1]?.day ?? null,
  };

  if (!isOpen(door, now)) {
    return { ...base, status: "locked" as const };
  }

  const content = doorContent(door.day);
  if (!content) {
    return { ...base, status: "empty" as const };
  }

  // Oppgavetypen bestemmer hva som sendes med siden, og om fasiten er med.
  const { puzzle, refreshAt } = toPublic(content, puzzleContext(door, now));
  const limit = attemptLimit(content) ?? null;
  const user = getUser();
  let attemptsUsed = 0;
  if (user && limit !== null) {
    const { findResult } = await import("../../src/results");
    attemptsUsed = (await findResult(user.id, door.day))?.attempts ?? 0;
  }
  return { ...base, status: "open" as const, puzzle, refreshAt, attemptsUsed, attemptLimit: limit };
});

export const head = defineHead<Props>((_c, props) => ({
  title: `Luke ${props.day}`,
}));
