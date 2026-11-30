import type { ReactNode } from "react";
import { DevPanel } from "../src/dev/DevPanel";
import "../src/styles.css";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="page">
      <main className="content">{children}</main>
      {import.meta.env.DEV && <DevPanel />}
    </div>
  );
}
