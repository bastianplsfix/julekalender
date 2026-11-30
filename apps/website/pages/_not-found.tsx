import { Link } from "@void/react";

export default function NotFoundPage() {
  return (
    <header className="masthead">
      <p className="kicker">Julekalender</p>
      <h1 className="title">Fant ikke luken</h1>
      <p className="lede">
        Det er bare luker på arbeidsdager fram til 23. desember.{" "}
        <Link href="/">Tilbake til kalenderen</Link>
      </p>
    </header>
  );
}
