import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import type { PageParams } from "void/routes";
import { doors, findDoor, isAnswerRevealed, isOpen } from "../../src/calendar";
import { requestTime } from "../../src/clock";
import { doorContent } from "../../src/doors";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler((c) => {
  const { dag } = c.req.param() as PageParams<"/luke/[dag]">;
  const door = /^\d{1,2}$/.test(dag) ? findDoor(Number(dag)) : undefined;
  if (!door) return c.notFound();

  const now = requestTime(c.req.url);
  const all = doors();
  const index = all.findIndex((d) => d.day === door.day);
  const base = {
    day: door.day,
    weekday: door.weekday,
    opensAt: door.opensAt,
    answerAt: door.answerAt,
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

  // Fasiten blir på serveren til den skal vises.
  const { answer, ...puzzle } = content;
  return {
    ...base,
    status: "open" as const,
    puzzle,
    answer: isAnswerRevealed(door, now) ? (answer ?? null) : null,
  };
});

export const head = defineHead<Props>((_c, props) => ({
  title: `Luke ${props.day}`,
}));
