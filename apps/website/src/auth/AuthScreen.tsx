import { Link } from "@void/react";
import { type FormEvent, useState } from "react";
import { routeUrl } from "void/routes";

const MIN_PASSWORD = 8;

export function AuthScreen({ mode, next }: { mode: "login" | "register"; next: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const register = mode === "register";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    if (register && password.length < MIN_PASSWORD) {
      setMessage(`Passordet må ha minst ${MIN_PASSWORD} tegn.`);
      return;
    }

    setPending(true);
    setMessage(null);
    try {
      const error = await postAuth(
        register ? "/api/auth/sign-up/email" : "/api/auth/sign-in/email",
        register ? { name: email, email, password, code } : { email, password },
      );
      if (error) {
        setMessage(error);
        return;
      }
      window.location.assign(next);
    } catch {
      setMessage("Klarte ikke å nå serveren. Prøv igjen.");
    } finally {
      setPending(false);
    }
  }

  const other = register ? "/innlogging" : "/registrer";

  return (
    <>
      <header className="masthead">
        <p className="kicker">Julekalender</p>
        <h1 className="title">{register ? "Registrer deg" : "Logg inn"}</h1>
      </header>

      <form className="auth-form" onSubmit={submit}>
        <label>
          E-post
          <input
            className="guess-input"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label>
          Passord
          <input
            className="guess-input"
            type="password"
            autoComplete={register ? "new-password" : "current-password"}
            required
            minLength={register ? MIN_PASSWORD : undefined}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {register && (
          <label>
            Kode
            <input
              className="guess-input"
              type="text"
              autoComplete="off"
              required
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
          </label>
        )}
        <button className="button" type="submit" disabled={pending}>
          {pending ? "Vent litt…" : register ? "Opprett konto" : "Logg inn"}
        </button>
        {message && (
          <p className="puzzle-status" role="alert">
            {message}
          </p>
        )}
      </form>

      <p className="hint">
        {register ? "Har du konto allerede? " : "Har du ikke konto? "}
        <Link href={routeUrl(other, next === "/" ? {} : { query: { neste: next } })}>
          {register ? "Logg inn" : "Registrer deg"}
        </Link>
      </p>
    </>
  );
}

async function postAuth(path: string, body: Record<string, unknown>): Promise<string | null> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (response.ok) return null;
  if (response.status === 429) return "For mange forsøk. Vent litt og prøv igjen.";

  const payload = (await response.json().catch(() => null)) as {
    message?: string;
    code?: string;
  } | null;
  if (payload?.message === "Skriv inn koden." || payload?.message === "Feil kode.") {
    return payload.message;
  }
  if (payload?.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
    return "Det finnes allerede en konto med den e-posten.";
  }
  if (payload?.code === "INVALID_EMAIL_OR_PASSWORD") return "Feil e-post eller passord.";
  if (response.status === 400 || response.status === 401) return "Feil e-post eller passord.";
  return "Noe gikk galt. Prøv igjen.";
}
