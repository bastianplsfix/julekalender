export interface ScoreRow {
  userId: string;
  day: number;
  attempts: number;
  solved: boolean;
}

export interface Standing {
  id: string;
  name: string;
  points: number;
  /** Forsøk per luke. Mangler når deltakeren ikke har prøvd luken. */
  byDay: Record<number, { attempts: number; solved: boolean }>;
}

/** Poeng er antall løste oppgaver. Færre forsøk på de løste lukene rangeres først ved likt poeng. */
export function standings(users: { id: string; name: string }[], rows: ScoreRow[]): Standing[] {
  const byUser = new Map<string, Standing>();
  for (const user of users) {
    byUser.set(user.id, { id: user.id, name: user.name, points: 0, byDay: {} });
  }

  for (const row of rows) {
    const standing = byUser.get(row.userId);
    if (!standing) continue;
    standing.byDay[row.day] = { attempts: row.attempts, solved: row.solved };
    if (row.solved) standing.points += 1;
  }

  return [...byUser.values()].sort((a, b) => {
    const points = b.points - a.points;
    if (points !== 0) return points;
    return solvedAttempts(a) - solvedAttempts(b) || a.name.localeCompare(b.name, "nb");
  });
}

function solvedAttempts(standing: Standing): number {
  return Object.values(standing.byDay).reduce(
    (sum, day) => sum + (day.solved ? day.attempts : 0),
    0,
  );
}
