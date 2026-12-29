"use client";
import { useEffect, useRef, useState } from "react";
import { usePhotos, type Pic } from "@/lib/client";
import { Qr } from "./qr";

// Grille de 6 colonnes sur 4 lignes : [colonne, ligne, largeur, hauteur]. La première case est la plus grande.
type Tile = [number, number, number, number];
const LAYOUTS: Tile[][] = [
  [[1, 1, 6, 4]],
  [[1, 1, 3, 4], [4, 1, 3, 4]],
  [[1, 1, 4, 4], [5, 1, 2, 2], [5, 3, 2, 2]],
  [[1, 1, 3, 4], [4, 1, 2, 2], [6, 1, 1, 2], [4, 3, 1, 2], [5, 3, 2, 2]],
  [[1, 1, 3, 3], [4, 1, 2, 2], [6, 1, 1, 2], [4, 3, 1, 2], [5, 3, 2, 2], [1, 4, 2, 1], [3, 4, 1, 1]],
];
const EVERY = 5000;

/** Décide quelles photos occupent les cases. Une nouvelle photo prend toujours la grande. */
function next(shown: string[], pool: Pic[], seen: Set<string>, tick: boolean): string[] {
  const ids = pool.map((p) => p.id);
  const size = [...LAYOUTS].reverse().find((l) => l.length <= ids.length)?.length ?? 0;
  let s = shown.filter((id) => ids.includes(id));
  const fresh = ids.filter((id) => !seen.has(id));
  if (fresh.length && (tick || !s.length)) {
    const id = fresh[fresh.length - 1]; // la plus ancienne des nouvelles, pour respecter l'ordre
    seen.add(id);
    s = [id, ...s.filter((x) => x !== id)];
  }
  s = s.slice(0, size);
  for (const id of ids) {
    if (s.length >= size) break;
    if (!s.includes(id)) { s.push(id); seen.add(id); }
  }
  if (tick && !fresh.length) {
    const rest = ids.filter((id) => !s.includes(id));
    if (rest.length) s[Math.floor(Math.random() * s.length)] = rest[Math.floor(Math.random() * rest.length)];
  }
  return s;
}

export function Wall({ slug, name }: { slug: string; name: string }) {
  const { photos, error } = usePhotos(slug, { every: 4000, limit: 200 });
  const [shown, setShown] = useState<string[]>([]);
  const pool = useRef<Pic[]>([]);
  const current = useRef<string[]>([]);
  const seen = useRef(new Set<string>());
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!photos) return;
    const first = !pool.current.length && !current.current.length;
    pool.current = photos;
    if (first) photos.forEach((p) => seen.current.add(p.id));
    current.current = next(current.current, photos, seen.current, false);
    setShown(current.current);
  }, [photos]);

  useEffect(() => {
    const t = setInterval(() => {
      current.current = next(current.current, pool.current, seen.current, true);
      setShown(current.current);
    }, EVERY);
    return () => clearInterval(t);
  }, []);

  async function start() {
    setStarted(true);
    try { await document.documentElement.requestFullscreen(); } catch {}
    try { await navigator.wakeLock?.request("screen"); } catch {}
  }

  const byId = new Map(photos?.map((p) => [p.id, p]));
  const visible = shown.flatMap((id) => byId.get(id) ?? []);
  const layout = [...LAYOUTS].reverse().find((l) => l.length <= visible.length) ?? [];

  return (
    <main className="fixed inset-0 grid grid-cols-[minmax(180px,22vw)_1fr] gap-[1.2vw] bg-ink p-[1.2vw] text-paper">
      <aside className="flex min-h-0 flex-col justify-between gap-4">
        <h1 className="line-clamp-5 break-words text-[clamp(1.4rem,3vw,4rem)] font-extrabold leading-[1.02] tracking-tight">{name}</h1>
        <div>
          <p className="mb-3 text-[clamp(1rem,1.7vw,2.2rem)] font-bold leading-tight">Scanne et envoie tes photos</p>
          <Qr path={`/e/${slug}`} className="aspect-square w-full rounded-2xl bg-white" />
          {error && <p className="mt-3 text-sm">{error}</p>}
          {!started && (
            <button onClick={start} className="mt-3 rounded-lg border border-paper/60 px-3 py-1.5 text-sm font-semibold">
              Plein écran
            </button>
          )}
        </div>
      </aside>
      <section className="grid min-h-0 grid-cols-6 grid-rows-4 gap-[0.7vw]" aria-label="Photos de la soirée">
        {layout.map(([c, r, w, h], i) => {
          const p = visible[i];
          return (
            <figure key={i} style={{ gridArea: `${r} / ${c} / span ${h} / span ${w}` }}
              className="relative min-h-0 overflow-hidden rounded-[1.2vw] bg-paper/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img key={p.id} src={p.url} alt="" className="pop absolute inset-0 h-full w-full object-cover object-[50%_35%]" />
              {i === 0 && p.guest && (
                <figcaption className="absolute bottom-[1vw] left-[1vw] max-w-[90%] truncate rounded-full bg-lilac px-[1.2vw] py-[0.4vw] text-[clamp(0.9rem,1.5vw,2rem)] font-bold text-ink">
                  {p.guest}
                </figcaption>
              )}
            </figure>
          );
        })}
        {photos?.length === 0 && (
          <p className="col-span-6 row-span-4 flex items-center justify-center rounded-[1.2vw] border-2 border-dashed border-lilac/60 p-8 text-center text-[clamp(1.5rem,4vw,5rem)] font-extrabold leading-tight">
            La première photo, c&apos;est pour qui ?
          </p>
        )}
      </section>
    </main>
  );
}
