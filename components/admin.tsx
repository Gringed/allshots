"use client";
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import { copyText, usePhotos, type Pic } from "@/lib/client";
import { zipPhotos } from "@/lib/zip";
import { useUploads } from "@/lib/upload";
import { countMedia } from "@/lib/count";
import { planOf } from "@/lib/plans";
import { useFileDrop } from "@/lib/use-drop";
import { DropVeil } from "./drop-veil";
import { forget, remember } from "@/lib/my-events";
import { AdminSkeleton } from "./admin-skeleton";
import { DeleteDialog } from "./delete-dialog";
import { EventTitle } from "./event-title";
import { KeepLink, LINK_WARNING } from "./keep-link";
import { Logo } from "./logo";
import { PhotoGallery } from "./photo-gallery";
import { Qr } from "./qr";
import { Toasts, useToasts } from "./toasts";
import { UploadList } from "./upload-list";

const fileName = (name: string) =>
  name.normalize("NFD").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "") || "photos";

function save(href: string, name: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  a.click();
}

export function Admin({ slug, name: initialName, album, plan: planId, expiresAt }: { slug: string; name: string; album: boolean; plan: string | null; expiresAt: string | null }) {
  const plan = planOf(planId);
  const [name, setName] = useState(initialName);
  // La clé est dans l'adresse après le #, donc elle n'est jamais envoyée dans les journaux du serveur.
  const [key, setKey] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [zip, setZip] = useState<{ done: number; total: number } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const { push, list } = useToasts();
  useEffect(() => { setKey(location.hash.slice(1) || null); setReady(true); }, []);
  const { photos, closed, error, refresh } = usePhotos(slug, { every: 15_000, adminKey: key });

  const picker = useRef<HTMLInputElement>(null);
  const uploads = useUploads(slug, { adminKey: key, push, onDone: refresh });
  // Seul un album reçoit des fichiers depuis cette page.
  const dragging = useFileDrop(album && key && photos ? (files) => {
    if (uploads.sending) push("Attends la fin de l'envoi en cours.");
    else uploads.send(files);
  } : null);

  // Retenue seulement une fois la clé acceptée par le serveur.
  const valid = Boolean(key && photos);
  useEffect(() => { if (valid) remember({ slug, name, key: key!, album }); }, [valid, slug, name, key, album]);

  const api = `/api/events/${slug}`;
  const auth = { "x-admin-key": key ?? "", "Content-Type": "application/json" };

  async function toggle(p: Pic) {
    setBusy(p.id);
    const r = await fetch(`${api}/photos`, {
      method: "PATCH", headers: auth, body: JSON.stringify({ id: p.id, hidden: !p.hidden }),
    }).catch(() => null);
    if (!r?.ok) push("La photo n'a pas pu être modifiée. Réessaie.");
    await refresh();
    setBusy(null);
  }

  async function rename(next: string) {
    const r = await fetch(api, { method: "PATCH", headers: auth, body: JSON.stringify({ name: next }) }).catch(() => null);
    if (!r?.ok) { push("Le nom n'a pas pu être modifié. Réessaie."); return false; }
    setName((await r.json()).name);
    push("Nom enregistré.");
    return true;
  }

  async function download() {
    setZip({ done: 0, total: 0 });
    try {
      const r = await fetch(`${api}/photos?originals=1`, { headers: auth });
      if (!r.ok) throw new Error();
      const list = ((await r.json()).photos as Pic[]).filter((p) => !p.hidden);
      const blob = await zipPhotos(list, (done, total) => setZip({ done, total }));
      const url = URL.createObjectURL(blob);
      save(url, `${fileName(name)}.zip`);
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      push("Ton zip est prêt.");
    } catch {
      push("Le téléchargement a échoué. Réessaie avec une bonne connexion.");
    }
    setZip(null);
  }

  async function downloadQr() {
    const url = await QRCode.toDataURL(`${location.origin}/e/${slug}`, { width: 1600, margin: 2 });
    save(url, `QR-${fileName(name)}.png`);
  }

  async function toggleClosed() {
    const next = !closed;
    const r = await fetch(api, { method: "PATCH", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ closed: next }) }).catch(() => null);
    if (!r?.ok) return push("Le changement a échoué. Réessaie.");
    await refresh();
    push(next ? "Envois fermés." : "Envois rouverts.");
  }

  async function remove() {
    const r = await fetch(api, { method: "DELETE", headers: auth }).catch(() => null);
    if (r?.ok) { forget(slug); location.href = "/"; }
    else push("La suppression a échoué. Réessaie.");
  }

  async function copy(text: string, ok: string) {
    push((await copyText(text)) ? ok : `Copie impossible. Voici le lien : ${text}`);
  }

  if (!ready) return <AdminSkeleton />;
  if (!key || error === "Lien organisateur invalide.")
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-5 text-center">
        <Logo />
        <h1 className="text-balance font-display text-5xl leading-none">Ce lien est incomplet.</h1>
        <p className="leading-relaxed text-mist">Reprends ton lien organisateur d&apos;origine en entier, avec tout ce qui suit le #.</p>
        <Link href="/" className="btn btn-primary">Retour à l&apos;accueil</Link>
      </main>
    );

  const shown = photos?.filter((p) => !p.hidden).length ?? 0;
  const hidden = (photos?.length ?? 0) - shown;
  const card = "rounded-card border border-ink/10 bg-cream p-5";

  return (
    <div className="mx-auto max-w-6xl px-5 py-6 sm:px-8">
      <header className="flex items-center justify-between gap-3">
        <Logo />
        <Link href="/" className="btn text-sm">Mes événements</Link>
      </header>

      <main>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-6 border-b border-ink/10 pb-8">
          <div className="min-w-0 max-w-2xl">
            <p className="text-sm font-semibold text-iris">{album ? "Mon album" : "Espace organisateur"}</p>
            <EventTitle name={name} onSave={rename} />
            {photos ? (
              <p className="mt-1 text-mist">
                {countMedia(photos.filter((p) => !p.hidden))} {album ? "dans l'album" : "sur le mur"}
                {hidden > 0 && ` · ${countMedia(photos.filter((p) => p.hidden))} masquée${hidden > 1 ? "s" : ""}`}
              </p>
            ) : (
              <span className="skeleton mt-3 block h-5 w-40 rounded-tag" />
            )}
          </div>
          <div className="flex flex-wrap gap-4">
            {album ? (
              <>
                <input
                  ref={picker} type="file" multiple accept="image/*,video/*" className="hidden" aria-label="Choisir des photos ou des vidéos"
                  onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; uploads.send(files); }}
                />
                <button className="btn btn-primary" disabled={uploads.sending} onClick={() => picker.current?.click()}>
                  <span aria-hidden className="aperture" />
                  {uploads.sending ? "Envoi en cours…" : "Ajouter photos et vidéos"}
                </button>
                <a href={`/e/${slug}/album`} target="_blank" rel="noreferrer" className="btn btn-secondary">Voir l&apos;album</a>
              </>
            ) : plan.wall && (
              <a href={`/e/${slug}/wall`} target="_blank" rel="noreferrer" className="btn btn-primary">
                <span aria-hidden className="aperture" />
                Ouvrir le mur
              </a>
            )}
            <button className="btn btn-secondary" disabled={Boolean(zip) || !shown} onClick={download}>
              {zip ? "Préparation du zip…" : "Tout télécharger"}
            </button>
          </div>
          {zip && (
            <div role="status" className="w-full">
              <div className="h-2 overflow-hidden rounded-sm bg-ink/10">
                <div className="h-full bg-iris transition-[width]" style={{ width: `${zip.total ? (zip.done / zip.total) * 100 : 0}%` }} />
              </div>
              <p className="mt-2 text-sm text-mist">
                {zip.total ? `${zip.done} / ${zip.total} fichiers` : "Préparation…"} · Garde cette page ouverte.
              </p>
            </div>
          )}
        </div>

        {error && <p role="alert" className="mt-4 font-semibold text-[#b3260c]">{error}</p>}

        {photos && (
          <div className="mt-8 empty:hidden [&>section]:mb-0">
            <KeepLink album={album} slug={slug} name={name} onCopied={(ok) => push(ok ? "Lien privé copié. Mets-le de côté." : "Copie impossible. Copie l'adresse de cette page.")} />
          </div>
        )}

        <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1fr_320px]">
          <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:order-2">
            {expiresAt && plan.name && (
              <section className={card}>
                <h2 className="font-display text-3xl">Formule {plan.name}</h2>
                <p className="mt-1 text-sm leading-relaxed text-mist">
                  {photos && <><strong className="text-ink">{photos.length}{Number.isFinite(plan.maxFiles) && ` / ${plan.maxFiles}`}</strong> fichier{photos.length > 1 ? "s" : ""}. </>}
                  Tout sera supprimé le <strong className="text-ink">{new Date(expiresAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" })}</strong> : télécharge tes souvenirs avant.
                </p>
                {!plan.originals && <p className="mt-2 text-sm text-mist">Le zip contient les photos en taille réduite.</p>}
              </section>
            )}
            {album && (
              <section className={`${card} flex flex-col gap-4`}>
                <div>
                  <h2 className="font-display text-3xl">Partage ton album</h2>
                  <p className="mt-1 text-sm leading-relaxed text-mist">Ceux qui ont ce lien regardent et téléchargent. Ils ne peuvent rien ajouter.</p>
                </div>
                <button className="btn btn-primary w-full" onClick={() => copy(`${location.origin}/e/${slug}/album`, "Lien de l'album copié.")}>
                  Copier le lien de l&apos;album
                </button>
              </section>
            )}
            {!album && closed !== null && (
              <section className={`${card} flex flex-col gap-3`}>
                <div>
                  <h2 className="flex items-center gap-2.5 font-display text-3xl">
                    <span aria-hidden className={`h-2.5 w-2.5 rounded-[50%] ${closed ? "bg-mist/50" : "bg-flash"}`} />
                    {closed ? "Envois fermés" : "Envois ouverts"}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-mist">
                    {closed ? "Plus aucune photo n'est acceptée. L'album et le mur restent visibles." : "Tes invités peuvent ajouter des photos."}
                  </p>
                </div>
                <button className="btn btn-secondary w-full" onClick={toggleClosed}>
                  {closed ? "Rouvrir les envois" : "Fermer les envois"}
                </button>
              </section>
            )}
            {!album && (
            <section className={`${card} flex flex-col items-center gap-4 text-center`}>
              <div>
                <h2 className="font-display text-3xl">Invite tes proches</h2>
                <p className="mt-1 text-sm text-mist">Ils scannent, ils envoient. Rien à installer.</p>
              </div>
              <Qr path={`/e/${slug}`} className="skeleton aspect-square w-full max-w-[220px] rounded-control border border-ink/10 bg-white" />
              <button className="btn btn-primary w-full" onClick={() => copy(`${location.origin}/e/${slug}`, "Lien invité copié.")}>
                Copier le lien invité
              </button>
              <button className="btn btn-secondary w-full" onClick={() => copy(`${location.origin}/e/${slug}/album`, "Lien de l'album copié.")}>
                Copier le lien de l&apos;album
              </button>
              <button onClick={downloadQr} className="min-h-9 text-sm font-semibold">
                <span className="link-line link-rest">Télécharger le QR code à imprimer</span>
              </button>
            </section>
            )}

            <section className="on-dark flex flex-col items-start gap-3 rounded-card bg-night p-5 text-paper">
              <h2 className="font-display text-3xl">Ton lien privé</h2>
              <p className="text-sm leading-relaxed text-paper/75">
                Sans compte, c&apos;est ta seule clé pour gérer {album ? "l'album" : "l'événement"}. Garde-le pour toi et mets-le de côté.
              </p>
              <p className="text-xs font-semibold text-paper/60">{LINK_WARNING}</p>
              <button className="btn btn-secondary mt-1 text-sm" onClick={() => copy(location.href, "Lien privé copié. Mets-le de côté.")}>
                Copier mon lien privé
              </button>
            </section>
          </aside>

          <div className="min-w-0 lg:order-1">
            {uploads.items.length > 0 && (
              <div className={`${card} mb-6 [&>div]:border-t-0 [&>div]:pt-0`}>
                <UploadList items={uploads.items} onRetry={uploads.retry} />
              </div>
            )}
            <PhotoGallery
              photos={photos} busy={busy} onToggle={toggle}
              empty={
                <div className="rounded-card border border-dashed border-ink/25 px-6 py-16 text-center">
                  <p className="font-display text-3xl">{album ? "Ton album est vide." : "La première photo se fait attendre."}</p>
                  <p className="mx-auto mt-2 max-w-sm text-mist">{album ? "Ajoute tes photos et vidéos (ou glisse-les sur la page), puis envoie le lien à qui tu veux." : "Montre le QR code à tes invités : leurs photos arriveront ici toutes seules."}</p>
                </div>
              }
            />
          </div>
        </div>

        <hr className="mb-10 mt-16 border-ink/10" />
        <section aria-labelledby="danger" className="flex flex-col gap-4 rounded-card border-2 border-[#b3260c]/35 bg-[#b3260c]/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between lg:p-6">
          <div>
            <h2 id="danger" className="font-display text-3xl text-[#b3260c]">Zone dangereuse</h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed">
              Supprimer efface {album ? "l'album" : "l'événement"}, ses liens et toutes les photos. C&apos;est définitif : télécharge-les avant si tu veux les garder.
            </p>
          </div>
          <div className="shrink-0 p-1.5">
            <DeleteDialog album={album} name={name} content={photos?.length ? countMedia(photos) : ""} onDownload={shown ? download : undefined} onDelete={remove} />
          </div>
        </section>
      </main>

      {dragging && <DropVeil />}
      <Toasts {...list} />
    </div>
  );
}
