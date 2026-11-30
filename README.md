# Julekalender

En julekalender med en ny luke hver arbeidsdag (mandag–fredag) fra 1. til 23. desember.
Lukene åpner klokka 10:00 norsk tid.

Appen ligger i `apps/website` og er bygget med [Void](https://void.cloud) (React-sider rendret
på serveren, kjører på Cloudflare Workers).

## Slik fungerer låsingen

Serveren sjekker klokka på hver forespørsel. En luke som ikke er åpnet ennå, sender ikke noe av
innholdet til nettleseren, så det er ikke mulig å jukse ved å se i kildekoden. Har man siden oppe
når luken åpner, oppdateres den av seg selv.

Tidspunktene og årstallet står i `apps/website/src/calendar.ts`.

## Lukeformater

**Bildegåte** (`type: "frames"`, se `src/doors/luke-01.ts`): Man ser ett bilde og skal gjette
svaret. Hvert feil svar, eller et tomt svar («Hopp over»), viser neste bilde, og man kan bla
tilbake mellom bildene man har låst opp. Etter seks forsøk vises svaret. Gjettene sjekkes på
serveren (`routes/api/luke/[dag]/gjett.ts`), så svaret ligger aldri i siden. Store og små
bokstaver, tegnsetting, æøå og årstall spiller ingen rolle, og du kan legge inn flere godkjente
svar i `accept`. Når spillet er over, kan man kopiere resultatet og dele det.

Bildene ligger i Cloudflare R2 og hentes gjennom appen (`routes/api/luke/[dag]/bilder/[nr].ts`),
som bare viser dem når luken har åpnet. Spillerne ser aldri filnavn eller R2-nøkler, bare
`/api/luke/1/bilder/1` og så videre.

**Connections** (`type: "connections"`, se `src/doors/connections-1.ts`): Fire grupper med fire
ord. Fasiten vises klokka 15:00 samme dag. `connections-1.ts` er ferdig, men ligger ikke i noen
luke ennå.

## Legge til innhold i en luke

1. Lag en fil i `apps/website/src/doors/`, for eksempel `luke-02.ts`.
2. Registrer den i `apps/website/src/doors/index.ts` under datoen i desember: `2: luke02`.
3. Kjør `vp test`. Testene sjekker innholdet, for eksempel at brettet har 16 ord.

### Bilder til en bildegåte

Legg bildene i `apps/website/bilder/<mappe>/`, for eksempel `bilder/luke-01/1.jpg` til `6.jpg`
(jpg, png, webp, avif, gif eller svg, maks 10 MB). Filen `bilder/luke-01/1.jpg` får R2-nøkkelen
`luke-01/1`, og det er den du skriver i `frames` i innholdsfilen. Last dem opp med:

```bash
vpx scripts/last-opp-bilder.ts                                    # til dev-serveren
ADMIN_TOKEN=<produksjonsnøkkelen> vpx scripts/last-opp-bilder.ts \
  --url https://julekalender.<konto>.workers.dev                  # til Cloudflare
```

Et bilde med samme nøkkel blir erstattet. `bilder/` ligger ikke i Git, så filmbilder og
spoilere ikke havner i repoet. Ta vare på bildene et annet sted.

Innholdet må bare importeres fra serverkode (`.server.ts` og `routes/`), ellers havner det i
JavaScript-koden som sendes til nettleseren.

## Utvikling

```bash
vp install
vp run dev
```

Første gang trenger du en `apps/website/.env` med en lokal nøkkel, og så laster du opp
bildene til den lokale R2-en (fra `apps/website`, mens dev-serveren kjører):

```bash
echo "ADMIN_TOKEN=$(openssl rand -hex 32)" > .env
vpx scripts/last-opp-bilder.ts
```

Åpne `http://localhost:6767`. I utvikling kan du late som det er et annet tidspunkt med
`?now=` (norsk tid), for eksempel:

- `http://localhost:6767/?now=2026-12-08T11:00`
- `http://localhost:6767/luke/1?now=2026-12-01T09:59` (stengt)
- `http://localhost:6767/luke/1?now=2026-12-01T10:00` (åpen)

Forsøkene lagres i nettleseren. Vil du spille luke 1 på nytt, sletter du
`julekalender:2026:luke-1` under Local Storage i utviklerverktøyene.

`?now=` virker ikke i produksjon.

## Sjekk og test

```bash
vp check
vp run -r test
vp run -r build
```

Eller alt på en gang: `vp run ready`.

## Publisere til Cloudflare

R2 må være aktivert på Cloudflare-kontoen (Cloudflare-dashbordet → R2). Gratisnivået holder,
men Cloudflare kan be om betalingsinformasjon før R2 kan slås på.

Fra `apps/website`:

```bash
# 1. Publiser. Åpner nettleseren for innlogging første gang, og oppretter Workeren
#    «julekalender» og R2-bøtta (i Vest-Europa).
vpx void deploy --platform cloudflare

# 2. Lag en egen nøkkel for produksjon og lagre den som secret.
openssl rand -hex 32
vpx void secret put ADMIN_TOKEN

# 3. Last opp bildene.
ADMIN_TOKEN=<nøkkelen fra steg 2> vpx scripts/last-opp-bilder.ts \
  --url https://julekalender.<konto>.workers.dev
```

Senere publiseringer er bare `vp run deploy`. Bildene i R2 blir liggende mellom publiseringer.
Commit `void.lock.json` når Void lager eller endrer den. Se
[Deployment](https://void.cloud/guide/deployment) for GitHub Actions og tilbakerulling.
