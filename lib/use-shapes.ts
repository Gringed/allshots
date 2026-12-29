"use client";
import { useEffect, useRef, useState } from "react";
import type { Shot } from "./mosaic";
import type { Pic } from "./client";

/** Les dimensions des photos demandées, mesurées au fur et à mesure (l'image est ainsi déjà en cache). */
export function useShapes(wanted: Pic[]) {
  const [shapes, setShapes] = useState<Map<string, Shot>>(new Map());
  const asked = useRef(new Set<string>());
  useEffect(() => {
    for (const p of wanted) {
      if (asked.current.has(p.id)) continue;
      asked.current.add(p.id);
      const img = new Image();
      img.onload = () => setShapes((m) => new Map(m).set(p.id, { ratio: img.naturalWidth / img.naturalHeight, width: img.naturalWidth }));
      img.onerror = () => asked.current.delete(p.id); // nouvel essai au prochain passage
      img.src = p.url;
    }
  });
  return shapes;
}
