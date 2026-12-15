import type { QuestionContent } from "../puzzles/question/types";

export default {
  type: "question",
  title: "Hvem er jeg?",
  intro: "Skriv hvem det er.",
  question:
    "Jeg bor i fjøset, ikke i skorsteinen. Jeg steller dyrene om natten, og julaften vil jeg ha en skål grøt. Glemmer du meg, kan jeg flette manken på hesten og slippe kyrne ut. Hvem er jeg?",
  answer: {
    title: "Fjøsnissen",
    accept: ["Fjøsnisse", "Gardvorden", "Gardvord"],
  },
} satisfies QuestionContent;
