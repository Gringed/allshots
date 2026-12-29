"use client";
import Link from "next/link";
import { forget, useMyEvents, type MyEvent } from "@/lib/my-events";

export function MyEventsLink() {
  const n = useMyEvents().length;
  if (!n) return null;
  return (
    <a href="#mes-soirees" className="btn text-sm">
      Mes événements
      <span className="grid h-6 min-w-6 place-items-center rounded-tag bg-lilac px-1.5 text-xs font-bold tabular-nums">{n}</span>
    </a>
  );
}

export function MyEvents() {
  const list = useMyEvents();
  if (!list.length) return null;

  function drop(e: MyEvent) {
    if (!confirm(`Retirer « ${e.name} » de la liste ? Sans ton lien organisateur, tu ne pourras plus le gérer.`)) return;
    forget(e.slug);
  }

  return (
    <section id="mes-soirees" className="mx-auto w-full max-w-6xl scroll-mt-8 px-5 pb-20 sm:px-8">
      <div className="border-t border-ink/10 pt-10">
        <h2 className="font-display text-4xl">Mes événements et albums</h2>
        <p className="mt-2 text-sm leading-relaxed text-mist">
          Gardés dans ce navigateur. Sur un autre appareil, rien n&apos;est perdu <strong className="text-ink">si tu as ton lien privé</strong> : ouvre-le, c&apos;est tout. Évite les appareils partagés.
        </p>
      </div>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((e) => (
          <li key={e.slug} className="flex flex-col gap-5 rounded-card border border-ink/10 bg-cream p-6">
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-iris">{e.album ? "Album" : "Événement"}</p>
              <h3 className="break-words text-xl font-bold leading-snug">{e.name}</h3>
            </div>
            <div className="mt-auto grid grid-cols-2 gap-x-4 gap-y-2 p-1">
              <Link href={`/admin/${e.slug}#${e.key}`} className="btn btn-primary text-sm">
                Gérer
              </Link>
              <a href={e.album ? `/e/${e.slug}/album` : `/e/${e.slug}/wall`} target="_blank" rel="noreferrer" className="btn btn-secondary text-sm">
                {e.album ? "Voir l'album" : "Ouvrir le mur"}
              </a>
              <button onClick={() => drop(e)} className="col-span-2 min-h-9 justify-self-end px-1 text-sm text-mist hover:text-ink">
                <span className="link-line">Retirer</span>
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
