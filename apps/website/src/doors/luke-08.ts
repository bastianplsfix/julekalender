import type { AudioContent } from "../puzzles/audio/types";

// Forhåndsvisningen strømmes fra Apple Music. Fila lagres ikke hos oss.
export default {
  type: "audio",
  title: "Hva hører du?",
  intro: "Hvert feil svar gir deg et lengre klipp.",
  preview: {
    trackId: 1876279184,
    lengths: [1, 2, 4, 7, 11, 16],
    listen: "https://music.apple.com/no/album/espresso-macchiato/1876279183?i=1876279184",
  },
  notes: [
    "Du har seks forsøk.",
    "Står du fast, kan du la feltet stå tomt og hoppe over for å høre mer.",
  ],
  answer: {
    title: "Espresso Macchiato",
    accept: ["Tommy Cash Espresso Macchiato", "Tommy Cash - Espresso Macchiato"],
  },
} satisfies AudioContent;
