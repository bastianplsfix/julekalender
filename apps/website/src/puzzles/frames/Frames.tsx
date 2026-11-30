import { type FormEvent, useEffect, useId, useState } from "react";
import { copyResult, loadProgress, saveProgress, submitGuess } from "../browser";
import { Notes } from "../Notes";
import type { GuessResult, PuzzleProps } from "../types";
import type { PublicFrames } from "./types";

interface Guess {
  /** Tom tekst betyr at forsøket ble hoppet over. */
  text: string;
  correct: boolean;
}

interface Progress {
  guesses: Guess[];
  /** Svaret, når spillet er over. */
  answer: string | null;
}

const NO_PROGRESS: Progress = { guesses: [], answer: null };

export function Frames({ day, storageKey, puzzle }: PuzzleProps<PublicFrames>) {
  const total = puzzle.frames.length;
  const inputId = useId();
  const [progress, setProgress] = useState<Progress>(NO_PROGRESS);
  const [selected, setSelected] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [missing, setMissing] = useState<string | null>(null);

  // Forsøkene leses først etter hydrering, så server og nettleser rendrer likt.
  useEffect(() => setProgress(load(storageKey)), [storageKey]);

  const { guesses, answer } = progress;
  const won = guesses.some((guess) => guess.correct);
  const finished = answer !== null && (won || guesses.length >= total);
  const unlocked = finished ? total : Math.min(guesses.length + 1, total);
  const shown = selected !== null && selected < unlocked ? selected : unlocked - 1;

  function record(guess: Guess, nextAnswer: string | null) {
    const next = { guesses: [...guesses, guess], answer: nextAnswer };
    setProgress(next);
    saveProgress(storageKey, next);
    setText("");
    setSelected(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (finished || pending) return;

    const guess = text.trim();
    if (guess && guesses.some((g) => g.text.toLowerCase() === guess.toLowerCase())) {
      setMessage("Det har du allerede gjettet.");
      return;
    }
    setMessage(null);

    // Også «Hopp over» sendes til serveren, så forsøket teller på ledertavlen.
    const last = guesses.length + 1 >= total;
    setPending(true);
    try {
      const result = await submitGuess<GuessResult>(day, { guess, last });
      // Hopp over er aldri et riktig svar, og viser ikke fasiten før siste forsøk.
      const skipped = guess.length === 0;
      record(
        { text: guess, correct: skipped ? false : result.correct },
        skipped && !last ? null : result.answer,
      );
    } catch {
      setMessage("Klarte ikke å sjekke svaret. Prøv igjen.");
    } finally {
      setPending(false);
    }
  }

  async function share() {
    const score = won ? `${guesses.length}/${total}` : `X/${total}`;
    const squares = Array.from({ length: total }, (_, i) => {
      const guess = guesses[i];
      if (!guess) return "⬜";
      if (guess.correct) return "🟩";
      return guess.text ? "🟥" : "⬛";
    });
    setMessage(await copyResult(`Julekalender, luke ${day}: ${score}\n🎄 ${squares.join(" ")}`));
  }

  return (
    <>
      <figure className="frame">
        {missing === puzzle.frames[shown] ? (
          <p className="frame-missing">Fant ikke bilde {shown + 1}. Er det lastet opp?</p>
        ) : (
          <img
            src={puzzle.frames[shown]}
            alt={`Bilde ${shown + 1} av ${total}`}
            onError={() => setMissing(puzzle.frames[shown] ?? null)}
          />
        )}
      </figure>

      <div className="frame-steps" role="group" aria-label="Bilder">
        {puzzle.frames.map((_frame, index) => (
          <button
            key={index}
            type="button"
            className="frame-step"
            data-result={result(guesses[index])}
            aria-pressed={index === shown}
            aria-label={`Bilde ${index + 1}`}
            disabled={index >= unlocked}
            onClick={() => setSelected(index)}
          >
            {index + 1}
          </button>
        ))}
      </div>

      {finished ? (
        <div className="puzzle-result">
          <p className="puzzle-result-title">{won ? "Riktig!" : "Ikke denne gangen"}</p>
          <p>
            Svaret var <strong>{answer}</strong>.
            {won && ` Du klarte det på ${guesses.length} av ${total} forsøk.`}
          </p>
          <button type="button" className="button" onClick={share}>
            Del resultatet
          </button>
        </div>
      ) : (
        <form className="guess-form" onSubmit={submit}>
          <label htmlFor={inputId} className="visually-hidden">
            Ditt svar
          </label>
          <input
            id={inputId}
            className="guess-input"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Skriv svaret ditt"
            autoComplete="off"
            maxLength={200}
            disabled={pending}
          />
          <button type="submit" className="button" disabled={pending}>
            {text.trim() ? "Gjett" : "Hopp over"}
          </button>
        </form>
      )}

      <p className="puzzle-status" aria-live="polite">
        {message ?? (finished ? "" : `Forsøk ${guesses.length + 1} av ${total}`)}
      </p>

      {guesses.length > 0 && (
        <ol className="guesses" aria-label="Dine forsøk">
          {guesses.map((guess, index) => (
            <li key={index} className="guess" data-result={result(guess)}>
              <span className="guess-number">{index + 1}</span>
              {guess.text || "Hoppet over"}
            </li>
          ))}
        </ol>
      )}

      <Notes notes={puzzle.notes} />
    </>
  );
}

function result(guess: Guess | undefined): "correct" | "wrong" | "skipped" | undefined {
  if (!guess) return undefined;
  if (guess.correct) return "correct";
  return guess.text ? "wrong" : "skipped";
}

function load(key: string): Progress {
  const stored = loadProgress(key);
  if (!stored || typeof stored !== "object") return NO_PROGRESS;
  const { guesses, answer } = stored as Record<string, unknown>;
  if (!Array.isArray(guesses)) return NO_PROGRESS;
  return {
    guesses: guesses.filter(
      (g): g is Guess => typeof g?.text === "string" && typeof g?.correct === "boolean",
    ),
    answer: typeof answer === "string" ? answer : null,
  };
}
