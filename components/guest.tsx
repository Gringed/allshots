"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { makeThumb, put, usePhotos } from "@/lib/client";
import { APP_NAME, MAX_FILE_MB, TYPES } from "@/lib/config";

export function Guest({ slug, name }: { slug: string; name: string }) {
  const { photos, error, refresh } = usePhotos(slug, { every: 10_000 });
  const [guest, setGuest] = useState("");
  const [job, setJob] = useState<{ done: number; total: number } | null>(null);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState<File[]>([]);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try { setGuest(localStorage.getItem("guest") ?? ""); } catch {}
  }, []);

  async function sendOne(file: File) {
    const thumb = await makeThumb(file);
    const api = `/api/events/${slug}/photos`;
    const headers = { "Content-Type": "application/json" };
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

  async function send(all: File[]) {
    const files = all.filter((f) => TYPES[f.type] && f.size <= MAX_FILE_MB * 1024 * 1024);
    const refused = all.length - files.length;
    const notes = refused
      ? [`${refused} fichier${refused > 1 ? "s" : ""} non accepté${refused > 1 ? "s" : ""} (photos de ${MAX_FILE_MB} Mo maximum, pas de vidéo).`]
      : [];
    setFailed([]);
    setMessage(notes.join(" "));
    if (!files.length) return;

    const ko: File[] = [];
    let done = 0;
    let next = 0;
    setJob({ done, total: files.length });
    const worker = async () => {
      while (next < files.length) {
        const f = files[next++];
        try { await sendOne(f); } catch { ko.push(f); }
        setJob({ done: ++done, total: files.length });
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    const ok = files.length - ko.length;
    if (ok) notes.unshift(ok > 1 ? `${ok} photos envoyées, merci !` : "Photo envoyée, merci !");
    if (ko.length) notes.push(`${ko.length} photo${ko.length > 1 ? "s n'ont" : " n'a"} pas pu partir.`);
    setFailed(ko);
    setMessage(notes.join(" "));
    setJob(null);
    refresh();
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 pb-16 pt-8">
      <h1 className="break-words text-4xl font-extrabold leading-tight tracking-tight">{name}</h1>

      <label className="flex flex-col gap-1.5 font-semibold">
        Ton prénom (facultatif)
        <input
          value={guest} maxLength={30} autoComplete="given-name"
          onChange={(e) => {
            setGuest(e.target.value);
            try { localStorage.setItem("guest", e.target.value); } catch {}
          }}
          className="rounded-xl border-2 border-ink bg-white px-4 py-3 text-lg"
        />
      </label>

      <input
        ref={input} type="file" multiple accept={Object.keys(TYPES).join(",")}
        className="hidden" aria-label="Choisir des photos"
        onChange={(e) => {
          const f = [...(e.target.files ?? [])];
          e.target.value = "";
          if (f.length) send(f);
        }}
      />
      <button
        disabled={Boolean(job)} onClick={() => input.current?.click()}
        className="rounded-2xl bg-ink px-6 py-6 text-2xl font-extrabold text-paper disabled:opacity-70"
      >
        {job ? `Envoi ${job.done} / ${job.total}` : "Ajouter mes photos"}
      </button>
      {job && (
        <div className="-mt-3">
          <div className="h-2 overflow-hidden rounded-full bg-ink/15">
            <div className="h-full bg-flash transition-[width]" style={{ width: `${(job.done / job.total) * 100}%` }} />
          </div>
          <p className="mt-2">Garde cette page ouverte pendant l&apos;envoi.</p>
        </div>
      )}
      <div role="status" className="empty:hidden">
        {message && <p className="font-semibold">{message}</p>}
        {failed.length > 0 && !job && (
          <button onClick={() => send(failed)} className="mt-2 rounded-xl border-2 border-ink px-4 py-2 font-bold">
            Réessayer
          </button>
        )}
      </div>

      <p className="text-sm">
        Tes photos s&apos;affichent sur l&apos;écran de la soirée et pour tous ceux qui ont ce lien.
        L&apos;organisateur reçoit les originaux et peut masquer une photo si tu le lui demandes.
      </p>

      {error && <p role="alert" className="font-semibold text-[#b3260c]">{error}</p>}
      {photos?.length === 0 && <p>Aucune photo pour l&apos;instant. Lance le mouvement !</p>}
      <ul className="grid grid-cols-3 gap-1.5">
        {photos?.map((p) => (
          <li key={p.id}>
            <a href={p.url} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} loading="lazy" alt={p.guest ? `Photo de ${p.guest}` : "Photo de la soirée"}
                className="aspect-square w-full rounded-lg bg-ink/10 object-cover" />
            </a>
          </li>
        ))}
      </ul>
      <p className="pt-4 text-center text-sm">
        Tu organises une soirée ? <Link href="/" className="font-bold underline">Fais pareil avec {APP_NAME}</Link>
      </p>
    </main>
  );
}
