import { downloadZip } from "client-zip";
import type { Pic } from "./client";

/** Fabrique le zip dans le navigateur, de la plus ancienne à la plus récente : « 0001-Camille.jpg ». */
export async function zipPhotos(list: Pic[], onProgress: (done: number, total: number) => void): Promise<Blob> {
  const ordered = [...list].reverse();
  let n = 0;
  async function* files() {
    for (const p of ordered) {
      // Sans le cache : une vidéo déjà lue à l'écran y est sans autorisation CORS, et la relecture échouerait.
      const res = await fetch(p.url, { cache: "no-store" });
      if (!res.ok) throw new Error();
      onProgress(++n, ordered.length);
      const who = (p.guest ?? "photo").normalize("NFD").replace(/[^a-zA-Z0-9]+/g, "") || "photo";
      yield { name: `${String(n).padStart(4, "0")}-${who}.${p.ext}`, lastModified: new Date(p.at), input: res };
    }
  }
  return downloadZip(files()).blob();
}
