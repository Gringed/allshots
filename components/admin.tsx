"use client";
import { downloadZip } from "client-zip";
import { useEffect, useState } from "react";
import { usePhotos, type Pic } from "@/lib/client";
import { Qr } from "./qr";

export function Admin({ slug, name }: { slug: string; name: string }) {
  // La clé est dans l'adresse après le #, donc elle n'est jamais envoyée dans les journaux du serveur.
  const [key, setKey] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [zip, setZip] = useState("");
  const [note, setNote] = useState("");
  useEffect(() => { setKey(location.hash.slice(1) || null); setReady(true); }, []);
  const { photos, error, refresh } = usePhotos(slug, { every: 8000, adminKey: key });

  const api = `/api/events/${slug}`;
  const auth = { "x-admin-key": key ?? "", "Content-Type": "application/json" };

  async function toggle(p: Pic) {
    setNote("");
    const r = await fetch(`${api}/photos`, {
      method: "PATCH", headers: auth, body: JSON.stringify({ id: p.id, hidden: !p.hidden }),
    }).catch(() => null);
    if (!r?.ok) setNote("La photo n'a pas pu être modifiée. Réessaie.");
    refresh();
  }

  async function download() {
    setNote("");
    setZip("Préparation…");
    try {
      const r = await fetch(`${api}/photos?originals=1`, { headers: auth });
      if (!r.ok) throw new Error();
      const list = ((await r.json()).photos as Pic[]).filter((p) => !p.hidden).reverse();
      let n = 0;
      async function* files() {
        for (const p of list) {
          const res = await fetch(p.url);
          if (!res.ok) throw new Error();
          setZip(`${++n} / ${list.length}`);
          const who = (p.guest ?? "invite").normalize("NFD").replace(/[^a-zA-Z0-9]+/g, "") || "invite";
          yield { name: `${String(n).padStart(4, "0")}-${who}.${p.ext}`, lastModified: new Date(p.at), input: res };
        }
      }
      const blob = await downloadZip(files()).blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${name.normalize("NFD").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "") || "photos"}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    } catch {
      setNote("Le téléchargement a échoué. Réessaie avec une bonne connexion.");
    }
    setZip("");
  }

  async function remove() {
    if (!confirm(`Supprimer « ${name} » et toutes ses photos ? C'est définitif.`)) return;
    const r = await fetch(api, { method: "DELETE", headers: auth }).catch(() => null);
    if (r?.ok) location.href = "/";
    else setNote("La suppression a échoué. Réessaie.");
  }

  async function copy(text: string, ok: string) {
    try { await navigator.clipboard.writeText(text); setNote(ok); }
    catch { setNote(text); }
  }

  if (!ready) return null;
  if (!key || error === "Lien organisateur invalide.")
    return <main className="mx-auto max-w-xl px-5 py-16 text-lg">Ce lien organisateur est incomplet. Reprends le lien d&apos;origine en entier.</main>;

  const btn = "rounded-xl border-2 border-ink px-4 py-3 text-center font-bold disabled:opacity-60";
  const shown = photos?.filter((p) => !p.hidden).length ?? 0;
  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <h1 className="break-words text-4xl font-extrabold tracking-tight sm:text-5xl">{name}</h1>
      <div className="mt-8 grid gap-8 md:grid-cols-[280px_1fr]">
        <Qr path={`/e/${slug}`} className="aspect-square w-full max-w-[280px] rounded-2xl border-2 border-ink bg-white" />
        <div className="flex flex-col items-start gap-4">
          <p className="rounded-xl bg-lilac px-4 py-3">
            <strong>Garde ce lien organisateur.</strong> Il n&apos;y a pas de compte : sans lui, tu ne peux
            plus gérer la soirée ni récupérer les originaux. Ne le donne pas aux invités.
          </p>
          <div className="flex flex-wrap gap-3">
            <button className={btn} onClick={() => copy(location.href, "Lien organisateur copié.")}>Copier mon lien organisateur</button>
            <button className={btn} onClick={() => copy(`${location.origin}/e/${slug}`, "Lien invité copié.")}>Copier le lien invité</button>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={`/e/${slug}/wall`} target="_blank" rel="noreferrer" className={`${btn} bg-ink text-paper`}>Ouvrir le mur</a>
            <button className={btn} disabled={Boolean(zip) || !shown} onClick={download}>
              {zip ? `Téléchargement ${zip}` : "Télécharger les photos"}
            </button>
          </div>
          <p role="status" className="min-h-6 break-all font-semibold">{note}</p>
        </div>
      </div>

      <h2 className="mt-10 text-2xl font-bold">{shown} photo{shown > 1 ? "s" : ""}</h2>
      {error && <p role="alert" className="mt-2 font-semibold text-[#b3260c]">{error}</p>}
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {photos?.map((p) => (
          <li key={p.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} loading="lazy" alt={p.guest ? `Photo de ${p.guest}` : "Photo sans prénom"}
              className={`aspect-square w-full rounded-xl object-cover ${p.hidden ? "opacity-25" : ""}`} />
            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="truncate text-sm">{p.guest ?? "Sans prénom"}</span>
              <button onClick={() => toggle(p)} className="py-2 text-sm font-bold underline">
                {p.hidden ? "Réafficher" : "Masquer"}
              </button>
            </div>
          </li>
        ))}
      </ul>
      <button onClick={remove} className="mt-14 py-2 font-semibold text-[#b3260c] underline">
        Supprimer la soirée et toutes les photos
      </button>
    </main>
  );
}
