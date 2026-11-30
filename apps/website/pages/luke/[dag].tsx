import { Link } from "@void/react";
import { routeUrl } from "void/routes";
import { OPENS_AT, formatDate, formatTime } from "../../src/calendar";
import { Connections } from "../../src/components/Connections";
import { Frames } from "../../src/components/Frames";
import { useRefreshAt } from "../../src/useRefreshAt";
import type { Props } from "./[dag].server";

export default function DoorPage(props: Props) {
  // Lås opp luken eller vis fasiten når tiden er inne, uten at man må laste siden selv.
  const refreshAt =
    props.status === "locked"
      ? props.opensAt
      : props.status === "open" && props.answerPending
        ? props.answerAt
        : null;
  useRefreshAt(refreshAt, props.now);

  return (
    <>
      <nav className="door-nav" aria-label="Luker">
        <Link href="/">← Alle luker</Link>
        <span className="door-nav-date">{capitalize(formatDate(props))}</span>
        <span className="door-nav-steps">
          {props.previousDay !== null && (
            <Link
              href={routeUrl("/luke/[dag]", { params: { dag: props.previousDay } })}
              aria-label={`Forrige luke (${props.previousDay}.)`}
            >
              ‹
            </Link>
          )}
          {props.nextDay !== null && (
            <Link
              href={routeUrl("/luke/[dag]", { params: { dag: props.nextDay } })}
              aria-label={`Neste luke (${props.nextDay}.)`}
            >
              ›
            </Link>
          )}
        </span>
      </nav>

      {props.status === "locked" && (
        <header className="masthead">
          <p className="kicker">Julekalender</p>
          <h1 className="title">Luke {props.day}</h1>
          <p className="lede">
            Åpner {formatDate(props)} klokka {formatTime(OPENS_AT)}
          </p>
        </header>
      )}

      {props.status === "empty" && (
        <header className="masthead">
          <p className="kicker">Julekalender</p>
          <h1 className="title">Luke {props.day}</h1>
          <p className="lede">Nissen er litt sen i dag. Innholdet kommer snart!</p>
        </header>
      )}

      {props.status === "open" && props.puzzle.type === "connections" && (
        <Connections
          key={props.day}
          storageKey={`julekalender:${props.opensAt.getUTCFullYear()}:luke-${props.day}`}
          puzzle={props.puzzle}
          answer={props.answer}
        />
      )}

      {props.status === "open" && props.puzzle.type === "frames" && (
        <Frames
          key={props.day}
          day={props.day}
          storageKey={`julekalender:${props.opensAt.getUTCFullYear()}:luke-${props.day}`}
          puzzle={props.puzzle}
        />
      )}
    </>
  );
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
