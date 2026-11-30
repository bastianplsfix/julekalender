import { type FormEvent, useEffect, useId, useState } from "react";
import { ANSWER_AT, formatTime } from "../../calendar";
import { copyResult, loadProgress, saveProgress, submitGuess } from "../browser";
import { Notes } from "../Notes";
import type { GuessResult, PuzzleProps } from "../types";
import type { PublicQuestion } from "./types";

interface Progress {
  /** Alle svarene som er prøvd, det riktige sist. */
  attempts: string[];
  /** Svaret, når det er gjettet riktig. */
  answer: string | null;
}

const NO_PROGRESS: Progress = { attempts: [], answer: null };

export function Question({
  day,
  storageKey,
  puzzle,
  attemptsUsed = 0,
  attemptLimit = null,
}: PuzzleProps<PublicQuestion>) {
  const inputId = useId();
  const fields = puzzle.fields ?? 1;
  const [progress, setProgress] = useState<Progress>(NO_PROGRESS);
  const [text, setText] = useState("");
  const [parts, setParts] = useState<string[]>(() => Array.from({ length: fields }, () => ""));
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Forsøkene leses først etter hydrering, så server og nettleser rendrer likt.
  useEffect(() => setProgress(load(storageKey)), [storageKey]);

  const { attempts } = progress;
  const solved = progress.answer !== null;
  const wrong = solved ? attempts.slice(0, -1) : attempts;
  const used = Math.max(attempts.length, attemptsUsed);
  const exhausted =
    attemptLimit !== null && !solved && puzzle.answer === null && used >= attemptLimit;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const guess = fields > 1 ? parts.map((part) => part.trim()).join(" ") : text.trim();
    if (!guess || pending || solved || exhausted) return;
    if (fields > 1 && parts.some((part) => !part.trim())) return;
    if (attempts.some((attempt) => attempt.toLowerCase() === guess.toLowerCase())) {
      setMessage("Det har du allerede prøvd.");
      return;
    }

    setPending(true);
    setMessage(null);
    try {
      const result = await submitGuess<GuessResult>(
        day,
        fields > 1 ? { parts: parts.map((part) => part.trim()) } : { guess },
      );
      const next = { attempts: [...attempts, guess], answer: result.answer };
      setProgress(next);
      saveProgress(storageKey, next);
      setText("");
      setParts(Array.from({ length: fields }, () => ""));
      if (!result.correct) setMessage("Feil svar. Prøv igjen!");
    } catch {
      setMessage("Klarte ikke å sjekke svaret. Prøv igjen.");
    } finally {
      setPending(false);
    }
  }

  async function share() {
    const tries = attempts.length === 1 ? "første" : `${attempts.length}.`;
    setMessage(await copyResult(`Julekalender, luke ${day}: riktig på ${tries} forsøk 🎄`));
  }

  return (
    <>
      <p className="question">{puzzle.question}</p>

      {solved ? (
        <div className="puzzle-result">
          <p className="puzzle-result-title">Riktig!</p>
          <p>
            Svaret er <strong>{progress.answer}</strong>.{" "}
            {attempts.length === 1
              ? "Du klarte det på første forsøk."
              : `Du klarte det på ${attempts.length} forsøk.`}
          </p>
          <button type="button" className="button" onClick={share}>
            Del resultatet
          </button>
        </div>
      ) : exhausted ? (
        <p className="puzzle-result">
          Du har brukt alle {attemptLimit} forsøkene. Fasiten kommer klokka {formatTime(ANSWER_AT)}.
        </p>
      ) : puzzle.answer !== null ? (
        <div className="puzzle-result">
          <p className="puzzle-result-title">Fasit</p>
          <p>
            Svaret er <strong>{puzzle.answer}</strong>.
          </p>
        </div>
      ) : (
        <form className={fields > 1 ? "guess-form fields" : "guess-form"} onSubmit={submit}>
          {fields > 1 ? (
            parts.map((part, index) => (
              <label key={index} className="number-field">
                <input
                  className="guess-input"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={3}
                  value={part}
                  aria-label={`Hytte ${index + 1}`}
                  disabled={pending}
                  onChange={(event) =>
                    setParts((current) =>
                      current.map((value, i) => (i === index ? event.target.value : value)),
                    )
                  }
                />
              </label>
            ))
          ) : (
            <>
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
            </>
          )}
          <button
            type="submit"
            className="button"
            disabled={pending || (fields > 1 ? parts.some((part) => !part.trim()) : !text.trim())}
          >
            Svar
          </button>
        </form>
      )}

      <p className="puzzle-status" aria-live="polite">
        {message ??
          (!solved && !exhausted && puzzle.answer === null
            ? `Du har ${attemptLimit === null ? "så mange forsøk du vil" : `opptil ${attemptLimit} forsøk`}. Fasiten kommer klokka ${formatTime(ANSWER_AT)}.`
            : "")}
      </p>

      {wrong.length > 0 && (
        <ol className="guesses" aria-label="Feil svar du har prøvd">
          {wrong.map((attempt, index) => (
            <li key={attempt} className="guess" data-result="wrong">
              <span className="guess-number">{index + 1}</span>
              {attempt}
            </li>
          ))}
        </ol>
      )}

      <Notes notes={puzzle.notes} />
    </>
  );
}

function load(key: string): Progress {
  const stored = loadProgress(key);
  if (!stored || typeof stored !== "object") return NO_PROGRESS;
  const { attempts, answer } = stored as Record<string, unknown>;
  if (!Array.isArray(attempts)) return NO_PROGRESS;
  return {
    attempts: attempts.filter((attempt): attempt is string => typeof attempt === "string"),
    answer: typeof answer === "string" ? answer : null,
  };
}
