import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { YEAR, doors, isOpen, nextDoor, todayInDecember } from "../src/calendar";
import { requestTime } from "../src/clock";
import { doorContent } from "../src/doors";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler((c) => {
  const now = requestTime(c.req.url);
  const today = todayInDecember(now);

  return {
    year: YEAR,
    now,
    nextOpensAt: nextDoor(now)?.opensAt ?? null,
    doors: doors().map((door) => {
      const open = isOpen(door, now);
      return {
        day: door.day,
        weekday: door.weekday,
        opensAt: door.opensAt,
        open,
        isToday: door.day === today,
        // Tittelen kan røpe innholdet, så den sendes bare for åpne luker.
        title: open ? (doorContent(door.day)?.title ?? null) : null,
      };
    }),
  };
});

export const head = defineHead<Props>((_c, props) => ({
  title: `Julekalender ${props.year}`,
  titleTemplate: "",
}));
