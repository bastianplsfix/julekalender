import type { RiddlesContent } from "../puzzles/riddles/types";

export default {
  type: "riddles",
  title: "Vi skal frem til et sted",
  intro: "Hvilket sted skjuler seg bak hver gåte?",
  notes: ["Du kan prøve så mange ganger du vil.", "Du får ett poeng når alle tre stemmer."],
  riddles: [
    { text: "Verktøyselskap", answer: { title: "Hammerfest" } },
    { text: "Utsultet holme", answer: { title: "Magerøy", accept: ["Magerøya"] } },
    { text: "Hadde du vannfall i ryggen?", answer: { title: "Bardufoss" } },
  ],
} satisfies RiddlesContent;
