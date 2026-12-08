import { routeUrl } from "void/routes";
import { storage } from "void/storage";
import { IMAGE_KEY } from "../../images";
import { isCorrectGuess, validateAnswer } from "../answer";
import type { GuessResult, PuzzleServer } from "../types";
import { APPLE_PREVIEW } from "./preview";
import type { AudioContent, AudioPreview, PublicAudio } from "./types";

const APPLE_LISTEN =
  /^https:\/\/music\.apple\.com\/[a-z]{2}\/album\/[^/?#]+\/\d+\?i=\d+(?:&[A-Za-z0-9_%=.-]+)*$/;

const cache = new Map<number, { url: string; at: number }>();
const HOUR = 60 * 60 * 1000;
/** Hvor lenge en lagret adresse brukes uten å spørre Apple på nytt. */
const STORED_TTL = 24 * HOUR;

interface StoredPreview {
  url: string;
  at: number;
}

/** Tømmer oppslaget av forhåndsvisninger. Brukes av testene. */
export function clearPreviewCache(): void {
  cache.clear();
}

/** Pausene før hvert nytt forsøk mot Apple. Ett forsøk pluss ett per pause. */
const RETRY_DELAYS_MS = [250, 750];

/**
 * Apples forhåndsvisning for sporet, eller `null` når den ikke kan hentes. Feiler
 * oppslaget, prøves det på nytt, og til slutt brukes en eldre adresse fra cachen.
 */
async function applePreview(trackId: number): Promise<string | null> {
  const hit = cache.get(trackId);
  if (hit && Date.now() - hit.at < HOUR) return hit.url;

  // Oslo-kanten får 403 fra iTunes. En adresse som en annen kant har lagret, brukes da.
  const stored = await readStoredPreview(trackId);
  if (stored && Date.now() - stored.at < STORED_TTL) {
    cache.set(trackId, stored);
    return stored.url;
  }

  for (let attempt = 0; ; attempt++) {
    const result = await lookupPreview(trackId);
    if (result.url !== null) {
      const next = { url: result.url, at: Date.now() };
      cache.set(trackId, next);
      await writeStoredPreview(trackId, next);
      return result.url;
    }
    const delay = RETRY_DELAYS_MS[attempt];
    const last = !result.retry || delay === undefined;
    console.warn(
      `iTunes-oppslag for spor ${trackId} feilet (forsøk ${attempt + 1}): ${result.reason}` +
        (last ? (stored || hit ? ", bruker lagret adresse" : ", gir opp") : ""),
    );
    if (last) {
      if (stored) {
        cache.set(trackId, stored);
        return stored.url;
      }
      return hit?.url ?? null;
    }
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
}

function previewKey(trackId: number): string {
  return `forhandsvisning/${trackId}`;
}

async function readStoredPreview(trackId: number): Promise<StoredPreview | null> {
  try {
    const object = await storage.get(previewKey(trackId));
    if (!object) return null;
    const parsed = JSON.parse(await object.text()) as { url?: unknown; at?: unknown };
    if (typeof parsed.url !== "string" || !APPLE_PREVIEW.test(parsed.url)) return null;
    if (typeof parsed.at !== "number" || !Number.isFinite(parsed.at)) return null;
    return { url: parsed.url, at: parsed.at };
  } catch {
    return null;
  }
}

async function writeStoredPreview(trackId: number, preview: StoredPreview): Promise<void> {
  try {
    await storage.put(previewKey(trackId), JSON.stringify(preview), {
      httpMetadata: { contentType: "application/json" },
    });
  } catch (error) {
    console.warn(`Klarte ikke å lagre forhåndsvisningen for spor ${trackId}: ${String(error)}`);
  }
}

type Lookup = { url: string } | { url: null; reason: string; retry: boolean };

/**
 * Butikker vi spør når Norge har sporet, men ingen forhåndsvisning.
 * Apple utelater `previewUrl` for enkelte spor i `country=no` når kallet ikke
 * kommer fra et vanlig norsk nett. Den samme fila ligger ute i andre butikker.
 */
const FALLBACK_COUNTRIES = ["us", "dk", "ee"];

async function lookupPreview(trackId: number): Promise<Lookup> {
  const primary = await lookupCountry(trackId, "no");
  if (primary.url !== null || primary.reason !== "ingen previewUrl") return primary;

  let retryable: Lookup | null = null;
  for (const country of FALLBACK_COUNTRIES) {
    const result = await lookupCountry(trackId, country);
    if (result.url !== null) {
      console.warn(
        `iTunes-oppslag for spor ${trackId} manglet forhåndsvisning i no, bruker ${country}`,
      );
      return result;
    }
    if (result.retry) retryable = result;
  }
  return retryable ?? primary;
}

async function lookupCountry(trackId: number, country: string): Promise<Lookup> {
  let response: Response;
  try {
    response = await fetch(`https://itunes.apple.com/lookup?id=${trackId}&country=${country}`, {
      // Workers sender ingen User-Agent selv, og Apple avviser oftere anonyme kall.
      headers: { "user-agent": "julekalender/1.0", accept: "application/json" },
    });
  } catch (error) {
    return { url: null, reason: `nettverksfeil: ${String(error)}`, retry: true };
  }
  const text = await response.text().catch(() => "");
  if (!response.ok) {
    return {
      url: null,
      reason: `status ${response.status}: ${text.slice(0, 200)}`,
      retry: response.status === 403 || response.status === 429 || response.status >= 500,
    };
  }
  let body: { results?: { previewUrl?: unknown }[] } | null;
  try {
    body = JSON.parse(text) as typeof body;
  } catch {
    return { url: null, reason: `ugyldig JSON: ${text.slice(0, 200)}`, retry: true };
  }
  const url = body?.results
    ?.map((item) => item.previewUrl)
    .find((value): value is string => typeof value === "string" && APPLE_PREVIEW.test(value));
  if (url) return { url };
  // Et tomt svar kan være Apple som struper, så det er verdt ett forsøk til.
  const empty = !body?.results?.length;
  const listed = body?.results?.some((item) => typeof item.previewUrl === "string") ?? false;
  return {
    url: null,
    reason: empty
      ? "ingen treff"
      : listed
        ? "ingen gyldig previewUrl i svaret"
        : "ingen previewUrl",
    retry: empty,
  };
}

export const audio: PuzzleServer<AudioContent, PublicAudio> = {
  toPublic(content, { day }) {
    const { answer: _answer, clips, preview, ...puzzle } = content;
    if (preview) {
      return {
        puzzle: {
          ...puzzle,
          clips: [],
          preview: {
            href: routeUrl("/api/luke/[dag]/forhandsvisning", { params: { dag: day } }),
            lengths: preview.lengths,
            start: preview.start ?? 0,
          },
        },
        // Svaret, spornummeret og Apple Music-lenken kommer først når spillet er over.
        refreshAt: null,
      };
    }
    return {
      puzzle: {
        ...puzzle,
        clips: (clips ?? []).map((_key, index) =>
          routeUrl("/api/luke/[dag]/lyd/[nr]", { params: { dag: day, nr: index + 1 } }),
        ),
        preview: null,
      },
      // Svaret kommer fra svarsjekken når spillet er over, aldri med siden.
      refreshAt: null,
    };
  },

  /** `{ guess, last }`: svaret sendes bare når gjettet er riktig, eller det var siste forsøk. */
  check(content, input): GuessResult {
    const guess = typeof input.guess === "string" ? input.guess.slice(0, 200) : "";
    const correct = isCorrectGuess(guess, content.answer);
    const revealed = correct || input.last === true;
    return {
      correct,
      answer: revealed ? content.answer.title : null,
      ...(revealed && content.preview ? { listen: content.preview.listen } : {}),
    };
  },

  attemptLimit: (content) => content.preview?.lengths.length ?? content.clips?.length ?? 0,

  audio: (content) => content.clips ?? [],

  previewUrl(content) {
    return content.preview ? applePreview(content.preview.trackId) : Promise.resolve(null);
  },

  validate(content) {
    const errors = validateAnswer(content.answer);
    if (content.preview && content.clips) {
      errors.push("Lydgåten kan ikke både ha egne klipp og en forhåndsvisning");
    } else if (content.preview) {
      errors.push(...validatePreview(content.preview));
    } else if (content.clips) {
      errors.push(...validateClips(content.clips));
    } else {
      errors.push("Lydgåten mangler klipp");
    }
    return errors;
  },
};

function validateClips(clips: string[]): string[] {
  const errors: string[] = [];
  if (clips.length < 2 || clips.length > 6) {
    errors.push(`Lydgåten har ${clips.length} klipp, men skal ha mellom to og seks`);
  }
  if (new Set(clips).size !== clips.length) errors.push("Samme klipp er brukt flere ganger");
  for (const key of clips) {
    if (!IMAGE_KEY.test(key)) errors.push(`«${key}» er ikke en gyldig R2-nøkkel (luke-09/1)`);
  }
  return errors;
}

function validatePreview(preview: AudioPreview): string[] {
  const errors: string[] = [];
  const { lengths, trackId, listen } = preview;
  const start = preview.start ?? 0;
  if (!Number.isSafeInteger(trackId) || trackId <= 0) {
    errors.push("Sporet må være et iTunes-nummer");
  }
  if (!Number.isFinite(start) || start < 0) {
    errors.push("Klippene kan ikke starte før forhåndsvisningen");
  }
  if (lengths.length < 2 || lengths.length > 6) {
    errors.push(`Lydgåten har ${lengths.length} klipp, men skal ha mellom to og seks`);
  }
  if (lengths.some((length) => !Number.isFinite(length) || length <= 0 || length > 30)) {
    errors.push("Et klipp må vare i mer enn null og høyst 30 sekunder");
  } else {
    for (let index = 1; index < lengths.length; index++) {
      const current = lengths[index];
      const previous = lengths[index - 1];
      if (current !== undefined && previous !== undefined && current <= previous) {
        errors.push("Klippene må bli lengre for hvert forsøk");
        break;
      }
    }
    const longest = lengths[lengths.length - 1];
    if (longest !== undefined && start + longest > 30) {
      errors.push("Klippene går forbi forhåndsvisningen på 30 sekunder");
    }
  }
  if (!APPLE_LISTEN.test(listen) || !listen.includes(`i=${trackId}`)) {
    errors.push("Lenken må være Apple Music-siden for det samme sporet");
  }
  return errors;
}
