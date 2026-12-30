"use client";
import { MAX_VIDEO_SECONDS } from "./config";

/** Le format « haute efficacité » (HEVC) ne se lit pas partout : on le repère dans l'index du fichier (bloc « moov »). */
async function isHevc(file: File) {
  for (let at = 0; at + 8 <= file.size; ) {
    const head = new DataView(await file.slice(at, at + 16).arrayBuffer());
    let size = head.getUint32(0);
    const kind = String.fromCharCode(...[4, 5, 6, 7].map((i) => head.getUint8(i)));
    if (size === 1 && head.byteLength >= 16) size = Number(head.getBigUint64(8));
    if (kind === "moov") {
      const moov = new TextDecoder("latin1").decode(await file.slice(at, at + (size || file.size - at)).arrayBuffer());
      return /hvc1|hev1/.test(moov);
    }
    if (size < 8) break;
    at += size;
  }
  return false;
}

/** Vérifie la vidéo et en tire sa vignette. L'erreur porte le message à montrer. */
export async function videoThumb(file: File): Promise<Blob> {
  if (await isHevc(file))
    throw new Error("Vidéo au format « haute efficacité » : règle l'appareil photo sur « Le plus compatible », puis refilme.");
  const url = URL.createObjectURL(file);
  const v = document.createElement("video");
  v.muted = true;
  v.playsInline = true;
  v.preload = "auto";
  const next = (event: string) =>
    new Promise<void>((ok, no) => {
      const fail = () => no(new Error("Cette vidéo ne peut pas être lue."));
      const t = setTimeout(fail, 15_000);
      v.addEventListener(event, () => { clearTimeout(t); ok(); }, { once: true });
      v.addEventListener("error", () => { clearTimeout(t); fail(); }, { once: true });
    });
  try {
    const loaded = next("loadeddata");
    v.src = url;
    v.load();
    await loaded;
    if (v.duration > MAX_VIDEO_SECONDS + 0.5) throw new Error(`Vidéo trop longue (${MAX_VIDEO_SECONDS / 60} minutes maximum).`);
    if (!v.videoWidth) throw new Error("Cette vidéo ne peut pas être lue.");
    const seeked = next("seeked");
    v.currentTime = Math.min(0.5, v.duration / 2); // la toute première image est souvent noire
    await seeked;
    const k = Math.min(1, 1600 / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(v.videoWidth * k);
    c.height = Math.round(v.videoHeight * k);
    c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
    return await new Promise((ok, no) =>
      c.toBlob((b) => (b ? ok(b) : no(new Error("Cette vidéo ne peut pas être lue."))), "image/jpeg", 0.82),
    );
  } finally {
    v.removeAttribute("src");
    URL.revokeObjectURL(url);
  }
}
