"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { copyText, usePhotos, type Pic } from "@/lib/client";
import { MAX_TILES, mosaic } from "@/lib/mosaic";
import { useShapes } from "@/lib/use-shapes";
import { Logo } from "./logo";
import { Qr } from "./qr";
import { Spotlight, Tile } from "./wall-parts";
import { countMedia } from "@/lib/count";

const SWAP_MS = 7000; // rotation des photos déjà vues
const SPOT_MS = 6500; // mise en avant d'une nouvelle photo
const RUSH_MS = 3500; // quand plusieurs attendent leur tour
const QUEUE_MAX = 8;

/** Garde les photos en place et complète les cases libres, les plus récentes d'abord. */
function fill(shown: string[], ids: string[]) {
  const size = Math.min(MAX_TILES, ids.length);
  const kept = shown.filter((id) => ids.includes(id)).slice(0, size);
  return [...kept, ...ids.filter((id) => !kept.includes(id))].slice(0, size);
}

export function Wall({ slug, name, closed: initial }: { slug: string; name: string; closed: boolean }) {
  const { photos, closed: live, error } = usePhotos(slug, { every: 8000, limit: 200 });
  const closed = live ?? initial;
  const [shown, setShown] = useState<string[]>([]);
  const [queue, setQueue] = useState<string[]>([]);
  const [spot, setSpot] = useState<{ id: string; ms: number } | null>(null);
  const [active, setActive] = useState(true); // la souris vient de bouger
  const [full, setFull] = useState(false);
  const [copied, setCopied] = useState<boolean | null>(null); // résultat de la dernière copie
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const [version, setVersion] = useState(0); // change quand une photo arrive ou disparaît
  const boxesRef = useRef<{ w: number; h: number }[]>([]);
  const [extra, setExtra] = useState(12); // nombre de photos dont on connaît la forme
  const section = useRef<HTMLElement>(null);
  const seen = useRef(new Set<string>());
  const since = useRef<string | null>(null);

  const byId = new Map(photos?.map((p) => [p.id, p]));
  // Les photos en attente restent hors de la mosaïque : leur arrivée doit être une surprise.
  const pool = (photos ?? []).map((p) => p.id).filter((id) => !queue.includes(id) && id !== spot?.id);
  const poolKey = pool.join();

  // Repère les arrivées.
  useEffect(() => {
    if (!photos) return;
    if (since.current === null) {
      // Ce qui est déjà là à l'ouverture n'est pas annoncé. Marge de 10 min pour les envois en cours.
      const newest = photos[0] ? Date.parse(photos[0].at) : Date.now();
      since.current = new Date(newest - 600_000).toISOString();
      photos.forEach((p) => seen.current.add(p.id));
      return;
    }
    const fresh = photos.filter((p) => !seen.current.has(p.id));
    fresh.forEach((p) => seen.current.add(p.id));
    const news = fresh.filter((p) => Date.parse(p.at) >= Date.parse(since.current!)).map((p) => p.id).reverse();
    if (news.length) setQueue((q) => [...q, ...news].slice(-QUEUE_MAX));
  }, [photos]);

  // Passe à la photo suivante de la file.
  useEffect(() => {
    if (spot || !queue.length) return;
    setSpot({ id: queue[0], ms: queue.length > 2 ? RUSH_MS : SPOT_MS });
    setQueue((q) => q.slice(1));
  }, [spot, queue]);

  // Après la mise en avant, la photo prend la grande case.
  useEffect(() => {
    if (!spot) return;
    const t = setTimeout(() => {
      setShown((s) => [spot.id, ...s.filter((id) => id !== spot.id)]);
      setSpot(null);
    }, spot.ms);
    return () => clearTimeout(t);
  }, [spot]);

  useEffect(() => {
    setShown((s) => fill(s, poolKey ? poolKey.split(",") : []));
    setVersion((v) => v + 1);
  }, [poolKey]);

  // Les formes à connaître : ce qui est affiché ou va l'être, puis le reste petit à petit.
  const wanted = [...shown, spot?.id, ...queue, ...pool.slice(0, extra)].flatMap((id) => (id && byId.get(id)) || []);
  const shapes = useShapes(wanted);

  const latest = useRef({ pool, shapes });
  latest.current = { pool, shapes };
  useEffect(() => {
    const t = setInterval(() => {
      setExtra((n) => n + 1);
      setShown((s) => {
        const { pool, shapes } = latest.current;
        const rest = pool.filter((id) => !s.includes(id) && shapes.has(id));
        if (!rest.length || s.length < 2) return s;
        // Les cases ne bougent pas : on n'y fait entrer qu'une photo de la même forme.
        // Jamais la première : la dernière arrivée y reste jusqu'à la suivante.
        const options = s.flatMap((_, slot) => {
          const box = boxesRef.current[slot];
          if (!slot || !box) return [];
          return rest.filter((id) => Math.abs(Math.log(shapes.get(id)!.ratio / (box.w / box.h))) < 0.04).map((id) => ({ slot, id }));
        });
        if (!options.length) return s;
        const slots = [...new Set(options.map((o) => o.slot))];
        const slot = slots[Math.floor(Math.random() * slots.length)];
        const fits = options.filter((o) => o.slot === slot);
        const next = [...s];
        next[slot] = fits[Math.floor(Math.random() * fits.length)].id;
        return next;
      });
    }, SWAP_MS);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const watch = new ResizeObserver(([e]) => setStage({ w: e.contentRect.width, h: e.contentRect.height }));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  // Écran : garder allumé, cacher la souris et les boutons quand personne ne touche à rien.
  useEffect(() => {
    let idle: ReturnType<typeof setTimeout>;
    const wake = () => {
      setActive(true);
      clearTimeout(idle);
      idle = setTimeout(() => setActive(false), 3000);
    };
    const awake = () => { if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").catch(() => {}); };
    const onFull = () => setFull(Boolean(document.fullscreenElement));
    wake();
    awake();
    window.addEventListener("pointermove", wake);
    window.addEventListener("pointerdown", wake);
    document.addEventListener("visibilitychange", awake);
    document.addEventListener("fullscreenchange", onFull);
    return () => {
      clearTimeout(idle);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
      document.removeEventListener("visibilitychange", awake);
      document.removeEventListener("fullscreenchange", onFull);
    };
  }, [slug]);

  useEffect(() => {
    if (copied === null) return;
    const t = setTimeout(() => setCopied(null), 2500);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => setCopied(await copyText(`${location.origin}/e/${slug}`));

  const start = useCallback(async () => {
    try { await document.documentElement.requestFullscreen(); } catch {}
    try { await navigator.wakeLock?.request("screen"); } catch {}
  }, []);

  const visible: Pic[] = shown.flatMap((id) => (shapes.has(id) && byId.get(id)) || []);
  // Recalculée seulement à l'arrivée ou au retrait d'une photo (ou si l'écran change de taille) :
  // la rotation, elle, ne déplace rien. `visible.length` couvre le premier chargement, photo par photo.
  const boxes = useMemo(
    () => mosaic(visible.map((p) => shapes.get(p.id)!), stage.w, stage.h),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [version, visible.length, stage.w, stage.h],
  );
  boxesRef.current = boxes;
  const spotlit = spot ? byId.get(spot.id) : undefined;
  const total = photos?.length ?? 0;
  const ambient = visible[0];
  const empty = photos !== null && !total;

  return (
    <main className={`on-dark fixed inset-0 overflow-hidden bg-night text-paper ${active ? "" : "cursor-none"}`}>
      {/* La photo principale, très floutée, colore toute la pièce. */}
      {ambient && (
        <div key={ambient.id} aria-hidden className="wall-fade absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ambient.url} alt="" className="h-full w-full scale-125 object-cover opacity-35 blur-3xl" />
        </div>
      )}

      <div className="relative grid h-full grid-cols-[minmax(200px,19.5vw)_1fr] gap-[1.4vw] p-[1.4vw] portrait:grid-cols-1 portrait:grid-rows-[1fr_auto]">
        <aside className="flex min-h-0 flex-col justify-between gap-[2vh] portrait:order-2 portrait:flex-row portrait:items-end">
          <div className="min-w-0">
            <Logo className="pointer-events-none text-[clamp(1.9rem,2.8vw,3.8rem)]!" />
            {/* Un filet sépare la marque du nom de l'événement. */}
            <div aria-hidden className="mt-[2.4vh] h-px w-full bg-gradient-to-r from-lilac/50 to-transparent" />
            <h1 className="mt-[2.4vh] line-clamp-4 text-balance break-words font-display text-[clamp(1.8rem,3.2vw,4.5rem)] leading-[0.95]">{name}</h1>
            {total > 0 && (
              <p className="mt-[2vh] inline-flex items-center gap-[0.7vw] rounded-control border border-paper/15 bg-paper/10 py-[0.9vh] pl-[0.8vw] pr-[1vw] text-[clamp(0.85rem,1.1vw,1.5rem)] backdrop-blur">
                <span aria-hidden className="relative flex h-[0.65em] w-[0.65em]">
                  {!closed && <span className="wall-live absolute inset-0 rounded-[50%] bg-flash" />}
                  <span className={`h-full w-full rounded-[50%] ${closed ? "bg-paper/40" : "bg-flash"}`} />
                </span>
                <span className="text-[0.75em] font-semibold uppercase tracking-[0.18em] text-paper/70">{closed ? "Terminé" : "En direct"}</span>
                <span aria-hidden className="h-[1.1em] w-px bg-paper/20" />
                <span className="whitespace-nowrap font-semibold tabular-nums">{total >= 200 ? "200+ photos" : countMedia(photos!)}</span>
              </p>
            )}
          </div>

          {closed && !empty && (
            <div className="portrait:shrink-0">
              <p className="font-display text-[clamp(1.6rem,2.6vw,3.5rem)] leading-none">
                Merci <em className="text-lilac">à tous.</em>
              </p>
              <p className="mt-1 text-[clamp(0.8rem,1vw,1.4rem)] text-paper/70">Les envois sont fermés.</p>
            </div>
          )}
          {!closed && !empty && (
            <div className="portrait:w-[34vw] portrait:shrink-0">
              <p className="font-display text-[clamp(1.4rem,2.2vw,3rem)] leading-none">
                Ta photo <em className="text-lilac">ici.</em>
              </p>
              <p className="mt-1 text-[clamp(0.8rem,1vw,1.4rem)] text-paper/70">
                Scanne ou{" "}
                <button onClick={copy} className="font-semibold text-lilac">
                  <span aria-live="polite" className="link-line link-rest">
                    {copied === null ? "copie le lien" : copied ? "lien copié ✓" : "copie impossible"}
                  </span>
                </button>{" "}
                et envoie.
              </p>
              <div className="wall-finder mx-auto mt-[calc(0.8vw+1.6vh)] mb-[0.8vw] w-[min(calc(100%-1.6vw),44vh)]">
                <Qr path={`/e/${slug}`} className="aspect-square w-full rounded-[1vw] bg-cream" />
              </div>
            </div>
          )}
        </aside>

        <section ref={section} className="relative min-h-0" aria-label="Photos de l'événement">
          {empty && closed ? (
            <div className="flex h-full items-center justify-center text-center">
              <h2 className="font-display text-[clamp(2.5rem,5vw,7rem)] leading-[0.95]">Les envois sont fermés.</h2>
            </div>
          ) : empty ? (
            // Personne n'a encore osé : le QR code prend toute la scène.
            <div className="rise flex h-full flex-col items-center justify-center gap-[4vh] text-center">
              <h2 className="text-balance font-display text-[clamp(2.5rem,5vw,7rem)] leading-[0.95]">
                La première photo, <em className="text-lilac">c&apos;est pour qui ?</em>
              </h2>
              <div className="wall-finder">
                <Qr path={`/e/${slug}`} className="aspect-square h-[38vh] rounded-[1vw] bg-cream" />
              </div>
              <p className="text-[clamp(1rem,1.8vw,2.4rem)] text-paper/75">Scanne, envoie, et regarde-la apparaître.</p>
            </div>
          ) : (
            <>
              {boxes.map((b, i) => {
                // Le cadre prend exactement la forme de la photo, marge entre voisines déduite :
                // ses coins arrondis tombent ainsi sur ceux de l'image.
                const gap = stage.w * 0.007;
                const ratio = shapes.get(visible[i]?.id)?.ratio ?? b.w / b.h;
                const w = Math.min(b.w - gap, (b.h - gap) * ratio);
                const h = w / ratio;
                return (
                  <figure
                    key={i}
                    className="absolute overflow-hidden rounded-[0.9vw] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ left: b.x + (b.w - w) / 2, top: b.y + (b.h - h) / 2, width: w, height: h }}
                  >
                    <Tile pic={visible[i]} big={i === 0} />
                  </figure>
                );
              })}
              {!boxes.length && <div className="skeleton absolute! inset-0 rounded-[1.2vw] opacity-20" />}
            </>
          )}
          {spotlit && <Spotlight key={spotlit.id} pic={spotlit} ms={spot!.ms} />}
        </section>
      </div>

      {error && <p role="alert" className="absolute left-1/2 top-3 -translate-x-1/2 rounded-control bg-ink px-4 py-2 text-sm">{error}</p>}
      {!full && (
        <button onClick={start} className={`btn btn-primary absolute right-[2vw] top-[2vw] z-20 text-sm transition-opacity ${active ? "" : "pointer-events-none opacity-0"}`}>
          <span aria-hidden className="aperture" />
          Plein écran
        </button>
      )}
    </main>
  );
}
