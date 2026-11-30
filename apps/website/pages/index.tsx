import { Link } from "@void/react";
import { routeUrl } from "void/routes";
import { OPENS_AT, formatDate, formatTime } from "../src/calendar";
import { useRefreshAt } from "../src/useRefreshAt";
import type { Props } from "./index.server";

const WEEKDAY_LABELS = ["Man", "Tir", "Ons", "Tor", "Fre"];

export default function CalendarPage({ year, now, nextOpensAt, doors }: Props) {
  useRefreshAt(nextOpensAt, now);

  return (
    <>
      <header className="masthead">
        <p className="kicker">Julekalender</p>
        <h1 className="title">Desember {year}</h1>
        <p className="lede">En ny luke hver arbeidsdag klokka {formatTime(OPENS_AT)}</p>
        <p className="hint">
          <Link href={routeUrl("/ledertavle")}>Ledertavle</Link>
        </p>
      </header>

      <div className="calendar-weekdays" aria-hidden="true">
        {WEEKDAY_LABELS.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>

      <ol className="calendar">
        {doors.map((door) => (
          <li key={door.day} style={{ gridColumn: door.weekday }}>
            {door.open ? (
              <Link
                href={routeUrl("/luke/[dag]", { params: { dag: door.day } })}
                className="door door-open"
                data-today={door.isToday || undefined}
                aria-label={`Luke ${door.day}${door.title ? `: ${door.title}` : ""}`}
              >
                <span className="door-number">{door.day}</span>
                {door.title && <span className="door-label">{door.title}</span>}
              </Link>
            ) : (
              <div
                className="door door-locked"
                data-today={door.isToday || undefined}
                aria-label={`Luke ${door.day}, åpner ${formatDate(door)} klokka ${formatTime(OPENS_AT)}`}
              >
                <span className="door-number">{door.day}</span>
                {door.isToday && <span className="door-label">kl. {formatTime(OPENS_AT)}</span>}
              </div>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}
