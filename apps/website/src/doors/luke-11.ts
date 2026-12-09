import type { AudioContent } from "../puzzles/audio/types";

// Forhåndsvisningen strømmes fra Apple Music. Fila lagres ikke hos oss.
export default {
  type: "audio",
  title: "Hva hører du?",
  intro: "Hvert feil svar gir deg et lengre klipp.",
  preview: {
    trackId: 1585711792,
    start: 14,
    lengths: [1, 2, 4, 7, 11, 16],
    listen: "https://music.apple.com/no/album/bald-men-anthem/1585711505?i=1585711792",
  },
  notes: [
    "Du har seks forsøk.",
    "Står du fast, kan du la feltet stå tomt og hoppe over for å høre mer.",
  ],
  answer: {
    title: "Bald Men Anthem",
    accept: [
      "Bien Bald Men Anthem",
      "Bien - Bald Men Anthem",
      "Bien Aaron Rimbui Bald Men Anthem",
      "Bien & Aaron Rimbui - Bald Men Anthem",
      "Aaron Rimbui Bien-Aimé Baraza Bald Men Anthem",
    ],
  },
} satisfies AudioContent;
