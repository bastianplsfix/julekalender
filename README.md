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

## Oppgavetyper

Hver luke har én oppgave. Alle svar sjekkes på serveren, så fasiten ligger aldri i siden før
den skal vises. Store og små bokstaver, tegnsetting, æøå og årstall spiller ingen rolle når
svar sjekkes, og du kan legge inn flere godkjente svar i `accept`.

| Type          | Eksempel               | Slik fungerer den                                                                                                                                                                                                                                                                                                                                       |
| ------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `audio`       | `src/doors/luke-04.ts` | Lydgåte: gjett sangen. Hvert feil svar, eller «Hopp over», gir et lengre klipp, og svaret vises når spillet er over. Enten ligger klippene i R2 og låses opp ett og ett, eller nettleseren strømmer Apples forhåndsvisning og stopper den tidligere for hvert forsøk. Den fila lagres ikke.                                                             |
| `frames`      | `src/doors/luke-01.ts` | Bildegåte: gjett svaret ut fra opptil seks bilder. Hvert feil svar, eller «Hopp over», viser neste bilde. Svaret vises når spillet er over. Bildene ligger i R2.                                                                                                                                                                                        |
| `question`    | `src/doors/luke-03.ts` | Spørsmål: skriv inn svaret, så mange forsøk du vil. Fasiten vises klokka 15:00.                                                                                                                                                                                                                                                                         |
| `riddles`     | `src/doors/luke-09.ts` | Gåter: flere gåter, hver med eget felt og send-knapp. Et riktig svar koster ingenting. Med `mistakes` bruker hvert feil svar ett felles forsøk. Uten `mistakes` kan man prøve så mange ganger man vil. Løst når alle er løst, og det gir ett poeng. Fasiten vises når forsøkene er brukt opp, og klokka 15:00. Uten grense vises den bare klokka 15:00. |
| `connections` | `src/doors/luke-02.ts` | Fire grupper med fire ord. Velg fire ord og send inn. En riktig gruppe koster ingenting, og man får vite når man er ett ord unna. Etter fire feil er spillet over. Fasiten vises klokka 15:00.                                                                                                                                                          |

Hvilke felt hver type har, står i `src/puzzles/<type>/types.ts`.

## Legge til innhold i en luke

1. Lag en fil i `apps/website/src/doors/`, for eksempel `luke-04.ts`, og kopier et av eksemplene.
2. Registrer den i `apps/website/src/doors/index.ts` under datoen i desember: `4: luke04`.
3. Kjør `vp test`. Testene sjekker alt innholdet, for eksempel at et Connections-brett har
   16 ord, og at alle svar faktisk kan gjettes.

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

### Lydklipp til en lydgåte

Lydklipp lastes opp på samme måte som bildene, med det samme skriptet: legg dem i
`bilder/<mappe>/`, for eksempel `bilder/luke-09/1.mp3` til `6.mp3` (mp3, m4a, ogg eller wav,
maks 10 MB), og skriv nøklene (`luke-09/1` …) i `clips` i innholdsfilen.

Hvert klipp er en egen fil, så nettleseren aldri får mer av sangen enn det som er låst opp.
Klippene starter vanligvis på samme sted i sangen og blir lengre: 1, 2, 4, 7, 11 og 16
sekunder. Med [ffmpeg](https://ffmpeg.org) (`brew install ffmpeg`) lager du alle seks fra én
fil, her fra 0:45 i sangen:

```bash
mkdir -p bilder/luke-09
n=1; for s in 1 2 4 7 11 16; do
  ffmpeg -loglevel error -ss 45 -t $s -i sang.mp3 -ac 1 -b:a 128k "bilder/luke-09/$n.mp3"
  n=$((n + 1))
done
```

En lydgåte kan i stedet strømme Apples 30-sekunders forhåndsvisning. Da skriver du `preview` i
stedet for `clips`: `trackId` fra iTunes Search API, `lengths` (sekunder, kortest først, høyst 30)
og `listen` (Apple Music-siden for det samme sporet). Nettleseren spiller forhåndsvisningen og
stopper den etter lengden som er låst opp. Fila lagres ikke, og siden får verken spornummer,
sangtittel eller lenke før svaret vises.

Innholdet må bare importeres fra serverkode (`.server.ts` og `routes/`), ellers havner det i
JavaScript-koden som sendes til nettleseren.

## Lage en ny oppgavetype

En oppgavetype er en mappe i `apps/website/src/puzzles/<type>/` med tre filer:

- `types.ts`: innholdet med fasit (`<Type>Content`, med `type: "<type>"`), og det som kan
  sendes til nettleseren (`Public<Type>`).
- `server.ts`: et `PuzzleServer`-objekt (se `src/puzzles/types.ts`):
  - `toPublic` bestemmer hva som sendes med siden, og om fasiten er med.
  - `validate` finner feil i innholdet.
  - `check` (valgfri) sjekker svar sendt til `POST /api/luke/[dag]/gjett`. Et svar med
    `partial: true` er et riktig delsvar og bruker ikke et forsøk.
  - `images` (valgfri) gir R2-nøklene som `/api/luke/[dag]/bilder/[nr]` viser.
  - `audio` (valgfri) gir R2-nøklene til lydklippene som `/api/luke/[dag]/lyd/[nr]` spiller,
    ett nytt klipp per forsøk.
- `<Type>.tsx`: komponenten som viser oppgaven. Den får `PuzzleProps` med `day`,
  `storageKey` og `puzzle`. Hjelpere for svar og lagring ligger i `src/puzzles/browser.ts`.

Legg så typen til i `DoorContent` og `PublicPuzzle` i `src/puzzles/types.ts`, og registrer den i
`src/puzzles/server.ts` og `src/puzzles/client.tsx`. Typesjekken feiler hvis den mangler et av
stedene. Overskrift, låsing, tidspunkter, API-rutene og kalenderen fungerer da uten flere endringer.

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

Åpne `http://localhost:6767`.

### Teste lukene på et annet tidspunkt

Nederst i hjørnet er det et **dev-panel**. Der velger du dag og trykker «09:59 stengt»,
«10:00 åpen» eller «15:00 fasit», og du kan nullstille fremgangen i en luke eller i alle.

Du kan også skrive `?now=` bak en hvilken som helst adresse (norsk tid):

| `?now=`            | Betyr                                    |
| ------------------ | ---------------------------------------- |
| `7`                | 7. desember kl. 10:00, når luken åpner   |
| `7T09:59`          | Rett før luken åpner                     |
| `7T15`             | 7. desember kl. 15:00, når fasiten vises |
| `24`               | Julaften, alle lukene er åpne            |
| `2026-12-07T10:00` | Et fullt tidspunkt                       |
| `ekte`             | Tilbake til ekte tid                     |

Tidspunktet huskes i en cookie, så det gjelder videre når du klikker deg rundt, og for bilder
og svarsjekk. Panelet viser hvilket tidspunkt du ser. Verken panelet, `?now=` eller cookien
finnes i produksjon.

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
