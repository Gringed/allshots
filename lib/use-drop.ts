"use client";
import { useEffect, useRef, useState } from "react";

/** Glisser-déposer sur toute la fenêtre. Sans destinataire (`null`), rien n'est intercepté. */
export function useFileDrop(onFiles: ((files: File[]) => void) | null) {
  const [dragging, setDragging] = useState(false);
  const handler = useRef(onFiles);
  useEffect(() => { handler.current = onFiles; });

  useEffect(() => {
    const files = (e: DragEvent) => handler.current && e.dataTransfer?.types.includes("Files");
    const over = (e: DragEvent) => {
      if (!files(e)) return;
      e.preventDefault(); // sinon le navigateur ouvre le fichier à la place de la page
      setDragging(true);
    };
    // « relatedTarget » vide : le curseur a quitté la fenêtre.
    const leave = (e: DragEvent) => { if (!e.relatedTarget) setDragging(false); };
    const drop = (e: DragEvent) => {
      setDragging(false);
      if (!files(e)) return;
      e.preventDefault();
      handler.current!([...e.dataTransfer!.files]);
    };
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
    };
  }, []);

  return dragging;
}
