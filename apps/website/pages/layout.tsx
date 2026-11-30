import type { ReactNode } from "react";
import { AccountBar } from "../src/auth/AccountBar";
import { DevPanel } from "../src/dev/DevPanel";
import "../src/styles.css";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="page">
      <main className="content">
        <AccountBar />
        {children}
      </main>
      {import.meta.env.DEV && <DevPanel />}
    </div>
  );
}
