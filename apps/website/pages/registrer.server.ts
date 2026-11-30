import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { nextPath } from "../src/gate";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler((c) => ({
  next: nextPath(c.req.query("neste") ?? null),
}));

export const head = defineHead(() => ({
  title: "Registrer deg",
}));
