/** Filendelsene som kan lastes opp, og MIME-typen bildet lagres med. */
export const IMAGE_TYPES: Partial<Record<string, string>> = {
  avif: "image/avif",
  gif: "image/gif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
  svg: "image/svg+xml",
  webp: "image/webp",
};

/** Lydklipp til lydgåter lastes opp på samme måte som bildene. */
export const AUDIO_TYPES: Partial<Record<string, string>> = {
  m4a: "audio/mp4",
  mp3: "audio/mpeg",
  ogg: "audio/ogg",
  wav: "audio/wav",
};

/** Alt som kan lastes opp til R2: bilder og lydklipp. */
export const UPLOAD_TYPES: Partial<Record<string, string>> = { ...IMAGE_TYPES, ...AUDIO_TYPES };

export const UPLOAD_CONTENT_TYPES = new Set(Object.values(UPLOAD_TYPES));

/**
 * R2-nøkkelen til et bilde: «mappe/navn» uten filendelse, for eksempel «luke-01/1».
 * Filen `bilder/luke-01/1.jpg` lastes opp som `luke-01/1`.
 */
export const IMAGE_KEY = /^[a-z0-9-]+\/[a-z0-9-]+$/;

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
