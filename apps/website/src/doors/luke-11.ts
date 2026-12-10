import type { ConnectionsContent } from "../puzzles/connections/types";

export default {
  type: "connections",
  title: "Connections",
  intro: "Finn fire grupper med fire ord som hører sammen",
  words: [
    "ULVØYA",
    "NUSA",
    "LJAN",
    "SENEGAL",
    "HAALAND",
    "BEKKELAGET",
    "ØDEGAARD",
    "IRAK",
    "MUNKERUD",
    "LAMBERTSETER",
    "BRASIL",
    "SCHJELDERUP",
    "ELFENBENSKYSTEN",
    "ORMØYA",
    "BERG",
    "SIMENSBRÅTEN",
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
        title: "Lag Norge slo i VM 2026",
        words: ["IRAK", "SENEGAL", "ELFENBENSKYSTEN", "BRASIL"],
      },
      {
        color: "green",
        title: "Norske VM-spillere",
        words: ["ØDEGAARD", "NUSA", "BERG", "SCHJELDERUP"],
      },
      {
        color: "blue",
        title: "Strøk i bydel Nordstrand",
        words: ["LJAN", "SIMENSBRÅTEN", "MUNKERUD", "BEKKELAGET"],
      },
      {
        color: "purple",
        title: "Skjuler et dyr",
        words: ["ULVØYA", "ORMØYA", "LAMBERTSETER", "HAALAND"],
      },
    ],
  },
} satisfies ConnectionsContent;
