import type { AudioContent } from "../puzzles/audio/types";

// Forhåndsvisningen strømmes fra Apple Music. Fila lagres ikke hos oss.
export default {
  type: "audio",
  title: "Hva hører du?",
  intro: "Hvert feil svar gir deg et lengre klipp.",
  preview: {
    trackId: 1669409103,
    start: 10,
    lengths: [1, 2, 4, 7, 11, 20],
    listen: "https://music.apple.com/no/album/how-many-boogie/1669409078?i=1669409103",
  },
  notes: [
    "Du har seks forsøk.",
    "Står du fast, kan du la feltet stå tomt og hoppe over for å høre mer.",
  ],
  answer: {
    title: "How Many Boogie",
    accept: [
      "Fuma no KTR How Many Boogie",
      "SKRYU WAZGOGG Fuma no KTR How Many Boogie",
      "Fuma no KTR × SKRYU × WAZGOGG - How Many Boogie",
    ],
  },
} satisfies AudioContent;
