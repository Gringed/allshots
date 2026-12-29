"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePhotos } from "@/lib/client";
import { APP_NAME } from "@/lib/config";
import { useUploads } from "@/lib/upload";
import { Logo } from "./logo";
import { Thumb } from "./photo-viewer";
import { Toasts, useToasts } from "./toasts";
import { UploadList } from "./upload-list";

export function Guest({ slug, name, closed: initial }: { slug: string; name: string; closed: boolean }) {
  const { photos, closed: live, error, refresh } = usePhotos(slug, { every: 20_000 });
  const closed = live ?? initial;
  const [guest, setGuest] = useState("");
  const [dragging, setDragging] = useState(false);
  const { push, list } = useToasts();
  const library = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const uploads = useUploads(slug, { guest, push, onDone: refresh });
  const { items, sending, retry } = uploads;

  useEffect(() => {
    try { setGuest(localStorage.getItem("guest") ?? ""); } catch {}
  }, []);

  function send(all: File[]) {
    if (closed) return push("Les envois sont fermés.");
    uploads.send(all);
  }

  // Les champs acceptent « image/* » : avec une liste de formats, Android ne propose pas la galerie.
  function pick(ev: React.ChangeEvent<HTMLInputElement>) {
    const all = [...(ev.target.files ?? [])];
    ev.target.value = "";
    send(all);
  }

  // Sur ordinateur, on peut aussi glisser les photos n'importe où sur la page.
  function drop(ev: React.DragEvent) {
    if (!ev.dataTransfer.types.includes("Files")) return;
    ev.preventDefault();
    setDragging(false);
    if (sending) push("Attends la fin de l'envoi en cours.");
    else send([...ev.dataTransfer.files]);
  }

  const total = photos?.length ?? 0;
  const latest = photos?.slice(0, 4) ?? [];

  return (
    <div
      onDragOver={(e) => { if (!closed && e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDragging(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false); }}
      onDrop={drop}
      className="mx-auto flex min-h-dvh max-w-xl flex-col px-4 pb-10 pt-3 lg:max-w-5xl lg:px-8 lg:pt-6"
    >
      <header className="flex justify-center lg:justify-start">
        <Logo className="text-[2.5rem]!" />
      </header>

      {/* Grand écran : l'envoi à gauche, les explications à droite. */}
      <main className="flex flex-1 flex-col lg:mt-10 lg:grid lg:grid-cols-[400px_1fr] lg:items-start lg:gap-14">
        <div className="flex flex-col">
        <div className="rise mt-7 text-center lg:mt-0 lg:text-left">
          <p className="text-sm font-semibold text-iris">{closed ? "Les photos de" : "Partage tes photos de"}</p>
          <h1 className="mt-1 text-balance break-words font-display text-5xl leading-[0.95]">{name}</h1>
        </div>

        {closed ? (
          <section className="rise mt-7 rounded-card border border-ink/10 bg-cream p-6 text-center">
            <h2 className="font-display text-3xl">Les envois sont fermés.</h2>
            <p className="mt-2 text-sm leading-relaxed text-mist">Merci pour les photos ! L&apos;album reste là pour les revoir.</p>
          </section>
        ) : (
        <section aria-label="Envoyer des photos" className="rise mt-7 flex flex-col gap-4 rounded-card border border-ink/10 bg-cream p-5 shadow-[0_20px_50px_-30px_rgb(28_19_48/0.35)]">
          <label className="flex flex-col gap-2 text-sm font-semibold">
            <span>Ton prénom <span className="font-normal text-mist">(facultatif)</span></span>
            <input
              value={guest} maxLength={30} autoComplete="given-name" enterKeyHint="done" placeholder="Pour signer tes photos"
              onChange={(e) => {
                setGuest(e.target.value);
                try { localStorage.setItem("guest", e.target.value); } catch {}
              }}
              className="rounded-control border border-ink/15 bg-paper px-4 py-3.5 text-base font-medium placeholder:font-normal placeholder:text-mist/70 focus:border-iris"
            />
          </label>

          <input ref={library} type="file" multiple accept="image/*" onChange={pick} className="hidden" aria-label="Choisir des photos" />
          <input ref={camera} type="file" accept="image/*" capture="environment" onChange={pick} className="hidden" aria-label="Prendre une photo" />

          <div className="flex flex-col gap-4 p-1.5">
            <button className="btn btn-primary py-4 text-lg" disabled={sending} onClick={() => library.current?.click()}>
              <span aria-hidden className="aperture" />
              {sending ? "Envoi en cours…" : "Ajouter mes photos"}
            </button>
            {/* La prise de vue directe n'a de sens qu'avec un écran tactile. */}
            <button className="btn btn-secondary hidden pointer-coarse:inline-flex" disabled={sending} onClick={() => camera.current?.click()}>
              Prendre une photo maintenant
            </button>
          </div>
          <p className="-mt-2 hidden text-center text-sm text-mist pointer-fine:lg:block">ou glisse-les sur la page</p>

          {items.length > 0 && <UploadList items={items} onRetry={retry} />}
        </section>
        )}

        <p className="mx-auto mt-4 max-w-sm text-center text-xs leading-relaxed text-mist">
          Une photo à retirer ? Demande à l&apos;organisateur, il peut la masquer.
        </p>

        </div>

        <div className="mt-10 flex flex-col gap-4 lg:mt-0">
          {!closed && (
          <section className="on-dark rounded-card bg-night p-5 text-paper">
            <h2 className="font-display text-3xl">Sur le grand écran</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-paper/75">
              Ta photo s&apos;affiche en direct, quelques secondes après l&apos;envoi, avec ton prénom si tu l&apos;as mis. Lève les yeux !
            </p>
          </section>
          )}

          <section className="rounded-card border border-ink/10 bg-cream p-5">
            <h2 className="font-display text-3xl">L&apos;album</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-mist">
              Toutes les photos de tout le monde, à revoir et à enregistrer quand tu veux. Toute personne qui a le lien peut les voir.
            </p>
            {latest.length > 0 && (
              <div aria-hidden className="mt-4 grid grid-cols-4 gap-1.5">
                {latest.map((p) => (
                  <span key={p.id} className="overflow-hidden rounded-control"><Thumb pic={p} /></span>
                ))}
              </div>
            )}
            <div className="mt-4 p-1.5">
              <Link href={`/e/${slug}/album`} className="btn btn-secondary w-full">
                Voir l&apos;album{total > 0 && ` (${total} photo${total > 1 ? "s" : ""})`}
              </Link>
            </div>
          </section>
          {error && <p role="alert" className="font-semibold text-[#b3260c]">{error}</p>}
        </div>
      </main>

      <footer className="pt-12 text-center text-sm text-mist">
        Tu organises un événement ? <Link href="/" className="link-line link-rest font-bold text-ink">Fais pareil avec {APP_NAME}</Link>
      </footer>

      {dragging && (
        <div aria-hidden className="pointer-events-none fixed inset-3 z-30 grid place-items-center rounded-card border-2 border-dashed border-iris bg-paper/90">
          <p className="font-display text-5xl">Lâche tes photos ici.</p>
        </div>
      )}
      <Toasts {...list} />
    </div>
  );
}
