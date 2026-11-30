import { describe, expect, it } from "vite-plus/test";
import { isCorrectGuess } from "../src/puzzles/answer";

const answer = { title: "Hjem alene", accept: ["Home Alone"] };

describe("isCorrectGuess", () => {
  it("godtar svaret uavhengig av store bokstaver, tegnsetting og mellomrom", () => {
    for (const guess of [
      "Hjem alene",
      "hjem alene",
      "  HJEM ALENE!  ",
      "hjemalene",
      "Hjem-alene",
    ]) {
      expect(isCorrectGuess(guess, answer)).toBe(true);
    }
  });

  it("godtar alternative svar", () => {
    expect(isCorrectGuess("home alone", answer)).toBe(true);
  });

  it("godtar et årstall bak tittelen", () => {
    expect(isCorrectGuess("Hjem alene (1990)", answer)).toBe(true);
    expect(isCorrectGuess("Home Alone 1990", answer)).toBe(true);
  });

  it("godtar svar uten æ, ø og å", () => {
    const snowman = { title: "Snømann" };
    expect(isCorrectGuess("snomann", snowman)).toBe(true);
    expect(isCorrectGuess("Tre nøtter til Askepott", { title: "Tre nøtter til Askepott" })).toBe(
      true,
    );
    expect(isCorrectGuess("tre notter til askepott", { title: "Tre nøtter til Askepott" })).toBe(
      true,
    );
    expect(isCorrectGuess("Blåfjell", { title: "Jul i Blåfjell" })).toBe(false);
  });

  it("avviser feil og tomme svar", () => {
    expect(isCorrectGuess("Hjem", answer)).toBe(false);
    expect(isCorrectGuess("", answer)).toBe(false);
    expect(isCorrectGuess("   ", answer)).toBe(false);
    expect(isCorrectGuess("!!!", answer)).toBe(false);
  });
});
