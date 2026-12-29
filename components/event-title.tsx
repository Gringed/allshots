"use client";
import { useRef, useState } from "react";
import { MAX_NAME_LENGTH } from "@/lib/config";

const type = "font-display text-5xl leading-none sm:text-6xl";

/** Le titre de l'événement, modifiable sur place : on enregistre en quittant le champ, seulement s'il a changé.
 *  `onSave` renvoie false si l'enregistrement a échoué. */
export function EventTitle({ name, onSave }: { name: string; onSave: (name: string) => Promise<boolean> }) {
  const [draft, setDraft] = useState<string | null>(null); // null : on n'édite pas
  const [pending, setPending] = useState<string | null>(null); // nouveau nom en cours d'envoi
  const cancelled = useRef(false);
  const shown = pending ?? name;

  async function commit() {
    const next = draft?.trim();
    setDraft(null);
    if (cancelled.current || !next || next === shown) return;
    setPending(next);
    await onSave(next);
    setPending(null);
  }

  if (draft !== null)
    return (
      // Le texte invisible donne sa taille au champ, qui passe à la ligne comme le titre.
      <div className={`-mx-3 mt-1 grid w-fit max-w-[calc(100%+1.5rem)] ${type}`}>
        <span aria-hidden className="invisible col-start-1 row-start-1 whitespace-pre-wrap break-words px-3 pr-4">{draft || " "}</span>
        <textarea
          value={draft} rows={1} maxLength={MAX_NAME_LENGTH} autoFocus enterKeyHint="done"
          aria-label="Nom"
          onFocus={(e) => e.target.setSelectionRange(e.target.value.length, e.target.value.length)}
          onChange={(e) => setDraft(e.target.value.replace(/\n/g, " "))}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== "Escape") return;
            e.preventDefault();
            cancelled.current = e.key === "Escape";
            e.currentTarget.blur();
          }}
          className="col-start-1 row-start-1 w-full min-w-0 resize-none overflow-hidden break-words rounded-control border-0 bg-ink/5 px-3 outline-none!"
        />
      </div>
    );

  return (
    <h1 className={`mt-1 text-balance break-words ${type}`}>
      {shown}
      <button
        onClick={() => { cancelled.current = false; setDraft(shown); }}
        aria-label="Renommer" title="Renommer"
        className="ml-3 inline-grid h-11 w-11 place-items-center align-middle text-mist transition-colors hover:text-iris"
      >
        <svg viewBox="0 0 24 24" aria-hidden className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1 1-4zM14.5 6.5l3 3" />
        </svg>
      </button>
    </h1>
  );
}
