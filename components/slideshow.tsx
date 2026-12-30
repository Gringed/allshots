"use client";
import { useEffect, useRef, useState } from "react";
import type { Pic } from "@/lib/client";
import { alt, who } from "./photo-viewer";

const MIN = 2;
const MAX = 30;
const STORE = "slideshow";
type Settings = { seconds: number; style: "prints" | "fade"; shuffle: boolean };
const DEFAULTS: Settings = { seconds: 5, style: "prints", shuffle: false };

// Nombre stable tiré de l'identifiant : l'inclinaison d'un tirage et l'ordre mélangé ne changent pas en route.
const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

function saved(): Settings {
  try {
    const s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORE) ?? "{}") };
    return { ...s, seconds: Math.min(MAX, Math.max(MIN, Number(s.seconds) || DEFAULTS.seconds)) };
  } catch {
    return DEFAULTS;
  }
}

/** Le diaporama plein écran : les photos défilent seules, de la plus ancienne à la plus récente.
 *  La barre de progression sert de minuterie : la mettre en pause met le diaporama en pause. */
export function Slideshow({ photos, onClose }: { photos: Pic[]; onClose: () => void }) {
  const [settings, setSettings] = useState(saved);
  const [current, setCurrent] = useState<string | null>(null);
  const [playing, setPlaying] = useState(true);
  const [ready, setReady] = useState<Set<string>>(new Set()); // images arrivées : le temps ne court pas avant
  const [active, setActive] = useState(true); // les commandes sont visibles
  const [seed] = useState(() => String(Math.random()));
  const dialog = useRef<HTMLDialogElement>(null);
  const idle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const clip = useRef<HTMLVideoElement>(null); // la vidéo au premier plan
  const bar = useRef<HTMLSpanElement>(null); // la barre de progression d'une vidéo
  const muted = useRef(false); // le choix du son suit d'une vidéo à l'autre
  const start = useRef<number | null>(null);
  const tapped = useRef(false); // au doigt : les commandes étaient déjà visibles quand on a touché

  const ordered = settings.shuffle
    ? [...photos].sort((a, b) => hash(seed + a.id) - hash(seed + b.id))
    : [...photos].reverse();
  const i = Math.max(0, ordered.findIndex((p) => p.id === current));
  const pic = ordered[i];
  const go = (step: number) => setCurrent(ordered[(i + step + ordered.length) % ordered.length]?.id ?? null);

  const change = (next: Partial<Settings>) => {
    const all = { ...settings, ...next };
    setCurrent(pic?.id ?? null);
    setSettings(all);
    try { localStorage.setItem(STORE, JSON.stringify(all)); } catch {}
  };

  function wake() {
    setActive(true);
    clearTimeout(idle.current);
    idle.current = setTimeout(() => setActive(false), 5000);
  }

  const onControls = (t: EventTarget) => t instanceof Element && !!t.closest("[data-controls], video");

  useEffect(() => {
    dialog.current?.showModal();
    dialog.current?.focus(); // pas de bouton encadré à l'ouverture, et la barre d'espace met en pause
    wake();
    let lock: WakeLockSentinel | undefined;
    navigator.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});
    return () => {
      clearTimeout(idle.current);
      lock?.release().catch(() => {});
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);

  // La suivante est chargée d'avance.
  const nextUrl = ordered[(i + 1) % ordered.length]?.url;
  useEffect(() => {
    if (nextUrl) new Image().src = nextUrl;
  }, [nextUrl]);

  // Lecture et pause suivent celles du diaporama. Si le navigateur refuse de démarrer avec le son, on le coupe.
  useEffect(() => {
    const v = clip.current;
    if (!v) return;
    if (!playing) return v.pause();
    if (v.ended) v.currentTime = 0;
    v.muted = muted.current;
    v.play().catch((e: DOMException) => {
      if (e.name !== "NotAllowedError") return;
      v.dataset.forced = "1"; // coupure imposée : ne pas la retenir comme un choix
      v.muted = true;
      v.play().catch(() => {});
    });
  }, [playing, pic?.id]);

  // La barre d'une vidéo suit la lecture image par image : « timeupdate » ne passe que quatre fois par seconde.
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      const v = clip.current;
      if (v && bar.current) bar.current.style.transform = `scaleX(${v.currentTime / v.duration || 0})`;
      frame = requestAnimationFrame(draw);
    };
    if (pic?.video) draw();
    return () => cancelAnimationFrame(frame);
  }, [pic?.id, pic?.video]);

  if (!pic) return null;
  const prints = settings.style === "prints";
  // Les tirages précédents restent en pile sous le dernier ; en fondu, un seul reste dessous.
  const pile = ordered.slice(Math.max(0, i - (prints ? 3 : 1)), i + 1);
  const mark = (id: string) => setReady((r) => (r.has(id) ? r : new Set(r).add(id)));
  const shown = active || !playing;
  const chip = (on: boolean) =>
    `min-h-10 rounded-control px-3 text-sm font-semibold transition-colors ${on ? "bg-paper text-ink" : "text-paper/70 hover:text-paper"}`;
  const round = "grid h-14 w-14 place-items-center rounded-control bg-paper/10 text-paper active:bg-paper/25 disabled:opacity-40 sm:h-11 sm:w-11 sm:bg-transparent sm:hover:bg-paper/10";
  const icon = (d: string) => (
    <svg viewBox="0 0 24 24" className="h-6 w-6 sm:h-5 sm:w-5" fill="currentColor" aria-hidden><path d={d} /></svg>
  );

  return (
    <dialog
      ref={dialog} tabIndex={-1} aria-label="Diaporama" onClose={onClose}
      onPointerMove={wake}
      onPointerDown={(e) => { tapped.current = e.pointerType === "touch" && shown && !onControls(e.target); wake(); }}
      // Toucher la photo quand les commandes sont là les range.
      onClick={(e) => { if (tapped.current && !onControls(e.target)) { clearTimeout(idle.current); setActive(false); } }}
      // Glisser le curseur de durée ne doit pas changer de photo.
      onTouchStart={(e) => { start.current = onControls(e.target) ? null : e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const dx = start.current === null ? 0 : e.changedTouches[0].clientX - start.current;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
      onKeyDown={(e) => {
        wake();
        if (e.target instanceof HTMLVideoElement) return; // les flèches et l'espace pilotent alors la vidéo
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === " " && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); setPlaying((p) => !p); }
      }}
      className={`on-dark viewer m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-hidden bg-night p-0 text-paper ${shown ? "" : "cursor-none"}`}
    >
      {pile.map((p) => {
        const top = p.id === pic.id;
        const tilt = prints && !p.video ? (hash(p.id) % 9) - 4 : 0; // une vidéo reste droite, pour ses commandes
        return (
          <div key={p.id} aria-hidden={!top} className={`absolute inset-0 grid place-items-center pb-44 pt-14 sm:pb-24 [@media(max-height:500px)]:py-2 ${prints ? "slide-drop" : "slide-fade"}`}>
            <figure
              style={{ rotate: `${tilt}deg` }}
              className={`transition-[filter,opacity] duration-700 ${prints ? "rounded-card bg-cream p-2.5 pb-0 text-ink shadow-[0_30px_60px_-20px_rgb(0_0_0/0.8)] sm:p-4 sm:pb-0" : ""} ${top ? "" : prints ? "brightness-[0.45]" : "opacity-0"}`}
            >
              {top && p.video ? (
                // Avec le son, et jouée en entier avant de passer à la suite.
                <video
                  ref={clip} src={p.video} poster={p.url} controls playsInline preload="auto"
                  onPlay={() => setPlaying(true)}
                  onPause={(e) => { if (!e.currentTarget.ended && e.currentTarget.isConnected) setPlaying(false); }}
                  onVolumeChange={(e) => { const v = e.currentTarget; if (v.dataset.forced) delete v.dataset.forced; else muted.current = v.muted; }}
                  onEnded={() => { if (ordered.length > 1) go(1); else setPlaying(false); }}
                  className="max-h-[calc(100dvh-19rem)] min-w-[min(86vw,20rem)] max-w-[86vw] rounded-control sm:max-h-[calc(100dvh-15rem)] [@media(max-height:500px)]:max-h-[calc(100dvh-6rem)]"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.url} alt={top ? alt(p) : ""}
                  ref={(el) => { if (el?.complete && !p.video) mark(p.id); }} onLoad={() => { if (!p.video) mark(p.id); }} onError={() => mark(p.id)}
                  className="max-h-[calc(100dvh-19rem)] max-w-[86vw] rounded-control sm:max-h-[calc(100dvh-15rem)] [@media(max-height:500px)]:max-h-[calc(100dvh-6rem)]"
                />
              )}
              <figcaption className={`truncate text-center font-display text-2xl leading-none sm:text-3xl [@media(max-height:500px)]:text-xl ${prints ? "py-3" : "pt-4"}`}>
                {who(p)}
              </figcaption>
            </figure>
          </div>
        );
      })}

      {pic.video && (
        <span key={pic.id} ref={bar} aria-hidden className="absolute inset-x-0 top-0 h-1 origin-left bg-lilac" style={{ transform: "scaleX(0)" }} />
      )}
      {!pic.video && ready.has(pic.id) && ordered.length > 1 && (
        <span
          key={pic.id} aria-hidden onAnimationEnd={() => go(1)}
          className="slide-timer absolute inset-x-0 top-0 h-1 origin-left bg-lilac"
          style={{ animationDuration: `${settings.seconds}s`, animationPlayState: playing ? "running" : "paused" }}
        />
      )}

      <div className={`absolute inset-x-0 top-0 flex items-center justify-between gap-4 p-4 transition-opacity duration-500 ${shown ? "" : "pointer-events-none opacity-0"}`}>
        <p className="text-sm tabular-nums text-paper/60">{i + 1} / {ordered.length}</p>
        <button className="btn btn-secondary text-sm" onClick={() => dialog.current?.close()}>Fermer</button>
      </div>

      <div className={`absolute inset-x-0 bottom-0 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition duration-500 ${shown ? "" : "pointer-events-none translate-y-3 opacity-0"}`}>
        {/* Téléphone : un panneau sur trois lignes, à portée de pouce. Au-delà : une seule barre. */}
        <div data-controls className="flex w-full max-w-sm flex-col gap-3 rounded-card border border-paper/15 bg-ink/90 p-3 backdrop-blur sm:w-auto sm:max-w-none sm:flex-row sm:items-center sm:gap-4 sm:p-2">
          <div className="flex items-center justify-center gap-3 sm:gap-1">
            <button className={round} aria-label="Photo précédente" onClick={() => go(-1)}>{icon("M15.5 4.5 8 12l7.500 7.500 2-2L12 12l5.500-5.500z")}</button>
            <button className="grid h-14 flex-1 place-items-center rounded-control bg-lilac text-ink sm:h-11 sm:w-14 sm:flex-none" aria-label={playing ? "Pause" : "Lecture"} onClick={() => setPlaying(!playing)}>
              {icon(playing ? "M7 5h3.500v14H7zM13.500 5H17v14h-3.500z" : "M8 5l11 7-11 7z")}
            </button>
            <button className={round} aria-label="Photo suivante" onClick={() => go(1)}>{icon("M8.500 4.500 16 12l-7.500 7.500-2-2L12 12 6.500 6.500z")}</button>
          </div>
          <label className="flex items-center gap-3 px-1">
            <span className="text-sm text-paper/60 sm:sr-only">Durée</span>
            <input
              type="range" min={MIN} max={MAX} value={settings.seconds} aria-label="Durée par photo en secondes"
              onChange={(e) => change({ seconds: Number(e.target.value) })}
              className="h-10 min-w-0 flex-1 cursor-pointer accent-lilac sm:w-32 sm:flex-none"
            />
            <span className="w-10 text-right text-sm font-semibold tabular-nums">{settings.seconds} s</span>
          </label>
          <div className="flex gap-2">
            <div role="group" aria-label="Style" className="flex flex-1 gap-1 rounded-control bg-paper/10 p-1">
              <button aria-pressed={prints} className={`flex-1 ${chip(prints)}`} onClick={() => change({ style: "prints" })}>Tirages</button>
              <button aria-pressed={!prints} className={`flex-1 ${chip(!prints)}`} onClick={() => change({ style: "fade" })}>Fondu</button>
            </div>
            <button aria-pressed={settings.shuffle} className={`${chip(settings.shuffle)} ${settings.shuffle ? "" : "bg-paper/10"}`} onClick={() => change({ shuffle: !settings.shuffle })}>Mélanger</button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
