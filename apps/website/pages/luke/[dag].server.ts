import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import type { PageParams } from "void/routes";
import { doors, findDoor, isOpen } from "../../src/calendar";
import { requestTime } from "../../src/clock";
import { doorContent } from "../../src/doors";
import { puzzleContext, toPublic } from "../../src/puzzles/server";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler((c) => {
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
  return { ...base, status: "open" as const, puzzle, refreshAt };
});

export const head = defineHead<Props>((_c, props) => ({
  title: `Luke ${props.day}`,
}));
