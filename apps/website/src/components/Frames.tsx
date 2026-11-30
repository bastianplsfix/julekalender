import { type FormEvent, useEffect, useId, useState } from "react";
import { fetch } from "void/client";
import type { PublicFrames } from "../doors/types";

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

interface Props {
  day: number;
  /** Nøkkel i `localStorage` for forsøkene i denne luken. */
  storageKey: string;
  puzzle: PublicFrames;
}

const NO_PROGRESS: Progress = { guesses: [], answer: null };

export function Frames({ day, storageKey, puzzle }: Props) {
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
    save(storageKey, next);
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

    const last = guesses.length + 1 >= total;
    if (!guess && !last) {
      record({ text: "", correct: false }, null);
      return;
    }

    setPending(true);
    try {
      const result = await fetch("/api/luke/[dag]/gjett", {
        method: "POST",
        params: { dag: String(day) },
        body: { guess, last },
        query: devTimeOverride(),
      });
      record({ text: guess, correct: result.correct }, result.answer);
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
    const url = `${window.location.origin}${window.location.pathname}`;
    try {
      await navigator.clipboard.writeText(
        `Julekalender, luke ${day}: ${score}\n🎄 ${squares.join(" ")}\n${url}`,
      );
      setMessage("Resultatet er kopiert. Lim det inn der du vil dele det.");
    } catch {
      setMessage("Klarte ikke å kopiere resultatet.");
    }
  }

  return (
    <article className="frames">
      <header className="masthead">
        <p className="kicker">Julekalender</p>
        <h1 className="title title-xl">{puzzle.title}</h1>
        <p className="lede">{puzzle.intro}</p>
      </header>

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
        <div className="frames-result">
          <p className="frames-result-title">{won ? "Riktig!" : "Ikke denne gangen"}</p>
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

      <p className="frames-status" aria-live="polite">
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

      <div className="notes">
        {puzzle.notes.map((note) => (
          <p key={note}>{note}</p>
        ))}
      </div>
    </article>
  );
}

function result(guess: Guess | undefined): "correct" | "wrong" | "skipped" | undefined {
  if (!guess) return undefined;
  if (guess.correct) return "correct";
  return guess.text ? "wrong" : "skipped";
}

/** Sender med `?now=` fra adressefeltet i utvikling, så API-et bruker samme tidspunkt som siden. */
function devTimeOverride(): { now: string } | undefined {
  if (!import.meta.env.DEV) return undefined;
  const now = new URLSearchParams(window.location.search).get("now");
  return now ? { now } : undefined;
}

function load(key: string): Progress {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    if (!stored || typeof stored !== "object") return NO_PROGRESS;
    const { guesses, answer } = stored as Record<string, unknown>;
    if (!Array.isArray(guesses)) return NO_PROGRESS;
    return {
      guesses: guesses.filter(
        (g): g is Guess => typeof g?.text === "string" && typeof g?.correct === "boolean",
      ),
      answer: typeof answer === "string" ? answer : null,
    };
  } catch {
    return NO_PROGRESS;
  }
}

function save(key: string, progress: Progress): void {
  try {
    localStorage.setItem(key, JSON.stringify(progress));
  } catch {
    // Privat modus eller full lagring: forsøkene varer bare til siden lukkes.
  }
}
