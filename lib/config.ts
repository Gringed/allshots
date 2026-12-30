export const APP_NAME = "Allshots"; // nom provisoire : à changer ici seulement
export const MAX_NAME_LENGTH = 60;
export const MAX_FILE_MB = 25;
// Garde-fou technique : les offres « illimitées » restent bornées par leur stockage.
export const MAX_PHOTOS_PER_EVENT = 30_000;
export const MAX_FILES_PER_REQUEST = 20;
export const MAX_VIDEO_MB = 300;
export const MAX_VIDEO_SECONDS = 120;
export const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
};
export const isVideo = (ext: string) => ext === "mp4" || ext === "mov" || ext === "webm";
export const maxBytes = (ext: string) => (isVideo(ext) ? MAX_VIDEO_MB : MAX_FILE_MB) * 1024 * 1024;
