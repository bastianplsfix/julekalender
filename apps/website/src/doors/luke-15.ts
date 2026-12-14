import type { ConnectionsContent } from "../puzzles/connections/types";

export default {
  type: "connections",
  title: "Connections",
  intro: "Finn fire grupper med fire ord som hører sammen",
  words: [
    "GUSTAV",
    "SUPERSTAR",
    "DJEVEL",
    "RIE",
    "DRITT",
    "AKUMA",
    "SOLVEIG",
    "AKSEL",
    "BABA",
    "DRØMMENES TEATER",
    "JUDAS",
    "ODIN",
    "MUSIKAL",
    "HENNIE",
    "KAKKOII",
    "OLE",
  ],
  notes: [
    "Gruppene går fra lett (gul) til vanskelig (lilla).",
    "Pass på: noen ord passer tilsynelatende i flere grupper!",
    "Fasit henges opp på slutten av dagen.",
  ],
  answer: {
    groups: [
      {
        color: "yellow",
        title: "Barn på Team Kjøretøy",
        words: ["GUSTAV", "SOLVEIG", "ODIN", "HENNIE"],
      },
      {
        color: "green",
        title: "Jesus Christ Superstar",
        words: ["SUPERSTAR", "AKSEL", "JUDAS", "MUSIKAL"],
      },
      {
        color: "blue",
        title: "Manchester United",
        words: ["DJEVEL", "DRITT", "DRØMMENES TEATER", "OLE"],
      },
      { color: "purple", title: "Noe japansk", words: ["RIE", "AKUMA", "BABA", "KAKKOII"] },
    ],
  },
} satisfies ConnectionsContent;
