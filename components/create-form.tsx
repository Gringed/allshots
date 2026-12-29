"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function CreateForm({ needsCode }: { needsCode: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: f.get("name"), code: f.get("code") }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      router.push(`/admin/${d.slug}#${d.key}`);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Création impossible. Réessaie.");
      setBusy(false);
    }
  }
  const field = "w-full rounded-xl border-2 border-ink bg-white px-4 py-3 text-lg";
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 font-semibold">
        Nom de la soirée
        <input name="name" required maxLength={60} placeholder="Nouvel An chez Léo" className={field} />
      </label>
      {needsCode && (
        <label className="flex flex-col gap-1.5 font-semibold">
          Code de création
          <input name="code" type="text" autoComplete="off" required className={field} />
        </label>
      )}
      {error && <p role="alert" className="font-semibold text-[#b3260c]">{error}</p>}
      <button disabled={busy} className="rounded-xl bg-ink px-6 py-4 text-lg font-bold text-paper disabled:opacity-60">
        {busy ? "Création…" : "Créer ma soirée"}
      </button>
    </form>
  );
}
