/** Klientregisteret for oppgavetypene: hvilken komponent som viser hvilken type. */
import type { ComponentType } from "react";
import { AudioClips } from "./audio/AudioClips";
import { Connections } from "./connections/Connections";
import { Frames } from "./frames/Frames";
import { Question } from "./question/Question";
import { Riddles } from "./riddles/Riddles";
import type { PublicPuzzle, PuzzleProps, PuzzleType } from "./types";

/** En ny oppgavetype må registreres her (og i `server.ts`), ellers feiler typesjekken. */
const components: {
  [K in PuzzleType]: ComponentType<PuzzleProps<Extract<PublicPuzzle, { type: K }>>>;
} = {
  audio: AudioClips,
  connections: Connections,
  frames: Frames,
  question: Question,
  riddles: Riddles,
};

/** Viser oppgaven i en åpen luke med felles overskrift. */
export function Puzzle({ day, storageKey, puzzle, attemptsUsed, attemptLimit }: PuzzleProps) {
  const Component = components[puzzle.type] as ComponentType<PuzzleProps>;
  return (
    <article className={`puzzle puzzle-${puzzle.type}`}>
      <header className="masthead">
        <p className="kicker">Julekalender</p>
        <h1 className="title title-xl">{puzzle.title}</h1>
        <p className="lede">{puzzle.intro}</p>
      </header>
      {/* Typen er med i nøkkelen, så gammel fremgang ikke blandes inn om en luke bytter type. */}
      <Component
        day={day}
        storageKey={`${storageKey}:${puzzle.type}`}
        puzzle={puzzle}
        attemptsUsed={attemptsUsed}
        attemptLimit={attemptLimit}
      />
    </article>
  );
}
