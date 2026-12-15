import type { QuestionContent } from "../puzzles/question/types";

export default {
  type: "question",
  title: "Hvem er jeg?",
  intro: "Skriv hvem det er.",
  question:
    "Jeg kommer ikke med gaver, og jeg liker ikke bråk. Jeg kjører med rein på himmelen i den mørke julekvelden for å sjekke at alt er ryddig og stille. Setter du ikke frem rent vann til meg og en stolpe til reinen min, kan jeg bli skikkelig sint. Hvem er jeg?",
  answer: {
    title: "Juovlastállu",
    accept: [
      "Juovlastállo",
      "Stállu",
      "den samiske julenissen",
      "samisk julenisse",
      "samiske julenissen",
      "juletrollet",
      "juletroll",
      "samisk juletroll",
      "det samiske juletrollet",
    ],
  },
} satisfies QuestionContent;
