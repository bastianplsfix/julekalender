import { Link } from "@void/react";
import { type FormEvent, useState } from "react";
import type { Props } from "./ledertavle.server";

export default function LeaderboardPage({ me, myName, days, rows }: Props) {
  return (
    <>
      <header className="masthead">
        <p className="kicker">Julekalender</p>
        <h1 className="title">Ledertavle</h1>
        <p className="lede">Hver løste oppgave gir ett poeng. Tallet er antall forsøk.</p>
      </header>

      {me && <NameForm name={myName} />}

      {rows.length === 0 ? (
        <p className="hint">Ingen er registrert ennå.</p>
      ) : (
        <div className="board-wrap">
          <table className="board">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Deltaker</th>
                <th scope="col">Poeng</th>
                {days.map((day) => (
                  <th key={day} scope="col">
                    {day}.
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.id} data-me={row.id === me || undefined}>
                  <td>{index + 1}</td>
                  <th scope="row">{row.name}</th>
                  <td>{row.points}</td>
                  {days.map((day, cellIndex) => {
                    const cell = row.days[cellIndex];
                    return (
                      <td key={day} data-solved={cell?.solved || undefined}>
                        {cell ? cell.attempts : "–"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="hint">
        <Link href="/">Tilbake til kalenderen</Link>
      </p>
    </>
  );
}

function NameForm({ name }: { name: string }) {
  const [value, setValue] = useState(name);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const next = value.trim();
    if (!next || pending) return;
    setPending(true);
    setMessage(null);
    try {
      const response = await fetch("/api/auth/update-user", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: next }),
      });
      if (!response.ok) {
        setMessage("Klarte ikke å lagre navnet.");
        return;
      }
      window.location.reload();
    } catch {
      setMessage("Klarte ikke å lagre navnet.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="name-form" onSubmit={submit}>
      <label>
        Ditt navn på tavlen
        <input
          className="guess-input"
          type="text"
          autoComplete="nickname"
          required
          maxLength={40}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </label>
      <button className="button" type="submit" disabled={pending}>
        {pending ? "Lagrer…" : "Lagre"}
      </button>
      {message && (
        <p className="puzzle-status" role="alert">
          {message}
        </p>
      )}
    </form>
  );
}
