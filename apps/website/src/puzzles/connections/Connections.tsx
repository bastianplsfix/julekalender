import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ANSWER_AT, formatTime } from "../../calendar";
import { copyResult, loadProgress, saveProgress, submitGuess } from "../browser";
import { Notes } from "../Notes";
import type { PuzzleProps } from "../types";
import type {
  ConnectionsAnswer,
  ConnectionsGroup,
  ConnectionsResult,
  GroupColor,
  PublicConnections,
} from "./types";

const GROUP_SIZE = 4;
const GROUP_COUNT = 4;

const SQUARES: Record<GroupColor, string> = {
  yellow: "🟨",
  green: "🟩",
  blue: "🟦",
  purple: "🟪",
};

interface Progress {
  /** Gruppene i rekkefølgen de ble funnet. */
  found: ConnectionsGroup[];
  /** Alle gjett som er sendt inn, for å stoppe samme gjett to ganger og for deling. */
  guesses: string[][];
  mistakes: number;
  /** Hele fasiten, når spillet er over. */
  answer: ConnectionsAnswer | null;
}

const NO_PROGRESS: Progress = { found: [], guesses: [], mistakes: 0, answer: null };

type Tone = "wrong" | "close" | "info";

interface Message {
  text: string;
  tone: Tone;
  /** Ny for hver melding, så animasjonen spilles også når teksten er den samme. */
  id: number;
}

/** Hvor lenge ordene bruker på å flytte seg, før raden blir en løst gruppe. */
const MOVE_MS = 350;
const SETTLE_MS = 150;

const SHAKE: Keyframe[] = [0, -8, 8, -6, 6, -3, 3, 0].map((x) => ({
  transform: `translateX(${x}px)`,
}));

export function Connections({
  day,
  storageKey,
  puzzle,
  attemptsUsed = 0,
  attemptLimit,
}: PuzzleProps<PublicConnections>) {
  const limit = attemptLimit ?? GROUP_COUNT;
  const [progress, setProgress] = useState<Progress>(NO_PROGRESS);
  const [order, setOrder] = useState(puzzle.words);
  const [selected, setSelected] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const tileElements = useRef(new Map<string, HTMLElement>());
  const positionsBefore = useRef<Map<string, DOMRect> | null>(null);
  const submitButton = useRef<HTMLButtonElement>(null);

  // Fremgangen leses først etter hydrering, så server og nettleser rendrer likt.
  useEffect(() => setProgress(load(storageKey)), [storageKey]);

  // FLIP: flisene tegnes på den nye plassen og animeres fra den gamle.
  useLayoutEffect(() => {
    const before = positionsBefore.current;
    positionsBefore.current = null;
    if (!before || reducedMotion()) return;
    for (const [word, element] of tileElements.current) {
      const from = before.get(word);
      if (!from) continue;
      const to = element.getBoundingClientRect();
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      if (dx === 0 && dy === 0) continue;
      element.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], {
        duration: MOVE_MS,
        easing: "cubic-bezier(0.3, 0, 0.2, 1)",
      });
    }
  }, [order]);

  const solved = progress.found.length === GROUP_COUNT;
  // Forsøk brukt på en annen enhet teller også. Et løst brett har brukt ett forsøk mer enn feilene.
  const mistakes = solved ? progress.mistakes : Math.max(progress.mistakes, attemptsUsed);
  const lost = !solved && mistakes >= limit;
  const playing = !solved && !lost && puzzle.answer === null;

  const fasit = progress.answer ?? puzzle.answer;
  const rows = [...progress.found];
  if (!playing && fasit) {
    for (const group of fasit.groups) {
      if (!rows.some((row) => row.title === group.title)) rows.push(group);
    }
  }
  const placed = new Set(rows.flatMap((row) => row.words));
  const tiles = order.filter((word) => !placed.has(word));

  function save(next: Progress) {
    setProgress(next);
    saveProgress(storageKey, next);
  }

  function say(text: string, tone: Tone) {
    setMessage({ text, tone, id: Date.now() });
  }

  function reorder(next: string[]) {
    positionsBefore.current = new Map(
      [...tileElements.current].map(([word, element]) => [word, element.getBoundingClientRect()]),
    );
    setOrder(next);
  }

  function toggle(word: string) {
    if (!playing || pending) return;
    setMessage(null);
    if (selected.includes(word)) setSelected(selected.filter((w) => w !== word));
    else if (selected.length < GROUP_SIZE) setSelected([...selected, word]);
  }

  function shuffle() {
    const next = [...order];
    for (let i = next.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [next[i], next[j]] = [next[j]!, next[i]!];
    }
    reorder(next);
  }

  function shake() {
    if (!reducedMotion()) submitButton.current?.animate(SHAKE, { duration: 450 });
  }

  async function submit() {
    if (selected.length !== GROUP_SIZE || pending || !playing) return;
    const key = [...selected].sort().join();
    if (progress.guesses.some((guess) => [...guess].sort().join() === key)) {
      say("Det har du allerede prøvd.", "info");
      shake();
      return;
    }

    setPending(true);
    setMessage(null);
    try {
      const result = await submitGuess<ConnectionsResult>(day, {
        guess: selected,
        found: progress.found.map((group) => group.words),
        last: mistakes + 1 >= limit,
      });
      const { group } = result;
      const next: Progress = {
        found: group ? [...progress.found, group] : progress.found,
        guesses: [...progress.guesses, selected],
        mistakes: group ? mistakes : mistakes + 1,
        answer: result.answer ?? progress.answer,
      };

      if (group) {
        // Ordene flytter seg først opp til første ledige rad, og blir så til gruppen.
        reorder([...selected, ...order.filter((word) => !selected.includes(word))]);
        if (!reducedMotion()) await wait(MOVE_MS + SETTLE_MS);
        save(next);
        setSelected([]);
        return;
      }

      save(next);
      if (next.mistakes < limit) {
        const rest = `Du har ${limit - next.mistakes} forsøk igjen.`;
        if (result.oneAway) say(`Én unna! ${rest}`, "close");
        else say(`Feil. ${rest}`, "wrong");
        shake();
      }
    } catch {
      say("Klarte ikke å sjekke svaret. Prøv igjen.", "info");
    } finally {
      setPending(false);
    }
  }

  async function share() {
    if (!fasit) return;
    const colorOf = (word: string) =>
      fasit.groups.find((group) => group.words.includes(word))?.color;
    const lines = progress.guesses.map((guess) =>
      guess.map((word) => SQUARES[colorOf(word) ?? "yellow"]).join(""),
    );
    say(await copyResult(`Julekalender, luke ${day}\n${lines.join("\n")}`), "info");
  }

  return (
    <>
      <div className="tiles" role="group" aria-label="Brettet">
        {rows.map((group) => (
          <div key={group.title} className="group" data-color={group.color}>
            <strong>{group.title}</strong>
            <span>{group.words.join(", ")}</span>
          </div>
        ))}
        {tiles.map((word) => (
          <button
            key={word}
            ref={(element) => {
              if (element) tileElements.current.set(word, element);
              else tileElements.current.delete(word);
            }}
            type="button"
            className="tile"
            aria-pressed={selected.includes(word)}
            disabled={!playing}
            onClick={() => toggle(word)}
          >
            {word}
          </button>
        ))}
      </div>

      <div className="connections-feedback" aria-live="polite">
        {message && (
          <p key={message.id} className="connections-message" data-tone={message.tone}>
            {message.text}
          </p>
        )}
      </div>

      {playing && (
        <>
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
          <div className="connections-controls">
            <button
              type="button"
              className="button button-secondary"
              disabled={pending}
              onClick={shuffle}
            >
              Bland
            </button>
            <button
              type="button"
              className="button button-secondary"
              disabled={selected.length === 0 || pending}
              onClick={() => setSelected([])}
            >
              Fjern valg
            </button>
            <button
              ref={submitButton}
              type="button"
              className="button"
              disabled={selected.length !== GROUP_SIZE || pending}
              onClick={submit}
            >
              Send inn
            </button>
          </div>
        </>
      )}

      {(solved || lost) && (
        <div className="puzzle-result">
          <p className="puzzle-result-title">{solved ? "Riktig!" : "Ikke denne gangen"}</p>
          <p>
            {solved
              ? mistakes === 0
                ? "Du fant alle gruppene uten en eneste feil."
                : `Du fant alle gruppene med ${mistakes} feil.`
              : fasit
                ? "Du har brukt opp forsøkene. Her er gruppene."
                : `Du har brukt opp forsøkene. Fasiten kommer klokka ${formatTime(ANSWER_AT)}.`}
          </p>
          {fasit && progress.guesses.length > 0 && (
            <button type="button" className="button" onClick={share}>
              Del resultatet
            </button>
          )}
        </div>
      )}

      {playing && <Notes notes={puzzle.notes} />}
    </>
  );
}

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isGroup(value: unknown): value is ConnectionsGroup {
  if (!value || typeof value !== "object") return false;
  const { title, color, words } = value as Record<string, unknown>;
  return (
    typeof title === "string" &&
    typeof color === "string" &&
    color in SQUARES &&
    Array.isArray(words) &&
    words.every((word) => typeof word === "string")
  );
}

function load(key: string): Progress {
  const stored = loadProgress(key);
  if (!stored || typeof stored !== "object") return NO_PROGRESS;
  const { found, guesses, mistakes, answer } = stored as Record<string, unknown>;
  if (!Array.isArray(found) || !Array.isArray(guesses) || typeof mistakes !== "number") {
    return NO_PROGRESS;
  }
  const groups =
    answer && typeof answer === "object" ? (answer as { groups?: unknown }).groups : null;
  return {
    found: found.filter(isGroup),
    guesses: guesses.filter(
      (guess): guess is string[] =>
        Array.isArray(guess) && guess.every((word) => typeof word === "string"),
    ),
    mistakes,
    answer: Array.isArray(groups) && groups.every(isGroup) ? { groups } : null,
  };
}
