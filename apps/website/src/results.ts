import { resultTable } from "@schema";
import { and, db, eq } from "void/db";

export interface ResultRow {
  userId: string;
  day: number;
  attempts: number;
  solved: boolean;
}

export async function findResult(userId: string, day: number): Promise<ResultRow | null> {
  const [row] = await db
    .select()
    .from(resultTable)
    .where(and(eq(resultTable.userId, userId), eq(resultTable.day, day)));
  return row ? { ...row, solved: row.solved } : null;
}

export async function saveResult(row: ResultRow): Promise<void> {
  await db
    .insert(resultTable)
    .values(row)
    .onConflictDoUpdate({
      target: [resultTable.userId, resultTable.day],
      set: { attempts: row.attempts, solved: row.solved },
    });
}

export async function deleteResults(userId: string, day?: number): Promise<void> {
  await db
    .delete(resultTable)
    .where(
      day === undefined
        ? eq(resultTable.userId, userId)
        : and(eq(resultTable.userId, userId), eq(resultTable.day, day)),
    );
}

export async function listResults(): Promise<ResultRow[]> {
  const rows = await db.select().from(resultTable);
  return rows.map((row) => ({ ...row, solved: row.solved }));
}
