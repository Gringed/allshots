"use client";
import Link from "next/link";
import { useState } from "react";
import { usePhotos, type Pic } from "@/lib/client";
import { Album } from "./album";
import { GuestGridSkeleton } from "./guest-skeleton";
import { Logo } from "./logo";
import { PhotoViewer } from "./photo-viewer";
import { Slideshow } from "./slideshow";
import { Toasts, useToasts } from "./toasts";
import { zipPhotos } from "@/lib/zip";
import { isVideo } from "@/lib/config";

// Passe par un blob : l'attribut « download » est ignoré pour un autre domaine.
function save(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// Enregistre la photo affichée sur l'appareil.
async function keep(p: Pic) {
  const res = await fetch(p.video ?? p.url, { cache: "no-store" });
  if (!res.ok) throw new Error();
  save(await res.blob(), `photo-${p.id.slice(0, 8)}.${p.video ? p.ext : "jpg"}`);
}

export function GuestAlbum({ slug, name, closed: initial, album }: { slug: string; name: string; closed: boolean; album: boolean }) {
  const { photos, closed: live, error } = usePhotos(slug, { every: 20_000 });
  const closed = live ?? initial;
  const canAdd = !album && !closed; // album personnel : on regarde, on n'ajoute pas
  const [open, setOpen] = useState<string | null>(null);
  const [author, setAuthor] = useState<string | null>(null); // filtre par prénom
  const [playing, setPlaying] = useState(false); // diaporama ouvert
  const { push, list } = useToasts();
  const [zip, setZip] = useState<{ done: number; total: number } | null>(null);

  const total = photos?.length ?? 0;
  const authors = [...new Set((photos ?? []).flatMap((p) => p.guest ?? []))].sort((a, b) => a.localeCompare(b, "fr"));
  // Si la personne choisie n'a plus de photo (masquée), on revient à tout l'album.
  const chosen = author && authors.includes(author) ? author : null;
  const shown = (photos ?? []).filter((p) => !chosen || p.guest === chosen);

  // Les originaux, dans un zip. Avec un filtre par prénom, seulement les photos de cette personne.
  async function downloadAll() {
    setZip({ done: 0, total: 0 });
    try {
      const r = await fetch(`/api/events/${slug}/photos?originals=1`);
      if (!r.ok) throw new Error();
      const all = (await r.json()).photos as Pic[];
      const blob = await zipPhotos(all.filter((p) => !chosen || p.guest === chosen), (done, total) => setZip({ done, total }));
      const file = [name, chosen].filter(Boolean).join(" - ").replace(/[\\/:*?"<>|]+/g, " ").trim() || "photos";
      save(blob, `${file}.zip`);
      push("Ton zip est prêt.");
    } catch {
      push("Le téléchargement a échoué. Réessaie avec une bonne connexion.");
    }
    setZip(null);
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-7xl flex-col px-4 pb-28 pt-3 lg:px-8 lg:pt-6">
      <header className="flex items-center justify-between gap-4">
        <Logo className="text-[2.5rem]!" />
        {canAdd && (
          <Link href={`/e/${slug}`} className="btn btn-primary hidden text-sm sm:inline-flex">
            <span aria-hidden className="aperture" />
            Ajouter mes photos
          </Link>
        )}
      </header>

      <main className="flex-1">
        {/* L'en-tête : une chambre noire, avec les derniers tirages posés dessus. */}
        <section className="on-dark rise relative mb-6 mt-6 overflow-hidden rounded-card bg-night text-paper">
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-[50%] bg-iris/40 blur-3xl" />
          <div className="relative flex items-center justify-between gap-8 p-5 sm:p-8 lg:p-10">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-lilac">L&apos;album</p>
              <h1 className="mt-2 text-balance break-words font-display text-5xl leading-[0.95] sm:text-6xl lg:text-7xl">{name}</h1>

              {total > 0 && (
                <dl className="mt-6 flex divide-x divide-paper/15">
                  {[
                    ...[["photo", false], ["vidéo", true]].flatMap(([word, video]) => {
                      const n = photos!.filter((p) => isVideo(p.ext) === video).length;
                      return n ? [[n, n > 1 ? `${word}s` : (word as string)]] : [];
                    }),
                    ...(authors.length ? [[authors.length, authors.length > 1 ? "photographes" : "photographe"]] : []),
                  ].map(([n, label]) => (
                    <div key={String(label)} className="flex flex-col-reverse px-5 first:pl-0">
                      <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-paper/55">{label}</dt>
                      <dd className="font-display text-4xl leading-none tabular-nums sm:text-5xl">{n}</dd>
                    </div>
                  ))}
                </dl>
              )}

              {total > 0 && (
                <div className="mt-7 flex flex-col gap-3 p-1 sm:flex-row sm:flex-wrap sm:items-center">
                  {total > 1 && (
                    <button
                      className="btn btn-primary"
                      onClick={() => {
                        setPlaying(true);
                        // Plein écran quand le navigateur le permet (pas sur iPhone).
                        document.documentElement.requestFullscreen?.().catch(() => {});
                      }}
                    >
                      <span aria-hidden className="aperture" />
                      Lancer le diaporama
                    </button>
                  )}
                  <button className="btn btn-secondary" disabled={Boolean(zip)} onClick={downloadAll}>
                    <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v11m0 0-5-5m5 5 5-5M5 20h14" /></svg>
                    {zip ? (zip.total ? `Préparation… ${zip.done} / ${zip.total}` : "Préparation…") : chosen ? `Tout télécharger (${chosen})` : "Tout télécharger"}
                  </button>
                </div>
              )}
              {zip && (
                <div role="status" className="mt-3 max-w-sm">
                  <div className="h-1 overflow-hidden rounded-tag bg-paper/15">
                    <div className="h-full bg-lilac transition-[width]" style={{ width: `${zip.total ? (zip.done / zip.total) * 100 : 0}%` }} />
                  </div>
                  <p className="mt-2 text-xs text-paper/60">Garde cette page ouverte jusqu&apos;à la fin.</p>
                </div>
              )}
            </div>

            {/* Les trois dernières, en éventail : entières, jamais rognées. Faute de place sur téléphone, masquées. */}
            {total > 0 && (
              <div aria-hidden className="relative hidden h-64 w-72 shrink-0 md:block lg:w-96">
                {photos!.slice(0, 3).map((p, n) => (
                  <div key={p.id} className="absolute inset-0 grid place-items-center" style={{ zIndex: 3 - n }}>
                    <span
                      className="pop block rounded-control bg-cream p-2 pb-6 shadow-[0_24px_40px_-16px_rgb(0_0_0/0.8)]"
                      style={{ rotate: `${[-3, 9, -13][n]}deg`, translate: `${[0, 14, -14][n]}% ${[0, -4, 3][n]}%` }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt="" className="max-h-44 max-w-44 rounded-tag lg:max-h-48 lg:max-w-56" />
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* « Montre-moi les photos de Mamie » : utile dès que plusieurs personnes ont signé. */}
        {authors.length > 1 && (
          <div role="group" aria-label="Filtrer par prénom" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
            {[null, ...authors].map((a) => (
              <button
                key={a ?? ""} aria-pressed={chosen === a} onClick={() => setAuthor(a)}
                className={`shrink-0 rounded-control border px-3.5 py-2 text-sm font-semibold transition-colors ${chosen === a ? "border-ink bg-ink text-paper" : "border-ink/15 bg-cream hover:border-iris"}`}
              >
                {a ?? "Tout"}
                <span className="ml-1.5 font-normal opacity-60">{a ? photos!.filter((p) => p.guest === a).length : total}</span>
              </button>
            ))}
          </div>
        )}
        {error && <p role="alert" className="mb-3 font-semibold text-[#b3260c]">{error}</p>}
        {!photos ? <GuestGridSkeleton /> : !total ? (
          <div className="rounded-card border border-dashed border-ink/25 px-6 py-16 text-center">
            <p className="text-balance font-display text-3xl">{canAdd ? "La première photo, c'est la tienne ?" : "Aucune photo dans cet album."}</p>
            {(canAdd || album) && <p className="mt-2 text-sm text-mist">L&apos;album se remplit en direct.</p>}
          </div>
        ) : (
          <Album photos={shown} onOpen={setOpen} />
        )}
      </main>

      {/* Sur téléphone, le bouton d'envoi reste sous le pouce. */}
      {canAdd && (
        <div className="fixed inset-x-0 bottom-4 z-10 flex justify-center px-6 sm:hidden">
          <Link href={`/e/${slug}`} className="btn btn-primary w-full max-w-xs py-3.5 shadow-xl">
            <span aria-hidden className="aperture" />
            Ajouter mes photos
          </Link>
        </div>
      )}

      <PhotoViewer
        current={shown.find((p) => p.id === open)} list={shown} onOpen={setOpen}
        action={(p) => (
          <button className="btn btn-primary text-sm" onClick={() => keep(p).catch(() => push("Impossible d'enregistrer la photo."))}>
            {p.video ? "Enregistrer la vidéo" : "Enregistrer la photo"}
          </button>
        )}
      />
      {playing && <Slideshow photos={shown} onClose={() => setPlaying(false)} />}
      <Toasts {...list} />
    </div>
  );
}
