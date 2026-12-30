import "server-only";
import { maxBytes } from "./config";
import { localFile, localFiles } from "./files-local";
import { r2Files, usesR2 } from "./files-r2";
import { localStore } from "./store-local";
import { supabaseStore } from "./store-supabase";
import { existsSync } from "fs";

export type Ev = { id: string; slug: string; name: string; admin_hash: string; closed?: boolean; album?: boolean; plan?: string | null; expires_at?: string | null };
export type Photo = {
  id: string;
  event_id: string;
  ext: string;
  guest: string | null;
  size?: number | null;
  hidden: boolean;
  ready: boolean;
  created_at: string;
};

/** La base : les événements et les photos, sans les fichiers. */
export interface Db {
  createEvent(e: Ev): Promise<void>;
  getEvent(slug: string): Promise<Ev | null>;
  renameEvent(id: string, name: string): Promise<void>;
  /** Envois fermés : plus aucune photo acceptée. */
  setClosed(id: string, closed: boolean): Promise<void>;
  /** Efface l'événement et les lignes de ses photos. */
  deleteRows(e: Ev): Promise<void>;
  /** Fichiers arrivés, plus les envois de la dernière heure encore en cours. */
  usage(eventId: string): Promise<{ files: number; bytes: number }>;
  /** Les événements dont la durée de conservation est dépassée. */
  expired(now: string): Promise<Ev[]>;
  addPhotos(p: Photo[]): Promise<void>;
  markReady(eventId: string, ids: string[]): Promise<void>;
  /** Photos prêtes, de la plus récente à la plus ancienne. */
  list(eventId: string, o: { hidden: boolean; limit: number }): Promise<Photo[]>;
  setHidden(eventId: string, id: string, hidden: boolean): Promise<void>;
}

/** Les fichiers. Les dossiers se terminent par « / ». */
export interface Files {
  uploadUrl(path: string, size?: number): Promise<string>;
  viewUrls(paths: string[]): Promise<string[]>;
  list(prefix: string): Promise<{ key: string; size: number }[]>;
  remove(prefix: string): Promise<void>;
}

export type Store = Omit<Db, "deleteRows" | "markReady"> & Pick<Files, "uploadUrl" | "viewUrls"> & {
  deleteEvent(e: Ev): Promise<void>;
  /** Passe en "ready" les photos dont les deux fichiers sont bien arrivés. */
  confirm(eventId: string, ids: string[]): Promise<number>;
};

export const original = (p: Photo) => `${p.event_id}/${p.id}/original.${p.ext}`;
export const thumb = (p: Photo) => `${p.event_id}/${p.id}/thumb.jpg`;

export const usesSupabase = () =>
  Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

// En local avec R2 : les photos prises avant le branchement sont encore sur le disque, on continue de les montrer.
const localAndR2: Files = {
  ...r2Files,
  viewUrls: (paths) =>
    Promise.all(paths.map(async (p) => (existsSync(/*turbopackIgnore: true*/ localFile(p)) ? (await localFiles.viewUrls([p]))[0] : (await r2Files.viewUrls([p]))[0]))),
  async remove(prefix) {
    await localFiles.remove(prefix);
    await r2Files.remove(prefix);
  },
};

const MAX_THUMB_BYTES = 3 * 1024 * 1024;

export function store(): Store {
  const online = usesSupabase();
  if (!online && process.env.NODE_ENV === "production" && process.env.LOCAL_STORE !== "1")
    throw new Error("SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont manquants.");
  if (online && !usesR2()) throw new Error("Les variables R2_ sont manquantes (voir .env.example).");
  const db = online ? supabaseStore : localStore;
  const files = online ? r2Files : usesR2() ? localAndR2 : localFiles;

  return {
    ...db,
    // Passé la date, plus rien n'est visible, même avant le passage de la suppression.
    async getEvent(slug) {
      const e = await db.getEvent(slug);
      return e?.expires_at && new Date(e.expires_at).getTime() < Date.now() ? null : e;
    },
    uploadUrl: files.uploadUrl,
    viewUrls: files.viewUrls,
    async deleteEvent(e) {
      // Les fichiers d'abord : si ça échoue, on peut relancer la suppression.
      await files.remove(`${e.id}/`);
      await db.deleteRows(e);
    },
    async confirm(eventId, ids) {
      const ok = (
        await Promise.all(
          ids.map(async (id) => {
            const found = await files.list(`${eventId}/${id}/`);
            const thumb = found.find((f) => f.key.endsWith("/thumb.jpg"));
            const full = found.find((f) => f.key.includes("/original."));
            if (!thumb || !full) return null;
            // La vignette n'a pas de taille annoncée : on vérifie à l'arrivée.
            if (thumb.size <= MAX_THUMB_BYTES && full.size <= maxBytes(full.key.split(".").pop()!)) return id;
            await files.remove(`${eventId}/${id}/`);
            return null;
          }),
        )
      ).filter((x): x is string => x !== null);
      if (ok.length) await db.markReady(eventId, ok);
      return ok.length;
    },
  };
}
