"use client";
import { useState } from "react";
import type { Pic } from "@/lib/client";
import { alt, PlayBadge } from "./photo-viewer";

const day = (p: Pic) => new Date(p.at).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

/** Une photo de l'album, à ses vraies proportions : les rangées s'ajustent sans rien rogner. */
function Print({ pic, onOpen }: { pic: Pic; onOpen: (id: string) => void }) {
  const [ratio, setRatio] = useState(0); // inconnu tant que l'image n'est pas arrivée
  const [broken, setBroken] = useState(false);
  const measure = (el: HTMLImageElement | null) => {
    if (el?.complete && el.naturalHeight) setRatio(el.naturalWidth / el.naturalHeight);
  };
  const r = ratio || 1;

  return (
    // Largeur et croissance proportionnelles au format : toutes les photos d'une rangée ont la même hauteur.
    <li className="min-w-0" style={{ flexGrow: r, flexBasis: `calc(var(--row) * ${r})` }}>
      <button
        onClick={() => onOpen(pic.id)} aria-label={`Agrandir : ${alt(pic)}`} style={{ aspectRatio: r }}
        className={`relative block w-full overflow-hidden rounded-control ${ratio ? "bg-ink/5" : "skeleton"}`}
      >
        {broken ? (
          <span className="grid h-full place-items-center p-3 text-center text-sm text-mist">Aperçu indisponible</span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={pic.url} alt={alt(pic)} loading="lazy" ref={measure}
            onLoad={(e) => measure(e.currentTarget)} onError={() => setBroken(true)}
            className={`h-full w-full object-cover transition-[opacity,filter] duration-500 hover:brightness-110 ${ratio ? "opacity-100" : "opacity-0"}`}
          />
        )}
        {pic.video && <PlayBadge />}
      </button>
    </li>
  );
}

/** Les photos en rangées, dans l'ordre d'arrivée, avec un titre par jour quand l'événement en dure plusieurs. */
export function Album({ photos, onOpen }: { photos: Pic[]; onOpen: (id: string) => void }) {
  const days = [...new Set(photos.map(day))];
  return (
    <div className="flex flex-col gap-8">
      {days.map((d) => (
        <div key={d}>
          {days.length > 1 && <h3 className="mb-2.5 text-sm font-semibold text-mist first-letter:uppercase">{d}</h3>}
          <ul className="flex flex-wrap gap-1.5 [--row:8.5rem] sm:[--row:11rem] lg:gap-2.5 lg:[--row:14rem]">
            {photos.filter((p) => day(p) === d).map((p) => <Print key={p.id} pic={p} onOpen={onOpen} />)}
            {/* Évite que la dernière rangée, incomplète, soit étirée. */}
            <li aria-hidden className="grow-[1000]" />
          </ul>
        </div>
      ))}
    </div>
  );
}
