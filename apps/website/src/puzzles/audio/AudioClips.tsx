import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { copyResult, loadProgress, saveProgress, submitGuess } from "../browser";
import { Notes } from "../Notes";
import type { GuessResult, PuzzleProps } from "../types";
import type { PublicAudio } from "./types";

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

export function AudioClips({ day, storageKey, puzzle }: PuzzleProps<PublicAudio>) {
  const total = puzzle.clips.length;
  const inputId = useId();
  const [progress, setProgress] = useState<Progress>(NO_PROGRESS);
  const [selected, setSelected] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const player = usePlayer();

  // Forsøkene leses først etter hydrering, så server og nettleser rendrer likt.
  useEffect(() => setProgress(load(storageKey)), [storageKey]);

  const { guesses, answer } = progress;
  const won = guesses.some((guess) => guess.correct);
  const finished = answer !== null && (won || guesses.length >= total);
  const unlocked = finished ? total : Math.min(guesses.length + 1, total);
  const shown = selected !== null && selected < unlocked ? selected : unlocked - 1;

  // Henter klippene som er låst opp på forhånd, så de spilles med en gang man trykker.
  const { preload } = player;
  useEffect(() => {
    // Feiler hentingen, vises det først når man prøver å spille klippet.
    for (const url of puzzle.clips.slice(0, unlocked)) void preload(url);
  }, [preload, puzzle.clips, unlocked]);

  function play(index: number) {
    setSelected(index);
    const url = puzzle.clips[index];
    if (url) player.play(url);
  }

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

    // Også «Hopp over» sendes til serveren, så forsøket teller, og neste klipp låses opp.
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
    setMessage(await copyResult(`Julekalender, luke ${day}: ${score}\n🔊 ${squares.join(" ")}`));
  }

  const current = puzzle.clips[shown];
  const playingShown = player.playing && player.url === current;

  return (
    <>
      <div className="clip-player">
        <button
          type="button"
          className="clip-play"
          aria-label={playingShown ? "Stopp" : `Spill klipp ${shown + 1}`}
          disabled={player.loading === current}
          onClick={() => (playingShown ? player.stop() : play(shown))}
        >
          <span aria-hidden="true">{playingShown ? "■" : "▶"}</span>
        </button>
        <div className="clip-bar" aria-hidden="true">
          <span
            style={{
              width: `${playingShown && player.duration ? (player.elapsed / player.duration) * 100 : 0}%`,
            }}
          />
        </div>
        <span className="clip-time">
          {playingShown && player.duration
            ? `${seconds(player.elapsed)} / ${seconds(player.duration)}`
            : `Klipp ${shown + 1}`}
        </span>
      </div>

      {player.failed === current && (
        <p className="frame-missing">Fant ikke klipp {shown + 1}. Er det lastet opp?</p>
      )}

      <div className="frame-steps" role="group" aria-label="Klipp">
        {puzzle.clips.map((_clip, index) => (
          <button
            key={index}
            type="button"
            className="frame-step"
            data-result={result(guesses[index])}
            aria-pressed={index === shown}
            aria-label={`Klipp ${index + 1}`}
            disabled={index >= unlocked}
            onClick={() => play(index)}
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

/**
 * Spiller av ett klipp om gangen. Klippene hentes som blob og spilles fra minnet: da
 * starter de med en gang, og Safari slipper å be serveren om biter av filen.
 */
function usePlayer() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const sources = useRef(new Map<string, Promise<string>>());
  const ready = useRef(new Map<string, string>());
  const [url, setUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const element = new Audio();
    const stopped = () => setPlaying(false);
    const loaded = () => setDuration(Number.isFinite(element.duration) ? element.duration : 0);
    element.addEventListener("ended", stopped);
    element.addEventListener("pause", stopped);
    element.addEventListener("loadedmetadata", loaded);
    audio.current = element;
    const objectUrls = ready.current;
    const pending = sources.current;
    return () => {
      element.pause();
      element.removeAttribute("src");
      for (const objectUrl of objectUrls.values()) URL.revokeObjectURL(objectUrl);
      objectUrls.clear();
      // Hentinger som pekte på URL-ene over, må gjøres på nytt.
      pending.clear();
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    let frame = requestAnimationFrame(function tick() {
      setElapsed(audio.current?.currentTime ?? 0);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  // Stabil, så den kan brukes i effekter.
  const [preload] = useState(() => (clip: string): Promise<string> => {
    const existing = sources.current.get(clip);
    if (existing) return existing;
    const source = fetch(clip)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.blob();
      })
      .then((blob) => {
        const objectUrl = URL.createObjectURL(blob);
        ready.current.set(clip, objectUrl);
        return objectUrl;
      });
    // Et klipp som ikke kunne hentes, prøves på nytt neste gang.
    source.catch(() => sources.current.delete(clip));
    sources.current.set(clip, source);
    return source;
  });

  function start(clip: string, source: string) {
    const element = audio.current;
    if (!element) return;
    element.src = source;
    setUrl(clip);
    setElapsed(0);
    setDuration(0);
    element.play().then(
      () => setPlaying(true),
      () => setPlaying(false),
    );
  }

  function play(clip: string) {
    audio.current?.pause();
    setFailed(null);
    const source = ready.current.get(clip);
    // Er klippet hentet, startes det mens trykket fortsatt gjelder, ellers stopper Safari det.
    if (source) return start(clip, source);
    setLoading(clip);
    preload(clip).then(
      (objectUrl) => {
        setLoading(null);
        start(clip, objectUrl);
      },
      () => {
        setLoading(null);
        setFailed(clip);
      },
    );
  }

  function stop() {
    audio.current?.pause();
  }

  return { url, playing, loading, failed, elapsed, duration, preload, play, stop };
}

/** «0:07» */
function seconds(value: number): string {
  const whole = Math.floor(value);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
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
