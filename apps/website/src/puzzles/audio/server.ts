import { routeUrl } from "void/routes";
import { IMAGE_KEY } from "../../images";
import { isCorrectGuess, validateAnswer } from "../answer";
import type { GuessResult, PuzzleServer } from "../types";
import { APPLE_PREVIEW } from "./preview";
import type { AudioContent, AudioPreview, PublicAudio } from "./types";

const APPLE_LISTEN =
  /^https:\/\/music\.apple\.com\/[a-z]{2}\/album\/[^/?#]+\/\d+\?i=\d+(?:&[A-Za-z0-9_%=.-]+)*$/;

const cache = new Map<number, { url: string; at: number }>();
const HOUR = 60 * 60 * 1000;

/** Tømmer oppslaget av forhåndsvisninger. Brukes av testene. */
export function clearPreviewCache(): void {
  cache.clear();
}

/** Apples forhåndsvisning for sporet, eller `null` når den ikke kan hentes. */
async function applePreview(trackId: number): Promise<string | null> {
  const hit = cache.get(trackId);
  if (hit && Date.now() - hit.at < HOUR) return hit.url;

  let response: Response;
  try {
    response = await fetch(`https://itunes.apple.com/lookup?id=${trackId}&country=no`);
  } catch {
    return null;
  }
  if (!response.ok) return null;
  const body = (await response.json().catch(() => null)) as {
    results?: { previewUrl?: unknown }[];
  } | null;
  const url = body?.results
    ?.map((item) => item.previewUrl)
    .find((value): value is string => typeof value === "string" && APPLE_PREVIEW.test(value));
  if (!url) return null;
  cache.set(trackId, { url, at: Date.now() });
  return url;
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
  if (!Number.isSafeInteger(trackId) || trackId <= 0) {
    errors.push("Sporet må være et iTunes-nummer");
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
  }
  if (!APPLE_LISTEN.test(listen) || !listen.includes(`i=${trackId}`)) {
    errors.push("Lenken må være Apple Music-siden for det samme sporet");
  }
  return errors;
}
