import type { FramesContent } from "../puzzles/frames/types";

// Bildene ligger i R2 og lastes opp fra bilder/luke-07/ med scripts/last-opp-bilder.ts.
export default {
  type: "frames",
  title: "Filmklipp",
  intro: "Hvilken film er dette? Hvert feil svar gir deg et nytt bilde.",
  frames: ["luke-07/1", "luke-07/2", "luke-07/3", "luke-07/4", "luke-07/5", "luke-07/6"],
  notes: [
    "Du har seks forsøk.",
    "Står du fast, kan du la feltet stå tomt og hoppe over for å se neste bilde.",
  ],
  answer: {
    title: "Spectre",
    accept: ["007 Spectre", "James Bond Spectre"],
  },
} satisfies FramesContent;
