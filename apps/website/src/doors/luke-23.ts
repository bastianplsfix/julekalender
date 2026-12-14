import type { ConnectionsContent } from "../puzzles/connections/types";

export default {
  type: "connections",
  title: "Connections",
  intro: "Finn fire grupper med fire ord som hører sammen",
  words: [
    "GOLF",
    "RETRO",
    "NORDKAPP",
    "ØST",
    "STANDUP",
    "POLO",
    "BUSTER",
    "MIDT",
    "CADDY",
    "SPRINT",
    "NORD",
    "WINDY",
    "DEMO",
    "PASSAT",
    "SØR",
    "ASKELADDEN",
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
        title: "Selskapene våre (SpareBank 1 …)",
        words: ["NORD", "SØR", "MIDT", "ØST"],
      },
      { color: "green", title: "Scrum-hverdagen", words: ["SPRINT", "RETRO", "STANDUP", "DEMO"] },
      { color: "blue", title: "VW-modeller", words: ["GOLF", "POLO", "CADDY", "PASSAT"] },
      {
        color: "purple",
        title: "Båtmerker",
        words: ["ASKELADDEN", "BUSTER", "WINDY", "NORDKAPP"],
      },
    ],
  },
} satisfies ConnectionsContent;
