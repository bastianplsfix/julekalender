import { voidReact } from "@void/react/plugin";
import { voidPlugin } from "void";
import { defineConfig } from "vite-plus";

// Fast port, så den ikke kolliderer med andre ting som kjører på 5173. strictPort gjør at
// serveren stopper med en feilmelding i stedet for å velge en annen port hvis 6767 er opptatt.
const PORT = 6767;

export default defineConfig({
  plugins: [voidPlugin(), voidReact()],
  server: { port: PORT, strictPort: true },
  preview: { port: PORT, strictPort: true },
});
