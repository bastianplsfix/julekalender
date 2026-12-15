import type { ConnectionsContent } from "../puzzles/connections/types";

export default {
  type: "connections",
  title: "Connections",
  intro: "Finn fire grupper med fire ord som hører sammen",
  words: [
    "MEHENKJE",
    "TUNVANGEN",
    "OROLEG",
    "STÆRE",
    "ONÅG",
    "KÆILLTÅKKA",
    "GULLKU",
    "RÆVBÆILLA",
    "SEOMLAG",
    "UKSE",
    "AKSLA",
    "LUGGOM",
    "HUGGU",
    "STYGGPEN",
    "ABRAKSLE",
    "VÆIDDE",
  ],
  notes: [
    "Gruppene går fra lett (gul) til vanskelig (lilla).",
    "Pass på: noen ord passer tilsynelatende i flere grupper!",
    "Fasit henges opp på slutten av dagen.",
  ],
  answer: {
    groups: [
      { color: "yellow", title: "Dyr", words: ["MEHENKJE", "GULLKU", "UKSE", "VÆIDDE"] },
      {
        color: "green",
        title: "Kroppsdeler",
        words: ["TUNVANGEN", "RÆVBÆILLA", "AKSLA", "HUGGU"],
      },
      {
        color: "blue",
        title: "Adjektiver",
        words: ["OROLEG", "ONÅG", "LUGGOM", "STYGGPEN"],
      },
      {
        color: "purple",
        title: "Forsterkende ord",
        words: ["STÆRE", "KÆILLTÅKKA", "SEOMLAG", "ABRAKSLE"],
      },
    ],
  },
} satisfies ConnectionsContent;
