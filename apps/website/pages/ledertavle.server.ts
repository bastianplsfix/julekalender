import { userTable } from "@auth-schema";
import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { db } from "void/db";
import { getUser } from "void/auth";
import { doors } from "../src/calendar";
import { doorContent } from "../src/doors";
import { standings } from "../src/leaderboard";
import { listResults } from "../src/results";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async () => {
  const days = doors()
    .map((door) => door.day)
    .filter((day) => doorContent(day) !== undefined);
  const users = await db.select({ id: userTable.id, name: userTable.name }).from(userTable);
  const rows = standings(users, await listResults());
  const me = getUser();

  return {
    me: me?.id ?? null,
    myName: me?.name ?? "",
    days,
    rows: rows.map((row) => ({
      id: row.id,
      name: row.name,
      points: row.points,
      days: days.map((day) => row.byDay[day] ?? null),
    })),
  };
});

export const head = defineHead(() => ({
  title: "Ledertavle",
}));
