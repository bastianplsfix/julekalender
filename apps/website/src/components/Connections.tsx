import { useEffect, useState } from "react";
import type { ConnectionsDoor, GroupColor } from "../doors/types";

const COLORS: GroupColor[] = ["yellow", "green", "blue", "purple"];

const COLOR_NAMES: Record<GroupColor, string> = {
  yellow: "gul",
  green: "grønn",
  blue: "blå",
  purple: "lilla",
};

type Marks = Partial<Record<string, GroupColor>>;

interface Props {
  /** Nøkkel i `localStorage` for markeringene på dette brettet. */
  storageKey: string;
  puzzle: Omit<ConnectionsDoor, "answer">;
  answer: ConnectionsDoor["answer"] | null;
}

export function Connections({ storageKey, puzzle, answer }: Props) {
  const [marks, setMarks] = useState<Marks>({});

  // Markeringene leses først etter hydrering, så server og nettleser rendrer likt.
  useEffect(() => setMarks(load(storageKey)), [storageKey]);

  function update(next: Marks) {
    setMarks(next);
    save(storageKey, next);
  }

  function cycle(word: string) {
    const current = marks[word];
    const nextColor = COLORS[current ? COLORS.indexOf(current) + 1 : 0];
    const next = { ...marks };
    if (nextColor) next[word] = nextColor;
    else delete next[word];
    update(next);
  }

  const hasMarks = Object.keys(marks).length > 0;

  return (
    <article className="connections">
      <header className="masthead">
        <p className="kicker">Julekalender</p>
        <h1 className="title title-xl">{puzzle.title}</h1>
        <p className="lede">{puzzle.intro}</p>
      </header>

      <ul className="tiles" aria-label="Ord">
        {puzzle.words.map((word) => {
          const color = marks[word];
          return (
            <li key={word}>
              <button
                type="button"
                className="tile"
                data-color={color}
                aria-label={color ? `${word}, markert ${COLOR_NAMES[color]}` : word}
                onClick={() => cycle(word)}
              >
                {word}
              </button>
            </li>
          );
        })}
      </ul>

      <p className="hint">
        Trykk på et ord for å fargelegge det. Trykk igjen for å bytte farge.
        {hasMarks && (
          <>
            {" "}
            <button type="button" className="link-button" onClick={() => update({})}>
              Nullstill
            </button>
          </>
        )}
      </p>

      {answer ? (
        <section className="answer" aria-labelledby="fasit">
          <h2 id="fasit">Fasit</h2>
          <ol className="groups">
            {answer.groups.map((group) => (
              <li key={group.title} className="group" data-color={group.color}>
                <strong>{group.title}</strong>
                <span>{group.words.join(", ")}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <div className="notes">
          {puzzle.notes.map((note) => (
            <p key={note}>{note}</p>
          ))}
        </div>
      )}
    </article>
  );
}

function load(key: string): Marks {
  try {
    const stored = localStorage.getItem(key);
    const parsed: unknown = stored ? JSON.parse(stored) : {};
    if (!parsed || typeof parsed !== "object") return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(([, color]) => COLORS.includes(color as GroupColor)),
    ) as Marks;
  } catch {
    return {};
  }
}

function save(key: string, marks: Marks): void {
  try {
    localStorage.setItem(key, JSON.stringify(marks));
  } catch {
    // Privat modus eller full lagring: markeringene varer bare til siden lukkes.
  }
}
