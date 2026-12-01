import type { QuestionContent } from "../puzzles/question/types";

export default {
  type: "question",
  title: "Tre hytter",
  intro: "Hvor mange sengeplasser er det i hver av de tre hyttene?",
  question: `To turkamerater som var glade i hjernetrim møttes for å gå en lang dagsetappe i fjellet. Da de satte seg ned i lyngen for å ta en kaffepause, lente den ene seg tilbake, smilte lurt og sa:

«Nå skal du få en utfordring av meg. Jeg har nettopp tatt over tre små utleiehytter nede i dalen. Ganger du antall sengeplasser i hver av de tre hyttene sammen, får du nøyaktig det samme tallet som det er timer i tre døgn. Legger du dem sammen, får du det eksakte antall kilometer vi har tilbakelagt siden vi la i vei i morges. I tillegg er den største hytta den eneste som ligger helt nede ved vannet.»

Kompisen gløttet ned på GPS-klokka si, plukket opp en tørr kvist og rablet noen tall i grusen mellom fjellstøvlene sine. Etter en liten stund lyste han opp:

«Aha! Da vet jeg svaret.»

Hvor mange sengeplasser er det i hver av de tre hyttene?`,
  fields: 3,
  answer: { title: "3 3 8" },
} satisfies QuestionContent;
