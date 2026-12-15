import type { FramesContent } from "../puzzles/frames/types";

// Bildene ligger i R2 og lastes opp fra bilder/luke-16/ med scripts/last-opp-bilder.ts.
export default {
  type: "frames",
  title: "Filmklipp",
  intro: "Hvilken film er dette? Hvert feil svar gir deg et nytt bilde.",
  frames: ["luke-16/1", "luke-16/2", "luke-16/3", "luke-16/4", "luke-16/5", "luke-16/6"],
  notes: [
    "Du har seks forsøk.",
    "Står du fast, kan du la feltet stå tomt og hoppe over for å se neste bilde.",
  ],
  answer: {
    title: "Alene hjemme",
    accept: ["Hjemme alene", "Home Alone"],
  },
} satisfies FramesContent;
