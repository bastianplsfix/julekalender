import type { RiddlesContent } from "../puzzles/riddles/types";

export default {
  type: "riddles",
  title: "Hvor skal vi?",
  intro: "Vi skal frem til et sted. Hvilket sted skjuler seg bak hver gåte?",
  mistakes: 4,
  riddles: [
    { text: "Verktøyselskap", answer: { title: "Hammerfest" } },
    { text: "Utsultet holme", answer: { title: "Magerøy", accept: ["Magerøya"] } },
    { text: "Hadde du vannfall i ryggen?", answer: { title: "Bardufoss" } },
  ],
} satisfies RiddlesContent;
