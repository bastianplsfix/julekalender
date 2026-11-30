import type { FramesContent } from "../puzzles/frames/types";

// Bildene ligger i R2 og lastes opp fra bilder/luke-01/ med scripts/last-opp-bilder.ts.
export default {
  type: "frames",
  title: "Filmklipp",
  intro: "Hvilken film er dette? Hvert feil svar gir deg et nytt bilde.",
  frames: ["luke-01/1", "luke-01/2", "luke-01/3", "luke-01/4", "luke-01/5", "luke-01/6"],
  notes: [
    "Du har seks forsøk.",
    "Står du fast, kan du la feltet stå tomt og hoppe over for å se neste bilde.",
  ],
  answer: {
    title: "Borat",
    accept: ["Borat: Cultural Learnings of America for Make Benefit Glorious Nation of Kazakhstan"],
  },
} satisfies FramesContent;
