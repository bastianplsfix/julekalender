import { describe, expect, it } from "vite-plus/test";
import { standings } from "../src/leaderboard";

const users = [
  { id: "a", email: "ada@example.com" },
  { id: "b", email: "bo@example.com" },
];

describe("ledertavlen", () => {
  it("gir ett poeng per løst oppgave og rangerer færre forsøk først", () => {
    const rows = standings(users, [
      { userId: "a", day: 1, attempts: 4, solved: true },
      { userId: "a", day: 2, attempts: 2, solved: false },
      { userId: "b", day: 1, attempts: 1, solved: true },
      { userId: "b", day: 2, attempts: 3, solved: true },
    ]);

    expect(rows.map((row) => [row.email, row.points])).toEqual([
      ["bo@example.com", 2],
      ["ada@example.com", 1],
    ]);
    expect(rows[1]?.byDay[1]).toEqual({ attempts: 4, solved: true });
    expect(rows[1]?.byDay[2]).toEqual({ attempts: 2, solved: false });
  });

  it("bruker færrest forsøk som skille når poengsummen er lik", () => {
    const rows = standings(users, [
      { userId: "a", day: 1, attempts: 2, solved: true },
      { userId: "b", day: 1, attempts: 5, solved: true },
    ]);
    expect(rows.map((row) => row.email)).toEqual(["ada@example.com", "bo@example.com"]);
  });
});
