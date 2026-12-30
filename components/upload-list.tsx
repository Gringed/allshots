export type Upload = { id: number; file: File; url: string; state: "wait" | "sending" | "done" | "error" };

const SHOWN = 10;

/** L'avancement d'un envoi, photo par photo. */
export function UploadList({ items, onRetry }: { items: Upload[]; onRetry: () => void }) {
  const done = items.filter((u) => u.state === "done").length;
  const failed = items.filter((u) => u.state === "error").length;
  const busy = done + failed < items.length;
  // Seules les premières vignettes sont affichées : des dizaines de grandes photos satureraient un téléphone.
  const visible = [...items].sort((a, b) => Number(b.state === "error") - Number(a.state === "error")).slice(0, SHOWN);

  return (
    <div className="flex flex-col gap-3 border-t border-ink/10 pt-4">
      <p role="status" className="font-semibold">
        {busy
          ? `Envoi ${Math.min(done + failed + 1, items.length)} sur ${items.length}…`
          : failed
            ? `${failed} fichier${failed > 1 ? "s n'ont" : " n'a"} pas pu partir.`
            : done > 1 ? `${done} fichiers envoyés, merci !` : "C'est envoyé, merci !"}
      </p>
      <div className="h-1.5 overflow-hidden rounded-sm bg-ink/10">
        <div className="h-full bg-iris transition-[width] duration-500" style={{ width: `${((done + failed) / items.length) * 100}%` }} />
      </div>
      <ul className="grid grid-cols-5 gap-1.5">
        {visible.map((u) => (
          <li key={u.id} className="relative aspect-square overflow-hidden rounded-tag bg-ink/10">
            {u.file.type.startsWith("video/") ? (
              <video src={u.url} muted playsInline preload="metadata" className={`h-full w-full object-cover transition-opacity duration-500 ${u.state === "done" ? "" : "opacity-45"}`} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={u.url} alt="" className={`h-full w-full object-cover transition-opacity duration-500 ${u.state === "done" ? "" : "opacity-45"}`} />
            )}
            {u.state !== "wait" && (
              <span className={`absolute inset-0 m-auto grid h-6 w-6 place-items-center rounded-tag text-sm font-bold ${u.state === "error" ? "bg-[#b3260c] text-paper" : "bg-cream/95 text-iris"}`}>
                {u.state === "sending" ? <span className="h-3 w-3 animate-spin rounded-[50%] border-2 border-iris border-t-transparent" /> : u.state === "done" ? "✓" : "!"}
              </span>
            )}
          </li>
        ))}
      </ul>
      {items.length > SHOWN && <p className="text-sm text-mist">et {items.length - SHOWN} autres</p>}
      {busy && <p className="text-sm text-mist">Garde cette page ouverte pendant l&apos;envoi.</p>}
      {!busy && failed > 0 && <button onClick={onRetry} className="btn btn-secondary self-start text-sm">Réessayer</button>}
    </div>
  );
}
