import type { ReactNode } from "react";
import "../src/styles.css";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="page">
      <main className="content">{children}</main>
    </div>
  );
}
