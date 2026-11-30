import { Link } from "@void/react";
import type { Props } from "./ledertavle.server";

export default function LeaderboardPage({ me, days, rows }: Props) {
  return (
    <>
      <header className="masthead">
        <p className="kicker">Julekalender</p>
        <h1 className="title">Ledertavle</h1>
        <p className="lede">Hver løste oppgave gir ett poeng. Tallet er antall forsøk.</p>
      </header>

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
                <tr key={row.email} data-me={row.email === me || undefined}>
                  <td>{index + 1}</td>
                  <th scope="row">{row.email}</th>
                  <td>{row.points}</td>
                  {days.map((day, index) => {
                    const cell = row.days[index];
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
