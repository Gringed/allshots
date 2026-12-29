"use client";
import { useEffect, useRef, useState } from "react";
import { copyText } from "@/lib/client";

/** Sans compte, le lien privé est la seule clé : on le fait mettre de côté tout de suite.
 *  Tant que ce n'est pas fait, une fenêtre le propose à l'ouverture, puis un bandeau reste en haut de page. */
/** La même mise en garde partout où l'on parle du lien privé. */
export const LINK_WARNING = "Lien perdu, accès perdu. Personne ne pourra te le rendre.";

export function KeepLink({ slug, name, album, onCopied }: { slug: string; name: string; album: boolean; onCopied: (ok: boolean) => void }) {
  const [saved, setSaved] = useState(true); // on ne montre rien avant d'avoir vérifié
  const [canShare, setCanShare] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const store = `saved:${slug}`;

  useEffect(() => {
    let done = false;
    try { done = localStorage.getItem(store) === "1"; } catch {}
    setSaved(done);
    setCanShare("share" in navigator);
  }, [store]);

  useEffect(() => {
    if (!saved && !dialog.current?.open) dialog.current?.showModal();
  }, [saved]);

  function done() {
    try { localStorage.setItem(store, "1"); } catch {}
    dialog.current?.close();
    setSaved(true);
  }

  async function share() {
    // Annuler le partage ne compte pas : le bandeau reste.
    try { await navigator.share({ title: `Lien privé : ${name}`, url: location.href }); done(); } catch {}
  }

  function mail() {
    const body = `Mon lien privé pour gérer « ${name} » (à ne pas partager) :\n\n${location.href}`;
    location.href = `mailto:?subject=${encodeURIComponent(`Lien privé : ${name}`)}&body=${encodeURIComponent(body)}`;
    done();
  }

  async function copy() {
    const ok = await copyText(location.href);
    onCopied(ok);
    if (ok) done();
  }

  if (saved) return null;

  const actions = (
    <>
      {canShare && <button className="btn btn-primary text-sm" onClick={share}>Me l&apos;envoyer</button>}
      <button className={`btn text-sm ${canShare ? "btn-secondary" : "btn-primary"}`} onClick={mail}>Par e-mail</button>
      <button className="btn btn-secondary text-sm" onClick={copy}>Copier le lien</button>
    </>
  );

  return (
    <>
      <section className="on-dark mb-8 flex flex-col gap-4 rounded-card bg-night p-5 text-paper lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-display text-3xl">Garde ton lien privé</h2>
          <p className="mt-1 text-sm text-paper/75">C&apos;est le seul moyen de revenir gérer cet {album ? "album" : "événement"}.</p>
          <p className="mt-2 text-xs font-semibold text-paper/60">{LINK_WARNING}</p>
        </div>
        <div className="flex flex-wrap gap-4 p-1.5">{actions}</div>
      </section>

      <dialog
        ref={dialog} aria-labelledby="keep-title"
        className="viewer m-auto w-[min(92vw,26rem)] rounded-card bg-cream p-6 text-center text-ink"
      >
        <h2 id="keep-title" className="text-balance font-display text-4xl leading-none">Avant tout, garde ton lien.</h2>
        <p className="mt-3 text-sm leading-relaxed text-mist">
          Pas de compte, pas de mot de passe : sans ce lien, impossible de revenir {album ? "ajouter," : ""} masquer, télécharger ou supprimer les photos. Envoie-le-toi maintenant.
        </p>
        <div className="mt-5 flex flex-col gap-4 p-1.5">{actions}</div>
        <p className="mt-3 text-xs font-semibold text-mist">{LINK_WARNING}</p>
        <button className="mt-4 text-sm font-semibold text-mist" onClick={() => dialog.current?.close()}>
          <span className="link-line link-rest">Plus tard</span>
        </button>
      </dialog>
    </>
  );
}
