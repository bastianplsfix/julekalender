import type { ConnectionsContent } from "../puzzles/connections/types";

export default {
  type: "connections",
  title: "Connections",
  intro: "Finn fire grupper med fire ord som hører sammen",
  words: [
    "SLEDE",
    "RENTE",
    "GREN",
    "BIL",
    "MERKELAPP",
    "BOLIG",
    "LUE",
    "LØPETID",
    "BÅT",
    "GAFFEL",
    "EGENKAPITAL",
    "SEKK",
    "TRE",
    "MC",
    "GEBYR",
    "SKJEGG",
  ],
  notes: [
    "Gruppene går fra lett (gul) til vanskelig (lilla).",
    "Pass på: noen ord passer tilsynelatende i flere grupper!",
    "Fasit henges opp på slutten av dagen.",
  ],
  answer: {
    groups: [
      { color: "yellow", title: "Julenissen", words: ["LUE", "SKJEGG", "SEKK", "SLEDE"] },
      { color: "green", title: "___lån", words: ["BOLIG", "BIL", "BÅT", "MC"] },
      {
        color: "blue",
        title: "Begreper når du tar opp lån",
        words: ["RENTE", "LØPETID", "EGENKAPITAL", "GEBYR"],
      },
      { color: "purple", title: "Git på norsk", words: ["GREN", "GAFFEL", "TRE", "MERKELAPP"] },
    ],
  },
} satisfies ConnectionsContent;
