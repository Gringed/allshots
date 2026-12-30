"use client";
import { useState } from "react";
import type { Pic } from "@/lib/client";
import { isVideo } from "@/lib/config";
import { GridSkeleton } from "./admin-skeleton";
import { alt, PhotoViewer, Thumb, who } from "./photo-viewer";

type Props = {
  photos: Pic[] | null;
  busy: string | null;
  onToggle: (p: Pic) => void;
  empty: React.ReactNode;
};

export function PhotoGallery({ photos, busy, onToggle, empty }: Props) {
  const [onlyHidden, setOnlyHidden] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  const hidden = photos?.filter((p) => p.hidden).length ?? 0;
  const filtering = onlyHidden && hidden > 0;
  const list = (filtering ? photos?.filter((p) => p.hidden) : photos) ?? [];
  const current = photos?.find((p) => p.id === open);
  const tab = (active: boolean) =>
    `min-h-10 rounded-tag px-4 text-sm font-semibold transition-colors ${active ? "bg-cream shadow-sm" : "text-mist hover:text-ink"}`;

  return (
    <section aria-labelledby="titre-photos">
      <div className="mb-4 flex min-h-12 flex-wrap items-center justify-between gap-3">
        <h2 id="titre-photos" className="font-display text-4xl">{photos?.some((p) => isVideo(p.ext)) ? "Photos et vidéos" : "Les photos"}</h2>
        {hidden > 0 && (
          <div role="group" aria-label="Filtrer les photos" className="flex gap-1 rounded-control bg-ink/5 p-1">
            <button aria-pressed={!filtering} className={tab(!filtering)} onClick={() => setOnlyHidden(false)}>Toutes</button>
            <button aria-pressed={filtering} className={tab(filtering)} onClick={() => setOnlyHidden(true)}>Masquées ({hidden})</button>
          </div>
        )}
      </div>

      {!photos ? <GridSkeleton /> : !photos.length ? empty : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {list.map((p) => (
            <li key={p.id} className="group relative overflow-hidden rounded-control">
              <button onClick={() => setOpen(p.id)} aria-label={`Agrandir : ${alt(p)}`} className="block w-full">
                <Thumb pic={p} />
              </button>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-night/80 to-transparent p-2 pt-10">
                <span className="truncate pb-1.5 pl-1 text-sm font-semibold text-paper">{who(p)}</span>
                <button
                  onClick={() => onToggle(p)} disabled={busy === p.id}
                  className="pointer-events-auto min-h-9 shrink-0 rounded-tag bg-cream/95 px-3 text-xs font-bold text-ink hover:bg-lilac disabled:opacity-60"
                >
                  {p.hidden ? "Réafficher" : "Masquer"}
                </button>
              </div>
              {p.hidden && <span className="pointer-events-none absolute left-2 top-2 rounded-tag bg-ink px-2 py-1 text-xs font-bold text-paper">Masquée</span>}
            </li>
          ))}
        </ul>
      )}

      <PhotoViewer
        current={current} list={list} onOpen={setOpen}
        action={(p) => (
          <button className="btn btn-primary text-sm" disabled={busy === p.id} onClick={() => onToggle(p)}>
            {p.hidden ? "Réafficher la photo" : "Masquer la photo"}
          </button>
        )}
      />
    </section>
  );
}
