import { Link } from "@void/react";
import type { ErrorPageProps } from "@void/react";

export default function ErrorPage({ error }: ErrorPageProps) {
  return (
    <header className="masthead">
      <p className="kicker">Julekalender</p>
      <h1 className="title">Noe gikk galt</h1>
      <p className="lede">
        {error.message} <Link href="/">Tilbake til kalenderen</Link>
      </p>
    </header>
  );
}
