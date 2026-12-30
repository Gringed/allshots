"use client";
import { useState } from "react";
import type { Pic } from "@/lib/client";

/** Une case du mur : la nouvelle photo se fond par-dessus l'ancienne, sans aucun mouvement ensuite. */
export function Tile({ pic, big }: { pic: Pic; big: boolean }) {
  const [layers, setLayers] = useState<Pic[]>([pic]);
  // Ajustement pendant le rendu : on garde l'ancienne photo dessous le temps du fondu.
  if (layers[layers.length - 1].id !== pic.id) setLayers([...layers.slice(-1), pic]);

  return (
    <>
      {layers.map((p) => (
        <div key={p.id} className="wall-fade absolute inset-0">
          {p.video ? (
            <video src={p.video} poster={p.url} muted loop autoPlay playsInline className="h-full w-full object-cover" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.url} alt="" className="h-full w-full object-cover" />
          )}
        </div>
      ))}
      {big && pic.guest && (
        <figcaption key={pic.id} className="rise absolute bottom-[0.8vw] left-[0.8vw] max-w-[70%] truncate rounded-[0.5vw] bg-cream px-[0.8vw] py-[0.35vw] text-[clamp(0.85rem,1.2vw,1.6rem)] font-bold text-ink shadow-lg">
          {pic.guest}
        </figcaption>
      )}
    </>
  );
}

/** L'arrivée d'une photo : un flash, puis le tirage en grand, entier, signé. */
export function Spotlight({ pic, ms }: { pic: Pic; ms: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
      <div className="wall-veil absolute inset-0 rounded-[1.2vw] bg-night/85" style={{ animationDuration: `${ms}ms` }} />
      <figure className="wall-print relative flex max-h-[94%] max-w-[90%] flex-col items-center rounded-[1vw] bg-cream p-[1vw] pb-0 text-ink shadow-2xl" style={{ animationDuration: `${ms}ms` }}>
        {pic.video ? (
          <video src={pic.video} poster={pic.url} muted loop autoPlay playsInline className="max-h-[68vh] min-h-0 w-auto max-w-full rounded-[0.5vw] object-contain" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={pic.url} alt="" className="max-h-[68vh] min-h-0 w-auto max-w-full rounded-[0.5vw] object-contain" />
        )}
        <figcaption className="py-[1vw] font-display text-[clamp(1.5rem,3.2vw,4rem)] leading-none">
          {pic.guest ? <>Signé <em className="text-iris">{pic.guest}</em></> : <>Tout juste <em className="text-iris">arrivée</em></>}
        </figcaption>
      </figure>
      <div className="wall-flash absolute inset-0 rounded-[1.2vw] bg-white" />
    </div>
  );
}
