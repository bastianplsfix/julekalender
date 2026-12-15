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
    "MAKEGUMI",
    "AKUMA",
    "SOLVEIG",
    "AKSEL",
    "WABI-SABI",
    "DRØMMENES TEATER",
    "JUDAS",
    "ODIN",
    "MUSIKAL",
    "HENNIE",
    "SHINJI",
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
        words: ["DJEVEL", "MAKEGUMI", "DRØMMENES TEATER", "OLE"],
      },
      { color: "purple", title: "Noe japansk", words: ["RIE", "AKUMA", "WABI-SABI", "SHINJI"] },
    ],
  },
} satisfies ConnectionsContent;
