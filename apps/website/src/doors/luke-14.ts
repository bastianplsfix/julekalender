import type { RiddlesContent } from "../puzzles/riddles/types";

export default {
  type: "riddles",
  title: "Emoji-rebus",
  intro: "Hva blir det når du leser emojiene som en rebus?",
  notes: [
    "Du kan prøve så mange ganger du vil.",
    "Du får ett poeng når alle ni stemmer.",
    "Fasit henges opp på slutten av dagen.",
  ],
  riddles: [
    {
      text: "🛞 + 🌲 + 🥳",
      answer: { title: "Juletrefest", accept: ["Juletrefesten"] },
    },
    {
      text: "🚂 + ❄️ + 🎫 + 🔔",
      answer: { title: "Polarekspressen", accept: ["Polar Express", "The Polar Express"] },
    },
    {
      text: "🐭 + 🎅 + 🎵",
      answer: { title: "Musevisa", accept: ["Musevisen"] },
    },
    {
      text: "🇪🇸 + 🎄",
      answer: { title: "Feliz Navidad" },
    },
    {
      text: "(🪵 + 🪓) + 🥩",
      answer: { title: "Pinnekjøtt", accept: ["Pinnekjøt"] },
    },
    {
      text: "👦🏻 + 😱 + 🏠 + 🎄",
      answer: { title: "Hjemme alene", accept: ["Home Alone", "Hjem alene"] },
    },
    {
      text: "🥜 + 🧙‍♂️ + 🩰",
      answer: { title: "Nøtteknekkeren", accept: ["Nøtteknekker", "The Nutcracker"] },
    },
    {
      text: "🍬 + 🐷",
      answer: { title: "Marsipangris", accept: ["Marsipangrisen"] },
    },
    {
      text: "🍺 + 🥘 + 💃🏻 + 🤢",
      answer: { title: "Julebord", accept: ["Julebordet"] },
    },
  ],
} satisfies RiddlesContent;
