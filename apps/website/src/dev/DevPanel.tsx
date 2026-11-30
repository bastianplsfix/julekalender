/**
 * Bare i utvikling: et lite panel nederst i hjørnet for å velge simulert tidspunkt og
 * nullstille fremgang. Rendres av layouten når `import.meta.env.DEV` er sann, så det
 * finnes ikke i produksjonsbygget.
 */
import { useEffect, useState } from "react";
import { ANSWER_AT, OPENS_AT, doors, formatTime } from "../calendar";
import { DEV_TIME_COOKIE, parseDevTime } from "../clock";
import { progressKey } from "../puzzles/browser";
// Som tekst, ikke som vanlig CSS-import, så stilene forsvinner sammen med panelet i produksjon.
import styles from "./dev-panel.css?inline";

const BEFORE_OPENING = { hour: OPENS_AT.hour - 1, minute: 59 };

export function DevPanel() {
  const [simulated, setSimulated] = useState<string | null>(null);
  const [day, setDay] = useState(1);
  const [doorOnPage, setDoorOnPage] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const current = parseDevTime(readCookie(DEV_TIME_COOKIE));
    setSimulated(current?.value ?? null);
    if (current) setDay(Number(current.value.slice(8, 10)));
  }, []);

  /** Laster siden på nytt med `?now=`, som middleware lagrer i cookien. */
  function go(value: string) {
    window.location.assign(`${window.location.pathname}?now=${encodeURIComponent(value)}`);
  }

  function at(time: { hour: number; minute: number }) {
    go(`${day}T${formatTime(time)}`);
  }

  async function reset(prefix: string, description: string, day: number | null) {
    try {
      await fetch("/api/dev/resultat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(day === null ? {} : { day }),
      });
    } catch {
      // Fremgangen i nettleseren nullstilles selv om serveren ikke svarer.
    }
    const keys = Object.keys(localStorage).filter((key) => key.startsWith(prefix));
    for (const key of keys) localStorage.removeItem(key);
    setMessage(`Nullstilte ${description}. Laster siden på nytt …`);
    window.setTimeout(() => window.location.reload(), 400);
  }

  return (
    <details
      className="dev-panel"
      onToggle={(event) => {
        if (!event.currentTarget.open) return;
        const match = window.location.pathname.match(/^\/luke\/(\d+)/);
        setDoorOnPage(match ? Number(match[1]) : null);
        setMessage(null);
      }}
    >
      <style>{styles}</style>
      <summary>
        <span className="dev-panel-badge">DEV</span>
        {simulated ? describe(simulated) : "Ekte tid"}
      </summary>

      <div className="dev-panel-body">
        <fieldset>
          <legend>Lat som det er</legend>
          <label>
            Dag{" "}
            <select value={day} onChange={(event) => setDay(Number(event.target.value))}>
              {doors().map((door) => (
                <option key={door.day} value={door.day}>
                  {door.day}. desember
                </option>
              ))}
              <option value={24}>24. desember (alt åpent)</option>
            </select>
          </label>
          <div className="dev-panel-buttons">
            <button type="button" onClick={() => at(BEFORE_OPENING)}>
              {formatTime(BEFORE_OPENING)} stengt
            </button>
            <button type="button" onClick={() => at(OPENS_AT)}>
              {formatTime(OPENS_AT)} åpen
            </button>
            <button type="button" onClick={() => at(ANSWER_AT)}>
              {formatTime(ANSWER_AT)} fasit
            </button>
          </div>
          <button type="button" onClick={() => go("ekte")}>
            Tilbake til ekte tid
          </button>
        </fieldset>

        <fieldset>
          <legend>Fremgang</legend>
          {doorOnPage !== null && (
            <button
              type="button"
              onClick={() => reset(progressKey(doorOnPage), `luke ${doorOnPage}`, doorOnPage)}
            >
              Nullstill luke {doorOnPage}
            </button>
          )}
          <button type="button" onClick={() => reset("julekalender:", "alle lukene", null)}>
            Nullstill alle luker
          </button>
        </fieldset>

        {message && <p className="dev-panel-message">{message}</p>}
        <p className="dev-panel-hint">
          Eller skriv <code>?now=7</code>, <code>?now=7T15</code> eller <code>?now=ekte</code> i
          adressefeltet.
        </p>
      </div>
    </details>
  );
}

/** «2026-12-07T10:00» → «7. des. kl. 10:00» */
function describe(value: string): string {
  const [date = "", time = ""] = value.split("T");
  const [year, month, day] = date.split("-").map(Number);
  const prefix = month === 12 ? `${day}. des.` : `${day}.${month}.${year}`;
  return `${prefix} kl. ${time}`;
}

function readCookie(name: string): string | undefined {
  const match = document.cookie.split("; ").find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : undefined;
}
