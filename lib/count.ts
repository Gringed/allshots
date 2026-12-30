import { isVideo } from "./config";

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? "s" : ""}`;

/** « 12 photos », « 1 vidéo », ou « 12 photos · 1 vidéo ». */
export function countMedia(list: { ext: string }[]) {
  const videos = list.filter((p) => isVideo(p.ext)).length;
  const photos = list.length - videos;
  return [photos || !videos ? plural(photos, "photo") : "", videos ? plural(videos, "vidéo") : ""].filter(Boolean).join(" · ");
}
