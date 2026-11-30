import { Link } from "@void/react";
import { useEffect, useState } from "react";
import { auth } from "void/client";

/** Viser e-posten og utlogging når det finnes en sesjon. */
export function AccountBar() {
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void auth.getSession().then((session) => {
      if (active) setEmail(session.data?.user.email ?? null);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!email) return null;

  return (
    <p className="account-bar">
      <Link href="/ledertavle">Ledertavle</Link>
      <span>{email}</span>
      <button
        type="button"
        className="link-button"
        onClick={() => {
          void auth.signOut().finally(() => {
            window.location.assign("/innlogging");
          });
        }}
      >
        Logg ut
      </button>
    </p>
  );
}
