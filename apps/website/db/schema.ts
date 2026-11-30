import { userTable } from "@auth-schema";
import { integer, sqliteTable, text, uniqueIndex } from "void/schema-d1";

/** Ett forsøksregnskap per bruker og luke. Løst luke gir ett poeng. */
export const resultTable = sqliteTable(
  "result",
  {
    userId: text("user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    day: integer("day").notNull(),
    attempts: integer("attempts").notNull(),
    solved: integer("solved", { mode: "boolean" }).notNull(),
  },
  (table) => [uniqueIndex("result_user_day").on(table.userId, table.day)],
);
