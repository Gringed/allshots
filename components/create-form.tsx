"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { remember } from "@/lib/my-events";

export function CreateForm({ needsCode }: { needsCode: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [album, setAlbum] = useState(false);

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: f.get("name"), code: f.get("code"), album }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      remember({ slug: d.slug, name: String(f.get("name")).trim(), key: d.key, album });
      router.push(`/admin/${d.slug}#${d.key}`);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Création impossible. Réessaie.");
      setBusy(false);
    }
  }
  const field =
    "w-full min-w-0 rounded-control border border-ink/15 bg-paper px-4 py-3.5 text-base placeholder:text-mist/70 focus:border-iris";
  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-card border border-ink/10 bg-cream p-4 shadow-[0_20px_50px_-30px_rgb(28_19_48/0.35)] sm:p-5">
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="sr-only">Que veux-tu créer ?</legend>
        {[
          { value: false, title: "Événement", text: "Tout le monde ajoute ses photos." },
          { value: true, title: "Album", text: "Toi seul ajoutes, les autres regardent." },
        ].map((o) => (
          <label
            key={o.title}
            className={`flex cursor-pointer flex-col gap-1 rounded-control border p-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-iris ${album === o.value ? "border-iris bg-lilac/25" : "border-ink/15 bg-paper hover:border-ink/40"}`}
          >
            <input type="radio" name="kind" className="sr-only" checked={album === o.value} onChange={() => setAlbum(o.value)} />
            <span className="font-display text-2xl leading-none">{o.title}</span>
            <span className="text-xs leading-snug text-mist">{o.text}</span>
          </label>
        ))}
      </fieldset>
      <label className="flex flex-col gap-2 text-sm font-semibold">
        {album ? "Le nom de ton album" : "Le nom de ton événement"}
        <input name="name" required maxLength={60} autoComplete="off" enterKeyHint="go" placeholder={album ? "Notre voyage au Japon" : "Les 30 ans de Léo"} className={field} />
      </label>
      {needsCode && (
        <label className="flex flex-col gap-2 text-sm font-semibold">
          Code de création
          <input name="code" type="text" autoComplete="off" autoCapitalize="none" required className={field} />
        </label>
      )}
      {error && <p role="alert" className="text-sm font-semibold text-[#b3260c]">{error}</p>}
      <button disabled={busy} className="btn btn-primary m-1.5 py-4">
        <span aria-hidden className="aperture" />
        {busy ? "Création…" : album ? "Créer mon album" : "Créer mon événement"}
      </button>
    </form>
  );
}
