import type { AudioContent } from "../puzzles/audio/types";

// Forhåndsvisningen strømmes fra Apple Music (Engel, Sehnsucht). Fila lagres ikke hos oss.
export default {
  type: "audio",
  title: "Hva hører du?",
  intro: "Hvert feil svar gir deg et lengre klipp.",
  preview: {
    trackId: 1390562683,
    lengths: [1, 2, 4, 7, 11, 16],
    listen: "https://music.apple.com/no/album/engel/1390562159?i=1390562683",
  },
  notes: [
    "Du har seks forsøk.",
    "Står du fast, kan du la feltet stå tomt og hoppe over for å høre mer.",
  ],
  answer: {
    title: "Engel",
    accept: ["Angel", "Rammstein Engel", "Engel Rammstein", "Rammstein - Engel"],
  },
} satisfies AudioContent;
