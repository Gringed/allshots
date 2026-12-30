"use client";
import { useEffect, useRef, useState } from "react";
import type { Upload } from "@/components/upload-list";
import { makeThumb, put } from "./client";
import { isVideo, maxBytes, MAX_FILE_MB, MAX_VIDEO_MB, MAX_VIDEO_SECONDS, TYPES } from "./config";
import { videoThumb } from "./video";

/** Un refus expliqué par le serveur (album plein, envois fermés…) : on le montre tel quel. */
class Refused extends Error {}

type Options = {
  guest?: string;
  /** Requis pour un album : seul son propriétaire peut y ajouter des photos. */
  adminKey?: string | null;
  push: (message: string) => void;
  onDone: () => void;
};

/** L'envoi de photos, partagé entre la page des invités et celle du propriétaire d'un album. */
export function useUploads(slug: string, { guest, adminKey, push, onDone }: Options) {
  const [items, setItems] = useState<Upload[]>([]);
  const count = useRef(0);
  const sending = items.some((u) => u.state === "wait" || u.state === "sending");

  useEffect(() => {
    if (!sending) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [sending]);

  async function sendOne(file: File) {
    const thumb = await (isVideo(TYPES[file.type]) ? videoThumb(file) : makeThumb(file));
    const api = `/api/events/${slug}/photos`;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (adminKey) headers["x-admin-key"] = adminKey;
    const r = await fetch(api, {
      method: "POST", headers,
      body: JSON.stringify({ guest, files: [{ type: file.type, size: file.size }] }),
    });
    const d = await r.json();
    if (!r.ok) throw new Refused(d.error);
    const u = d.uploads[0];
    await put(u.thumb, thumb, "image/jpeg");
    await put(u.original, file, file.type === "video/quicktime" ? "video/mp4" : file.type);
    const c = await fetch(api, { method: "PUT", headers, body: JSON.stringify({ ids: [u.id] }) });
    if (!c.ok || (await c.json()).confirmed !== 1) throw new Error("photo non confirmée");
  }

  // Trois envois à la fois.
  async function run(batch: Upload[]) {
    const mark = (id: number, state: Upload["state"]) =>
      setItems((all) => all.map((u) => (u.id === id ? { ...u, state } : u)));
    let next = 0;
    let ok = 0;
    const said = new Set<string>(); // chaque raison une seule fois par envoi
    const worker = async () => {
      while (next < batch.length) {
        const u = batch[next++];
        mark(u.id, "sending");
        try { await sendOne(u.file); ok++; mark(u.id, "done"); } catch (e) {
          mark(u.id, "error");
          // Un fichier refusé : on dit pourquoi. Les coupures réseau sont déjà signalées par « Réessayer ».
          if (e instanceof Error && (e instanceof Refused || /[Vv]idéo/.test(e.message)) && !said.has(e.message)) {
            said.add(e.message);
            push(e.message);
          }
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    if (ok) push(ok > 1 ? `${ok} fichiers envoyés, merci !` : "C'est envoyé, merci !");
    onDone();
  }

  function send(all: File[]) {
    if (!all.length) return;
    const files = all.filter((f) => TYPES[f.type] && f.size <= maxBytes(TYPES[f.type]));
    const refused = all.length - files.length;
    if (refused) push(`${refused} fichier${refused > 1 ? "s" : ""} refusé${refused > 1 ? "s" : ""} . Photos de ${MAX_FILE_MB} Mo, vidéos de ${MAX_VIDEO_SECONDS / 60} min et ${MAX_VIDEO_MB} Mo maximum.`);
    if (!files.length) return;
    items.forEach((u) => URL.revokeObjectURL(u.url));
    const batch: Upload[] = files.map((file) => ({ id: ++count.current, file, url: URL.createObjectURL(file), state: "wait" }));
    setItems(batch);
    run(batch);
  }

  function retry() {
    const failed = items.filter((u) => u.state === "error").map((u) => ({ ...u, state: "wait" as const }));
    setItems(failed);
    run(failed);
  }

  return { items, sending, send, retry };
}
