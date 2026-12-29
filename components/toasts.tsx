"use client";
import { useCallback, useEffect, useRef, useState } from "react";

const MAX = 5;
const SHOWN_MS = 4000;
const EXIT_MS = 450; // la durée des transitions ci-dessous

type Toast = { id: number; text: string; leaving?: boolean };

/** Jusqu'à 5 messages à la fois : le plus ancien part quand un sixième arrive. */
export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const next = useRef(0);

  const push = useCallback((text: string) => {
    const id = ++next.current;
    setToasts((list) => {
      const all = [...list, { id, text }];
      const extra = all.filter((t) => !t.leaving).length - MAX;
      let seen = 0;
      return extra > 0 ? all.map((t) => (!t.leaving && seen++ < extra ? { ...t, leaving: true } : t)) : all;
    });
  }, []);
  const dismiss = useCallback((id: number) => setToasts((l) => l.map((t) => (t.id === id ? { ...t, leaving: true } : t))), []);
  const remove = useCallback((id: number) => setToasts((l) => l.filter((t) => t.id !== id)), []);

  return { push, list: { toasts, dismiss, remove } };
}

type Actions = { dismiss: (id: number) => void; remove: (id: number) => void };

// Chaque message a sa propre minuterie, que l'arrivée des suivants ne relance pas.
function Item({ toast, depth, dismiss, remove }: Actions & { toast: Toast; depth: number }) {
  const { id, leaving } = toast;
  // Le message naît replié, puis se déplie à l'image suivante : les autres montent en glissant.
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => { second = requestAnimationFrame(() => setEntered(true)); });
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(second); };
  }, []);
  useEffect(() => {
    const t = setTimeout(() => (leaving ? remove(id) : dismiss(id)), leaving ? EXIT_MS : SHOWN_MS);
    return () => clearTimeout(t);
  }, [id, leaving, dismiss, remove]);

  const open = entered && !leaving;
  const ease = "duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";
  return (
    <div className={`grid w-64 max-w-full transition-[grid-template-rows] ${ease} ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
      <div className="min-h-0">
        <div className="pb-2">
          {/* En cascade : plus un message est ancien, plus il est petit et clair, sans transparence pour rester lisible. */}
          <div
            className={`transition-[transform,opacity] will-change-transform ${ease} ${open ? "pointer-events-auto opacity-100" : "opacity-0"}`}
            style={{ transform: `translateY(${open ? 0 : 16}px) scale(${1 - depth * 0.04})` }}
          >
            <div
              className={`flex items-center justify-between gap-2 rounded-control py-1.5 pl-4 pr-1.5 text-sm font-semibold text-paper shadow-lg transition-colors ${ease}`}
              style={{ backgroundColor: `color-mix(in srgb, var(--color-ink), var(--color-mist) ${depth * 22}%)` }}
            >
              <span className="min-w-0 select-all break-words">{toast.text}</span>
              <button onClick={() => dismiss(id)} aria-label="Fermer le message" className="min-h-8 shrink-0 rounded-tag px-2 text-lilac">✕</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Toasts({ toasts, dismiss, remove }: Actions & { toasts: Toast[] }) {
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-3 z-20 flex flex-col items-center px-5">
      {toasts.map((t, i) => (
        <Item key={t.id} toast={t} depth={Math.min(toasts.length - 1 - i, MAX - 1)} dismiss={dismiss} remove={remove} />
      ))}
    </div>
  );
}
