# Julekalender

En julekalender med en ny luke hver arbeidsdag (mandag–fredag) fra 1. til 23. desember.
Lukene åpner klokka 10:00 norsk tid, og fasiten vises klokka 15:00 samme dag.

Appen ligger i `apps/website` og er bygget med [Void](https://void.cloud) (React-sider rendret
på serveren, kjører på Cloudflare Workers).

## Slik fungerer låsingen

Serveren sjekker klokka på hver forespørsel. En luke som ikke er åpnet ennå, sender verken ord,
tittel eller fasit til nettleseren, og fasiten blir på serveren til klokka 15:00. Det er derfor
ikke mulig å jukse ved å se i kildekoden. Har man siden oppe når luken eller fasiten åpner,
oppdateres den av seg selv.

Tidspunktene og årstallet står i `apps/website/src/calendar.ts`.

## Legge til innhold i en luke

1. Lag en fil i `apps/website/src/doors/`, for eksempel `luke-02.ts` (se `luke-01.ts`).
2. Registrer den i `apps/website/src/doors/index.ts` under datoen i desember: `2: luke02`.
3. Kjør `vp test`. Testene sjekker blant annet at fasiten bruker de samme 16 ordene som brettet.

Innholdet må bare importeres fra `.server.ts`-filer, ellers havner det i JavaScript-koden
som sendes til nettleseren.

Nye lukeformater (quiz, bilde, tekst …) legges til som nye typer i `src/doors/types.ts`.

## Utvikling

```bash
vp install
vp run dev
```

Åpne `http://localhost:5173`. I utvikling kan du late som det er et annet tidspunkt med
`?now=` (norsk tid), for eksempel:

- `http://localhost:5173/?now=2026-12-08T11:00`
- `http://localhost:5173/luke/1?now=2026-12-01T10:00` (brettet)
- `http://localhost:5173/luke/1?now=2026-12-01T15:00` (med fasit)

`?now=` virker ikke i produksjon.

## Sjekk og test

```bash
vp check
vp run -r test
vp run -r build
```

Eller alt på en gang: `vp run ready`.

## Publisere

Fra `apps/website`:

```bash
# Til din egen Cloudflare-konto (åpner nettleseren for innlogging første gang)
vpx void deploy --platform cloudflare

# Eller til en Void-plattform teamet ditt driver
vpx void connect <plattform-url>
vpx void deploy --platform void --project julekalender
```

Senere publiseringer er bare `vp run deploy`. Se
[Deployment](https://void.cloud/guide/deployment) for GitHub Actions og tilbakerulling.
