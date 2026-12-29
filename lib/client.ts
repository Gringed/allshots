"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export type Pic = { id: string; url: string; guest: string | null; hidden: boolean; ext: string; at: string };

/** Recharge les photos régulièrement, en gardant la première adresse de chaque image
 *  pour que le navigateur ne la retélécharge pas à chaque passage. */
export function usePhotos(slug: string, o: { every: number; limit?: number; adminKey?: string | null }) {
  const { every, limit, adminKey } = o;
  const [photos, setPhotos] = useState<Pic[] | null>(null);
  const [error, setError] = useState("");
  const urls = useRef(new Map<string, { url: string; at: number }>());

  const refresh = useCallback(async () => {
    if (adminKey === null) return;
    try {
      const r = await fetch(`/api/events/${slug}/photos${limit ? `?limit=${limit}` : ""}`, {
        headers: adminKey ? { "x-admin-key": adminKey } : {},
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      const now = Date.now();
      setPhotos(
        (d.photos as Pic[]).map((p) => {
          const old = urls.current.get(p.id);
          // Les adresses signées durent 6 h : on les renouvelle au bout de 5 h.
          if (old && now - old.at < 5 * 3600_000) return { ...p, url: old.url };
          urls.current.set(p.id, { url: p.url, at: now });
          return p;
        }),
      );
      setError("");
    } catch (e) {
      setError(e instanceof TypeError ? "Connexion perdue. Nouvel essai en cours…" : (e as Error).message);
    }
  }, [slug, limit, adminKey]);

  useEffect(() => {
    let stop = false;
    let t: ReturnType<typeof setTimeout>;
    const loop = async () => {
      await refresh();
      if (!stop) t = setTimeout(loop, every);
    };
    loop();
    return () => { stop = true; clearTimeout(t); };
  }, [refresh, every]);

  return { photos, error, refresh };
}

export async function makeThumb(file: File): Promise<Blob> {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return new Promise((ok, no) =>
    c.toBlob((b) => (b ? ok(b) : no(new Error("image illisible"))), "image/jpeg", 0.82),
  );
}

export async function put(url: string, body: Blob, type: string) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { method: "PUT", body, headers: { "Content-Type": type } });
      if (r.ok) return;
      // Déjà arrivé lors d'un essai précédent dont la réponse s'est perdue.
      if (/already exists|duplicate/i.test(await r.text())) return;
      throw new Error(`envoi refusé (${r.status})`);
    } catch (e) {
      if (i >= 2) throw e;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** i));
    }
  }
}
