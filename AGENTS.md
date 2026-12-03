<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->

## Void

- `apps/website` uses [Void](https://void.cloud), a full-stack Vite framework for Cloudflare Workers with file-based API routing, server-rendered pages, and typed backend services.
- Use Void's CLI and typed APIs. Before working with Void, read the relevant Markdown docs in `apps/website/node_modules/void/docs/`; start with `guide/quickstart.md` for setup and `reference/cli.md` for commands.

## Julekalender

- Door content lives in `apps/website/src/doors/` (one file per door, registered in `index.ts`) and must only be imported from server code (`.server.ts`, `routes/`), so it never reaches the browser before the door opens.
- Opening rules (workdays 1–23 December, 10:00 Europe/Oslo, answers at 15:00) live in `apps/website/src/calendar.ts`.
- Always get the current time with `requestTime(c.req.raw)` from `src/clock.ts`. In dev it honours `?now=` and the `julekalender-now` cookie (set by `middleware/01.dev-time.ts`, controlled from `src/dev/DevPanel.tsx`); in production it is always the server clock.
- Each puzzle type is a folder in `apps/website/src/puzzles/<type>/` with `types.ts`, `server.ts` (a `PuzzleServer`: `toPublic`, `validate`, optional `check` and `images`) and a client component. Types are registered in `src/puzzles/types.ts`, `server.ts` and `client.tsx`; pages, routes and tests go through those registries and must not branch on puzzle type.
- Answers are checked server-side by `routes/api/luke/[dag]/gjett.ts` (dispatching to the type's `check`); `toPublic` must not include the answer until the type wants to show it.
- Images and uploaded audio clips live in R2 (`void/storage`), keyed `mappe/navn` without extension. Images are served only after the door opens by `routes/api/luke/[dag]/bilder/[nr].ts`; audio clips by `routes/api/luke/[dag]/lyd/[nr].ts`, which also requires clip `nr` to be unlocked (`nr - 1` attempts used, or solved). Both are uploaded from the gitignored `apps/website/bilder/` folder with `scripts/last-opp-bilder.ts` (protected by the `ADMIN_TOKEN` secret). An audio door can instead set `preview` (`trackId`, `lengths`, `listen`) and stream Apple's preview: `routes/api/luke/[dag]/forhandsvisning.ts` returns only that URL after the door opens, the browser stops playback at the unlocked length, and `toPublic` must not include the track id, the song title, or `listen`.
