import { type FormEvent, useEffect, useId, useState } from "react";
import { ANSWER_AT, formatTime } from "../../calendar";
import { copyResult, loadProgress, saveProgress, submitGuess } from "../browser";
import { Notes } from "../Notes";
import type { PuzzleProps } from "../types";
import type { PublicRiddles, RiddlesResult } from "./types";

interface Progress {
  /** Svaret på hver gåte som er løst, på samme plass som gåten. Ellers `null`. */
  solved: (string | null)[];
  /** De feile svarene på hver gåte. */
  wrong: string[][];
  /** Svaret på alle gåtene, når spillet er over. */
  answer: string[] | null;
}

const NO_PROGRESS: Progress = { solved: [], wrong: [], answer: null };

interface Feedback {
  riddle: number;
  text: string;
}

export function Riddles({
  day,
  storageKey,
  puzzle,
  attemptsUsed = 0,
  attemptLimit,
}: PuzzleProps<PublicRiddles>) {
  const limit = attemptLimit ?? puzzle.mistakes ?? null;
  const total = puzzle.riddles.length;
  const [progress, setProgress] = useState<Progress>(NO_PROGRESS);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Fremgangen leses først etter hydrering, så server og nettleser rendrer likt.
  useEffect(() => setProgress(load(storageKey)), [storageKey]);

  const solved = puzzle.riddles.map((_text, i) => progress.solved[i] ?? null);
  const wrong = puzzle.riddles.map((_text, i) => progress.wrong[i] ?? []);
  const solvedCount = solved.filter((answer) => answer !== null).length;
  const ownMistakes = wrong.reduce((sum, guesses) => sum + guesses.length, 0);

  const won = solvedCount === total;
  // Forsøk brukt på en annen enhet teller også. En løst luke har brukt ett forsøk mer enn feilene.
  const mistakes = won ? ownMistakes : Math.max(ownMistakes, attemptsUsed);
  const lost = limit !== null && !won && (mistakes >= limit || progress.answer !== null);
  const playing = !won && !lost && puzzle.answer === null;
  const fasit = progress.answer ?? puzzle.answer;

  async function submit(index: number, guess: string): Promise<boolean> {
    if (!playing || pending) return false;
    if (wrong[index]!.some((attempt) => attempt.toLowerCase() === guess.toLowerCase())) {
      setFeedback({ riddle: index, text: "Det har du allerede prøvd." });
      return false;
    }

    setPending(true);
    setFeedback(null);
    try {
      const result = await submitGuess<RiddlesResult>(day, {
        riddle: index,
        guess,
        found: solved,
        last: limit !== null && mistakes + 1 >= limit,
      });
      const hit = result.solved !== null;
      const next: Progress = {
        solved: solved.map((answer, i) => (i === index && hit ? result.solved : answer)),
        wrong: wrong.map((guesses, i) => (i === index && !hit ? [...guesses, guess] : guesses)),
        answer: result.answer ?? progress.answer,
      };
      setProgress(next);
      saveProgress(storageKey, next);
      if (!hit && !result.answer) {
        setFeedback({
          riddle: index,
          text:
            limit === null
              ? "Feil svar."
              : `Feil svar. Du har ${limit - mistakes - 1} forsøk igjen.`,
        });
      }
      return true;
    } catch {
      setFeedback({ riddle: index, text: "Klarte ikke å sjekke svaret. Prøv igjen." });
      return false;
    } finally {
      setPending(false);
    }
  }

  async function share() {
    const lines = puzzle.riddles.map((_text, i) => {
      const misses = "🟥".repeat(wrong[i]!.length);
      return solved[i] !== null ? `${misses}🟩` : misses || "⬛";
    });
    setMessage(
      await copyResult(
        `Julekalender, luke ${day}: ${solvedCount}/${total} 🎄\n${lines.join("\n")}`,
      ),
    );
  }

  return (
    <>
      <ol className="riddles">
        {puzzle.riddles.map((text, index) => (
          <RiddleItem
            key={index}
            index={index}
            text={text}
            solved={solved[index]!}
            fasit={fasit?.[index] ?? null}
            failed={lost && solved[index] === null}
            wrong={wrong[index]!}
            playing={playing}
            pending={pending}
            feedback={feedback?.riddle === index ? feedback.text : null}
            onSubmit={(guess) => submit(index, guess)}
          />
        ))}
      </ol>

      {playing && limit !== null && (
        <p className="mistakes">
          Feil igjen:{" "}
          <span className="mistake-dots" aria-hidden="true">
            {Array.from({ length: limit }, (_, i) => (
              <span
                key={i}
                className="mistake-dot"
                data-used={i >= limit - mistakes || undefined}
              />
            ))}
          </span>
          <span className="visually-hidden">{limit - mistakes}</span>
        </p>
      )}

      {(won || lost) && (
        <div className="puzzle-result">
          <p className="puzzle-result-title">{won ? "Riktig!" : "Ikke denne gangen"}</p>
          <p>
            {won
              ? limit === null
                ? "Du løste alle gåtene. Det gir ett poeng."
                : mistakes === 0
                  ? "Du løste alle gåtene uten en eneste feil."
                  : `Du løste alle gåtene med ${mistakes} feil.`
              : fasit
                ? `Du løste ${solvedCount} av ${total} før forsøkene var brukt opp.`
                : `Du har brukt opp forsøkene. Fasiten kommer klokka ${formatTime(ANSWER_AT)}.`}
          </p>
          {fasit && solvedCount + ownMistakes > 0 && (
            <button type="button" className="button" onClick={share}>
              Del resultatet
            </button>
          )}
        </div>
      )}

      <p className="puzzle-status" aria-live="polite">
        {message ??
          (playing
            ? limit === null
              ? `Du kan prøve så mange ganger du vil. Fasiten kommer klokka ${formatTime(ANSWER_AT)}.`
              : `Et riktig svar koster ingenting. Fasiten kommer klokka ${formatTime(ANSWER_AT)}.`
            : "")}
      </p>

      {playing && <Notes notes={puzzle.notes} />}
    </>
  );
}

interface RiddleItemProps {
  index: number;
  text: string;
  /** Svaret, når gåten er løst. */
  solved: string | null;
  /** Svaret, når spillet er over eller fasiten er ute. */
  fasit: string | null;
  /** Spillet er over uten at gåten ble løst. */
  failed: boolean;
  wrong: string[];
  playing: boolean;
  pending: boolean;
  feedback: string | null;
  /** Sender svaret. Gir `true` når det ble sjekket, så feltet kan tømmes. */
  onSubmit: (guess: string) => Promise<boolean>;
}

function RiddleItem({
  index,
  text,
  solved,
  fasit,
  failed,
  wrong,
  playing,
  pending,
  feedback,
  onSubmit,
}: RiddleItemProps) {
  const inputId = useId();
  const [value, setValue] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    const guess = value.trim();
    if (guess && (await onSubmit(guess))) setValue("");
  }

  return (
    <li className="riddle" data-result={solved ? "correct" : failed ? "wrong" : undefined}>
      <p className="riddle-text">
        <span className="riddle-number">{index + 1}</span>
        <span className={hasEmoji(text) ? "riddle-emoji" : undefined}>{text}</span>
      </p>

      {solved !== null ? (
        <p className="riddle-answer">
          Riktig! <strong>{solved}</strong>
        </p>
      ) : fasit !== null ? (
        <p className="riddle-answer">
          {failed ? "Svaret var " : "Fasit: "}
          <strong>{fasit}</strong>
        </p>
      ) : (
        playing && (
          <form className="guess-form" onSubmit={submit}>
            <label htmlFor={inputId} className="visually-hidden">
              Svar på gåte {index + 1}
            </label>
            <input
              id={inputId}
              className="guess-input"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="Skriv svaret ditt"
              autoComplete="off"
              maxLength={200}
              disabled={pending}
            />
            <button type="submit" className="button" disabled={pending || !value.trim()}>
              Svar
            </button>
          </form>
        )
      )}

      <p className="riddle-status" aria-live="polite">
        {feedback}
      </p>

      {wrong.length > 0 && (
        <ul className="riddle-guesses" aria-label={`Feil svar på gåte ${index + 1}`}>
          {wrong.map((attempt) => (
            <li key={attempt} className="riddle-guess">
              {attempt}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function hasEmoji(text: string): boolean {
  return /\p{Extended_Pictographic}/u.test(text);
}

function strings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function load(key: string): Progress {
  const stored = loadProgress(key);
  if (!stored || typeof stored !== "object") return NO_PROGRESS;
  const { solved, wrong, answer } = stored as Record<string, unknown>;
  if (!Array.isArray(solved) || !Array.isArray(wrong)) return NO_PROGRESS;
  return {
    solved: solved.map((item) => (typeof item === "string" ? item : null)),
    wrong: wrong.map(strings),
    answer: Array.isArray(answer) ? strings(answer) : null,
  };
}
