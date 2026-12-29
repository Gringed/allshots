"use client";
import { useEffect, useState } from "react";

// Les soirées gérées depuis ce navigateur. Sans compte : la liste reste sur l'appareil, rien sur le serveur.
export type MyEvent = { slug: string; name: string; key: string; album?: boolean };

const STORE = "my-events";
const CHANGED = "my-events-changed";

export function myEvents(): MyEvent[] {
  try {
    const list = JSON.parse(localStorage.getItem(STORE) ?? "[]");
    return Array.isArray(list) ? list.filter((e) => e?.slug && e?.name && e?.key) : [];
  } catch {
    return [];
  }
}

function write(list: MyEvent[]) {
  try { localStorage.setItem(STORE, JSON.stringify(list)); } catch {}
  window.dispatchEvent(new Event(CHANGED));
}

/** Ajoute la soirée en tête de liste, ou met à jour sa clé sans changer sa place. */
export function remember(e: MyEvent) {
  const list = myEvents();
  const i = list.findIndex((x) => x.slug === e.slug);
  if (i < 0) list.unshift(e);
  else list[i] = e;
  write(list);
}

export function forget(slug: string) {
  write(myEvents().filter((e) => e.slug !== slug));
}

/** La liste, tenue à jour, y compris quand un autre onglet la modifie. */
export function useMyEvents() {
  const [list, setList] = useState<MyEvent[]>([]);
  useEffect(() => {
    const read = () => setList(myEvents());
    read();
    window.addEventListener(CHANGED, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(CHANGED, read);
      window.removeEventListener("storage", read);
    };
  }, []);
  return list;
}
