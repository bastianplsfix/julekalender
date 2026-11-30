import type { FramesContent } from "../puzzles/frames/types";

// Demoinnhold. Bytt ut bildene og svaret med det ekte innholdet før luken åpner.
// Bildene ligger i R2 og lastes opp fra bilder/luke-01/ med scripts/last-opp-bilder.ts.
export default {
  type: "frames",
  title: "Bildegåten",
  intro: "Hva skjuler seg i bildet? Hvert feil svar gir deg et nytt bilde.",
  frames: ["luke-01/1", "luke-01/2", "luke-01/3", "luke-01/4", "luke-01/5", "luke-01/6"],
  notes: [
    "Du har seks forsøk.",
    "Står du fast, kan du la feltet stå tomt og hoppe over for å se neste bilde.",
  ],
  answer: {
    title: "Snømann",
    accept: ["Snowman", "Snømannen"],
  },
} satisfies FramesContent;
