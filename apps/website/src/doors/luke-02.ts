import type { FramesContent } from "../puzzles/frames/types";

// Eksempel på en bildegåte. Bytt ut bildene og svaret med det ekte innholdet før luken åpner.
// Bildene ligger i R2 og lastes opp fra bilder/luke-02/ med scripts/last-opp-bilder.ts.
export default {
  type: "frames",
  title: "Bildegåten",
  intro: "Hva skjuler seg i bildet? Hvert feil svar gir deg et nytt bilde.",
  frames: ["luke-02/1", "luke-02/2", "luke-02/3", "luke-02/4", "luke-02/5", "luke-02/6"],
  notes: [
    "Du har seks forsøk.",
    "Står du fast, kan du la feltet stå tomt og hoppe over for å se neste bilde.",
  ],
  answer: {
    title: "Snømann",
    accept: ["Snowman", "Snømannen"],
  },
} satisfies FramesContent;
