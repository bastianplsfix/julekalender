import { Link } from "@void/react";
import { useEffect, useState } from "react";
import { auth } from "void/client";

/** Viser navnet og utlogging når det finnes en sesjon. */
export function AccountBar() {
  const [name, setName] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void auth.getSession().then((session) => {
      if (active) setName(session.data?.user.name ?? null);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!name) return null;

  return (
    <p className="account-bar">
      <Link href="/ledertavle">Ledertavle</Link>
      <span>{name}</span>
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
