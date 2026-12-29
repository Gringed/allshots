"use client";
import { useEffect, useRef, useState } from "react";
import type { Upload } from "@/components/upload-list";
import { makeThumb, put } from "./client";
import { MAX_FILE_MB, TYPES } from "./config";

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
    const thumb = await makeThumb(file);
    const api = `/api/events/${slug}/photos`;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (adminKey) headers["x-admin-key"] = adminKey;
    const r = await fetch(api, {
      method: "POST", headers,
      body: JSON.stringify({ guest, files: [{ type: file.type, size: file.size }] }),
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error);
    const u = d.uploads[0];
    await put(u.thumb, thumb, "image/jpeg");
    await put(u.original, file, file.type);
    const c = await fetch(api, { method: "PUT", headers, body: JSON.stringify({ ids: [u.id] }) });
    if (!c.ok || (await c.json()).confirmed !== 1) throw new Error("photo non confirmée");
  }

  // Trois envois à la fois.
  async function run(batch: Upload[]) {
    const mark = (id: number, state: Upload["state"]) =>
      setItems((all) => all.map((u) => (u.id === id ? { ...u, state } : u)));
    let next = 0;
    let ok = 0;
    const worker = async () => {
      while (next < batch.length) {
        const u = batch[next++];
        mark(u.id, "sending");
        try { await sendOne(u.file); ok++; mark(u.id, "done"); } catch { mark(u.id, "error"); }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    if (ok) push(ok > 1 ? `${ok} photos envoyées, merci !` : "Photo envoyée, merci !");
    onDone();
  }

  function send(all: File[]) {
    if (!all.length) return;
    const files = all.filter((f) => TYPES[f.type] && f.size <= MAX_FILE_MB * 1024 * 1024);
    const refused = all.length - files.length;
    if (refused) push(`${refused} fichier${refused > 1 ? "s" : ""} refusé${refused > 1 ? "s" : ""} : JPEG, PNG ou WebP de ${MAX_FILE_MB} Mo maximum.`);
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
