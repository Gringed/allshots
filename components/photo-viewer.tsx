"use client";
import { useEffect, useRef, useState } from "react";
import type { Pic } from "@/lib/client";

export const who = (p: Pic) => p.guest ?? "";
export const alt = (p: Pic) => (p.guest ? `Photo de ${p.guest}` : "Photo");

/** Le repère « lecture » posé sur la vignette d'une vidéo. */
export function PlayBadge() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 m-auto grid h-11 w-11 place-items-center rounded-control bg-night/70 text-paper">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M8 5l11 7-11 7z" /></svg>
    </span>
  );
}

// L'image garde son squelette tant qu'elle n'est pas arrivée, puis apparaît en fondu.
export function Thumb({ pic }: { pic: Pic }) {
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  return (
    <span className={`relative block aspect-square ${state === "loading" ? "skeleton" : "bg-ink/5"}`}>
      {state === "error" ? (
        <span className="grid h-full place-items-center p-3 text-center text-sm text-mist">Aperçu indisponible</span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={pic.url} alt={alt(pic)} loading="lazy"
          ref={(el) => { if (el?.complete && el.naturalWidth) setState("ok"); }}
          onLoad={() => setState("ok")} onError={() => setState("error")}
          className={`h-full w-full object-cover transition duration-500 group-hover:scale-[1.03] ${state === "ok" ? (pic.hidden ? "opacity-30 grayscale" : "opacity-100") : "opacity-0"}`}
        />
      )}
      {pic.video && <PlayBadge />}
    </span>
  );
}

type Props = {
  /** La photo affichée, ou rien : la fenêtre est alors fermée. */
  current: Pic | undefined;
  /** Les photos entre lesquelles on navigue. */
  list: Pic[];
  onOpen: (id: string | null) => void;
  action: (p: Pic) => React.ReactNode;
};

/** La photo en grand : boutons, flèches du clavier ou glissement du doigt. */
export function PhotoViewer({ current, list, onOpen, action }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<number | null>(null);
  // Glisser sur la barre de lecture d'une vidéo ne doit pas changer de photo.
  const onBar = (e: React.TouchEvent) => e.target instanceof HTMLVideoElement && e.touches[0].clientY > e.target.getBoundingClientRect().bottom - 64;
  const i = list.findIndex((p) => p.id === current?.id);
  const go = (step: number) => {
    const next = i < 0 ? undefined : list[i + step];
    if (next) onOpen(next.id);
  };

  // Les voisines sont chargées d'avance : on feuillette sans attendre.
  const before = list[i - 1]?.url;
  const after = i < 0 ? undefined : list[i + 1]?.url;
  useEffect(() => {
    for (const url of [before, after]) if (url) new Image().src = url;
  }, [before, after]);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (current && !d.open) d.showModal();
    if (!current && d.open) d.close();
  }, [current]);

  return (
    <dialog
      ref={dialog} aria-label="Photo en grand" onClose={() => onOpen(null)}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); }}
      className="viewer on-dark m-0 h-[100dvh] max-h-none w-screen max-w-none bg-night p-0 text-paper"
    >
      {current && (
        <div className="flex h-full flex-col gap-3 p-3 sm:p-5">
          <div className="flex items-center justify-between gap-4">
            <p className="min-w-0 leading-tight">
              <strong className="block truncate">{who(current)}</strong>
              <span className="text-sm text-paper/60">{new Date(current.at).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })}</span>
            </p>
            <span className="ml-auto text-sm tabular-nums text-paper/60">{i + 1} / {list.length}</span>
            <button className="btn btn-secondary text-sm" onClick={() => onOpen(null)}>Fermer</button>
          </div>
          {/* La photo prend toute la place restante, en entier. */}
          <div
            className="relative min-h-0 flex-1 sm:mx-16"
            onTouchStart={(e) => { touch.current = e.touches.length === 1 && !onBar(e) ? e.touches[0].clientX : null; }}
            onTouchEnd={(e) => {
              const dx = touch.current === null ? 0 : e.changedTouches[0].clientX - touch.current;
              if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
            }}
          >
            {current.video ? (
              <video
                key={current.id} src={current.video} poster={current.url} controls autoPlay playsInline
                className={`absolute inset-0 m-auto h-full w-full rounded-control object-contain ${current.hidden ? "opacity-40" : ""}`}
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={current.id} src={current.url} alt={alt(current)}
                className={`absolute inset-0 m-auto max-h-full max-w-full rounded-control ${current.hidden ? "opacity-40" : ""}`}
              />
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 p-1.5">
            <button className="btn btn-secondary text-sm" aria-label="Photo précédente" disabled={i <= 0} onClick={() => go(-1)}>←</button>
            {action(current)}
            <button className="btn btn-secondary text-sm" aria-label="Photo suivante" disabled={i < 0 || i >= list.length - 1} onClick={() => go(1)}>→</button>
          </div>
        </div>
      )}
    </dialog>
  );
}
