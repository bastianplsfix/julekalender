import type { QuestionContent } from "../puzzles/question/types";

// Eksempel på et spørsmål. Bytt ut med det ekte innholdet før luken åpner.
export default {
  type: "question",
  title: "Dagens spørsmål",
  intro: "Skriv inn svaret og se om du har rett",
  question:
    "Hvert år sender Oslo et juletre til en storby i Europa, som takk for hjelpen under andre verdenskrig. Hvilken by?",
  answer: { title: "London" },
} satisfies QuestionContent;
