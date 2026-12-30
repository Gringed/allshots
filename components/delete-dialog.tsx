"use client";
import { useRef, useState } from "react";

/** La suppression de l'événement : on rappelle ce qu'on perd avant de laisser faire. */
export function DeleteDialog({ name, album, content, onDownload, onDelete }: {
  name: string;
  album: boolean;
  /** Ce qui va disparaître (« 3 photos · 1 vidéo »), vide s'il n'y a rien. */
  content: string;
  /** Absent quand il n'y a rien à télécharger. */
  onDownload?: () => void;
  onDelete: () => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const close = () => dialog.current?.close();

  async function confirm() {
    setBusy(true);
    await onDelete(); // en cas de succès, la page change
    setBusy(false);
    close();
  }

  return (
    <>
      <button onClick={() => dialog.current?.showModal()} className="btn btn-danger w-full text-sm">
        Supprimer {album ? "l'album" : "l'événement"}
      </button>
      <dialog
        ref={dialog} aria-labelledby="delete-title"
        onCancel={(e) => { if (busy) e.preventDefault(); }}
        onClick={(e) => { if (e.target === e.currentTarget && !busy) close(); }}
        className="viewer pop m-auto w-[min(92vw,26rem)] rounded-card bg-cream p-0 text-ink"
      >
        <div className="flex flex-col items-center p-6 text-center">
          {/* Un tirage qui se décolle : ce qui est sur le point de partir. */}
          <span aria-hidden className="mb-4 grid h-16 w-14 -rotate-6 grid-rows-[1fr_auto] rounded-tag bg-white p-1.5 pb-3 shadow-lg ring-1 ring-ink/10">
            <span className="grid place-items-center rounded-[2px] bg-[#b3260c]/10 text-[#b3260c]">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </span>
          </span>
          <h2 id="delete-title" className="text-balance break-words font-display text-4xl leading-none">
            Supprimer «&nbsp;{name}&nbsp;»&nbsp;?
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-mist">
            {content ? <><strong className="text-ink">{content}</strong>, {album ? "" : "le QR code "}et tous les liens </> : <>{album ? "Tous les liens " : "Le QR code et tous les liens "}</>}
            disparaîtront pour tout le monde. Impossible de revenir en arrière.
          </p>
          {onDownload && (
            <button onClick={() => { close(); onDownload(); }} disabled={busy} className="mt-3 text-sm font-semibold text-iris">
              <span className="link-line link-rest">Tout télécharger d&apos;abord</span>
            </button>
          )}
          <div className="mt-6 flex w-full flex-col gap-4 p-1.5">
            {/* Le choix sans risque est le plus évident, et celui sélectionné à l'ouverture. */}
            <button autoFocus onClick={close} disabled={busy} className="btn btn-primary text-sm">Garder {album ? "l'album" : "l'événement"}</button>
            <button onClick={confirm} disabled={busy} className="btn btn-danger text-sm">
              {busy ? "Suppression…" : "Oui, tout supprimer"}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
