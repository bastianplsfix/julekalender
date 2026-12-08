import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { copyResult, loadProgress, saveProgress, submitGuess } from "../browser";
import { Notes } from "../Notes";
import type { GuessResult, PuzzleProps } from "../types";
import { APPLE_PREVIEW } from "./preview";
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
  /** Apple Music-siden, når svaret er vist. */
  listen: string | null;
}

const NO_PROGRESS: Progress = { guesses: [], answer: null, listen: null };

export function AudioClips({ day, storageKey, puzzle }: PuzzleProps<PublicAudio>) {
  const preview = puzzle.preview;
  const total = preview ? preview.lengths.length : puzzle.clips.length;
  const inputId = useId();
  const [progress, setProgress] = useState<Progress>(NO_PROGRESS);
  const [selected, setSelected] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [stream, setStream] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [retry, setRetry] = useState(0);
  const player = usePlayer();
  const href = preview?.href ?? null;

  // Forsøkene leses først etter hydrering, så server og nettleser rendrer likt.
  useEffect(() => setProgress(load(storageKey)), [storageKey]);

  // Forhåndsvisningen hentes når siden er åpen, så avspillingen kan starte i samme trykk.
  useEffect(() => {
    if (!href) return;
    let gone = false;
    setMissing(false);
    setStream(null);
    fetch(href)
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        const body = (await response.json()) as { url?: unknown };
        if (typeof body.url !== "string" || !APPLE_PREVIEW.test(body.url)) throw new Error("url");
        return body.url;
      })
      .then((url) => {
        if (!gone) setStream(url);
      })
      .catch(() => {
        if (!gone) setMissing(true);
      });
    return () => {
      gone = true;
    };
  }, [href, retry]);

  const { guesses, answer } = progress;
  const won = guesses.some((guess) => guess.correct);
  const finished = answer !== null && (won || guesses.length >= total);
  const unlocked = finished ? total : Math.min(guesses.length + 1, total);
  const shown = selected !== null && selected < unlocked ? selected : unlocked - 1;
  const seconds = preview?.lengths[shown];
  const start = preview?.start ?? 0;
  const current = preview
    ? stream && seconds
      ? `${stream}#${start}+${seconds}`
      : null
    : (puzzle.clips[shown] ?? null);

  // Henter klippene som er låst opp på forhånd, så de spilles med en gang man trykker.
  const { preload } = player;
  useEffect(() => {
    if (preview) return;
    // Feiler hentingen, vises det først når man prøver å spille klippet.
    for (const url of puzzle.clips.slice(0, unlocked)) void preload(url);
  }, [preload, preview, puzzle.clips, unlocked]);

  function play(index: number) {
    setSelected(index);
    if (preview) {
      const length = preview.lengths[index];
      if (stream && length) player.playFor(stream, length, preview.start ?? 0);
      return;
    }
    const url = puzzle.clips[index];
    if (url) player.play(url);
  }

  function record(guess: Guess, nextAnswer: string | null, listen: string | null) {
    const next = { guesses: [...guesses, guess], answer: nextAnswer, listen };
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
      const revealed = !(skipped && !last);
      record(
        { text: guess, correct: skipped ? false : result.correct },
        revealed ? result.answer : null,
        revealed ? applePage(result.listen) : null,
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

  const playingShown = player.playing && player.url === current;
  const waiting = preview !== null && stream === null && !missing;

  return (
    <>
      <div className="clip-player">
        <button
          type="button"
          className="clip-play"
          aria-label={playingShown ? "Stopp" : `Spill klipp ${shown + 1}`}
          disabled={waiting || player.loading === current}
          onClick={() => {
            if (playingShown) player.stop();
            else if (missing) setRetry((count) => count + 1);
            else play(shown);
          }}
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
            ? `${formatSeconds(player.elapsed)} / ${formatSeconds(player.duration)}`
            : `Klipp ${shown + 1}`}
        </span>
      </div>

      {preview && <p className="clip-credit">Forhåndsvisning fra Apple Music.</p>}

      {preview && missing && (
        <p className="frame-missing">Fant ikke klippet. Prøv igjen om litt.</p>
      )}
      {preview && player.failed !== null && player.failed === current && (
        <p className="frame-missing">Klarte ikke å spille klippet.</p>
      )}
      {!preview && player.failed !== null && player.failed === current && (
        <p className="frame-missing">Fant ikke klipp {shown + 1}. Er det lastet opp?</p>
      )}

      <div className="frame-steps" role="group" aria-label="Klipp">
        {Array.from({ length: total }, (_, index) => (
          <button
            key={index}
            type="button"
            className="frame-step"
            data-result={result(guesses[index])}
            aria-pressed={index === shown}
            aria-label={`Klipp ${index + 1}`}
            disabled={index >= unlocked || waiting}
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
          {progress.listen && (
            <p>
              <a href={progress.listen} target="_blank" rel="noreferrer">
                Hør den på Apple Music
              </a>
            </p>
          )}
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
 * Spiller av ett klipp om gangen. Opplastede klipp hentes som blob og spilles fra minnet,
 * så de starter med en gang. En forhåndsvisning strømmes der den ligger, og stoppes når
 * den ulåste lengden er nådd.
 */
function usePlayer() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const sources = useRef(new Map<string, Promise<string>>());
  const ready = useRef(new Map<string, string>());
  const cap = useRef<number | null>(null);
  const from = useRef(0);
  const active = useRef<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const element = new Audio();
    const stopped = () => setPlaying(false);
    const loaded = () => {
      if (cap.current !== null) {
        setDuration(cap.current - from.current);
        try {
          if (element.currentTime < from.current || element.currentTime > cap.current) {
            element.currentTime = from.current;
          }
        } catch {
          // Metadata kom for sent. Avspillingen er allerede i gang.
        }
        return;
      }
      setDuration(Number.isFinite(element.duration) ? element.duration : 0);
    };
    const errored = () => {
      setPlaying(false);
      setLoading(null);
      if (active.current) setFailed(active.current);
    };
    element.addEventListener("ended", stopped);
    element.addEventListener("pause", stopped);
    element.addEventListener("loadedmetadata", loaded);
    element.addEventListener("error", errored);
    audio.current = element;
    const objectUrls = ready.current;
    const pending = sources.current;
    return () => {
      element.pause();
      element.removeAttribute("src");
      element.removeAttribute("data-src");
      for (const objectUrl of objectUrls.values()) URL.revokeObjectURL(objectUrl);
      objectUrls.clear();
      // Hentinger som pekte på URL-ene over, må gjøres på nytt.
      pending.clear();
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    let frame = requestAnimationFrame(function tick() {
      const element = audio.current;
      const time = element?.currentTime ?? 0;
      const max = cap.current;
      const offset = from.current;
      if (element && max !== null && time >= max) {
        setElapsed(max - offset);
        element.pause();
        return;
      }
      setElapsed(max === null ? time : Math.max(0, time - offset));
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
    cap.current = null;
    from.current = 0;
    active.current = clip;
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

  function playFor(source: string, seconds: number, offset = 0) {
    const element = audio.current;
    if (!element) return;
    const id = `${source}#${offset}+${seconds}`;
    from.current = offset;
    cap.current = offset + seconds;
    active.current = id;
    element.pause();
    setFailed(null);
    setLoading(null);
    setUrl(id);
    setElapsed(0);
    setDuration(seconds);
    if (element.getAttribute("data-src") !== source) {
      element.src = source;
      element.setAttribute("data-src", source);
    }
    try {
      element.currentTime = offset;
    } catch {
      // Metadata er ikke klar ennå. Spillingen hoppes til starten når den er klar.
    }
    element.play().then(
      () => {
        if (element.currentTime < from.current) {
          try {
            element.currentTime = from.current;
          } catch {
            // Hoppet tas på nytt når metadata er lastet.
          }
        }
        if (cap.current !== null && element.currentTime >= cap.current) {
          element.pause();
          setPlaying(false);
          return;
        }
        setPlaying(true);
      },
      () => setPlaying(false),
    );
  }

  function stop() {
    audio.current?.pause();
  }

  return { url, playing, loading, failed, elapsed, duration, preload, play, playFor, stop };
}

/** «0:07» */
function formatSeconds(value: number): string {
  const whole = Math.max(0, Math.floor(value));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

function applePage(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.hostname !== "music.apple.com") return null;
    return url.toString();
  } catch {
    return null;
  }
}

function result(guess: Guess | undefined): "correct" | "wrong" | "skipped" | undefined {
  if (!guess) return undefined;
  if (guess.correct) return "correct";
  return guess.text ? "wrong" : "skipped";
}

function load(key: string): Progress {
  const stored = loadProgress(key);
  if (!stored || typeof stored !== "object") return NO_PROGRESS;
  const { guesses, answer, listen } = stored as Record<string, unknown>;
  if (!Array.isArray(guesses)) return NO_PROGRESS;
  return {
    guesses: guesses.filter(
      (g): g is Guess => typeof g?.text === "string" && typeof g?.correct === "boolean",
    ),
    answer: typeof answer === "string" ? answer : null,
    listen: applePage(listen),
  };
}
