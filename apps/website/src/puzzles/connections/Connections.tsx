import { useEffect, useState } from "react";
import { loadProgress, saveProgress } from "../browser";
import { Notes } from "../Notes";
import type { PuzzleProps } from "../types";
import type { GroupColor, PublicConnections } from "./types";

const COLORS: GroupColor[] = ["yellow", "green", "blue", "purple"];

const COLOR_NAMES: Record<GroupColor, string> = {
  yellow: "gul",
  green: "grønn",
  blue: "blå",
  purple: "lilla",
};

type Marks = Partial<Record<string, GroupColor>>;

export function Connections({ storageKey, puzzle }: PuzzleProps<PublicConnections>) {
  const [marks, setMarks] = useState<Marks>({});

  // Markeringene leses først etter hydrering, så server og nettleser rendrer likt.
  useEffect(() => setMarks(load(storageKey)), [storageKey]);

  function update(next: Marks) {
    setMarks(next);
    saveProgress(storageKey, next);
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
    <>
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

      {puzzle.answer ? (
        <section className="answer" aria-labelledby="fasit">
          <h2 id="fasit">Fasit</h2>
          <ol className="groups">
            {puzzle.answer.groups.map((group) => (
              <li key={group.title} className="group" data-color={group.color}>
                <strong>{group.title}</strong>
                <span>{group.words.join(", ")}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <Notes notes={puzzle.notes} />
      )}
    </>
  );
}

function load(key: string): Marks {
  const stored = loadProgress(key);
  if (!stored || typeof stored !== "object") return {};
  return Object.fromEntries(
    Object.entries(stored).filter(([, color]) => COLORS.includes(color as GroupColor)),
  ) as Marks;
}
