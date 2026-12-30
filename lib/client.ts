"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export type Pic = { id: string; url: string; guest: string | null; hidden: boolean; ext: string; at: string; video?: string };

/** Recharge les photos régulièrement, en gardant la première adresse de chaque image
 *  pour que le navigateur ne la retélécharge pas à chaque passage. */
export function usePhotos(slug: string, o: { every: number; limit?: number; adminKey?: string | null }) {
  const { every, limit, adminKey } = o;
  const [photos, setPhotos] = useState<Pic[] | null>(null);
  const [error, setError] = useState("");
  const [closed, setClosed] = useState<boolean | null>(null); // inconnu avant la première réponse
  const signature = useRef("");
  const urls = useRef(new Map<string, { url: string; video?: string; at: number }>());

  const refresh = useCallback(async () => {
    if (adminKey === null) return false;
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
          if (old && now - old.at < 5 * 3600_000) return { ...p, url: old.url, video: old.video };
          urls.current.set(p.id, { url: p.url, video: p.video, at: now });
          return p;
        }),
      );
      setClosed(Boolean(d.closed));
      setError("");
      const next = (d.photos as Pic[]).map((p) => p.id + p.hidden).join() + d.closed;
      const changed = next !== signature.current;
      signature.current = next;
      return changed;
    } catch (e) {
      setError(e instanceof TypeError ? "Connexion perdue. Nouvel essai en cours…" : (e as Error).message);
      return false;
    }
  }, [slug, limit, adminKey]);

  // Rythme adaptatif : `every` tant qu'il se passe des choses, puis de plus en plus espacé (jusqu'à 2,5 fois)
  // quand rien ne change. Aucune requête tant que la page est en arrière-plan.
  useEffect(() => {
    let stop = false;
    let running = false;
    let wait = every;
    let t: ReturnType<typeof setTimeout>;
    const loop = async () => {
      clearTimeout(t);
      if (running || stop || document.hidden) return;
      running = true;
      const changed = await refresh();
      running = false;
      wait = changed ? every : Math.min(wait * 1.5, every * 2.5);
      if (!stop) t = setTimeout(loop, wait);
    };
    const back = () => {
      if (document.hidden) return clearTimeout(t);
      wait = every;
      loop();
    };
    // Le premier chargement a lieu même dans un onglet ouvert en arrière-plan.
    refresh().then(() => { if (!stop) t = setTimeout(loop, every); });
    document.addEventListener("visibilitychange", back);
    return () => { stop = true; clearTimeout(t); document.removeEventListener("visibilitychange", back); };
  }, [refresh, every]);

  return { photos, closed, error, refresh };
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

/** Copie un texte. L'API moderne n'existe qu'en https (ou localhost) : sinon on passe par une zone de texte cachée,
 *  ce qui permet de copier aussi depuis un téléphone pendant les tests en local. */
export async function copyText(text: string): Promise<boolean> {
  if (window.isSecureContext) {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.readOnly = true; // évite l'ouverture du clavier sur téléphone
  area.style.cssText = "position:fixed;top:0;left:0;opacity:0";
  // Dans une fenêtre modale ouverte, sinon la sélection est impossible.
  (document.querySelector("dialog[open]") ?? document.body).append(area);
  area.select();
  area.setSelectionRange(0, text.length); // nécessaire sur iPhone
  const ok = document.execCommand("copy");
  area.remove();
  return ok;
}
