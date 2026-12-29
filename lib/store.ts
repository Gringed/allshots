import "server-only";
import { localStore } from "./store-local";
import { supabaseStore } from "./store-supabase";

export type Ev = { id: string; slug: string; name: string; admin_hash: string; closed?: boolean; album?: boolean };
export type Photo = {
  id: string;
  event_id: string;
  ext: string;
  guest: string | null;
  hidden: boolean;
  ready: boolean;
  created_at: string;
};

export interface Store {
  createEvent(e: Ev): Promise<void>;
  getEvent(slug: string): Promise<Ev | null>;
  renameEvent(id: string, name: string): Promise<void>;
  /** Envois fermés : plus aucune photo acceptée. */
  setClosed(id: string, closed: boolean): Promise<void>;
  deleteEvent(e: Ev): Promise<void>;
  countPhotos(eventId: string): Promise<number>;
  addPhotos(p: Photo[]): Promise<void>;
  /** Passe en "ready" les photos dont les deux fichiers sont bien arrivés. */
  confirm(eventId: string, ids: string[]): Promise<number>;
  /** Photos prêtes, de la plus récente à la plus ancienne. */
  list(eventId: string, o: { hidden: boolean; limit: number }): Promise<Photo[]>;
  setHidden(eventId: string, id: string, hidden: boolean): Promise<void>;
  uploadUrl(path: string): Promise<string>;
  viewUrls(paths: string[]): Promise<string[]>;
}

export const original = (p: Photo) => `${p.event_id}/${p.id}/original.${p.ext}`;
export const thumb = (p: Photo) => `${p.event_id}/${p.id}/thumb.jpg`;

export const usesSupabase = () =>
  Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

export function store(): Store {
  if (usesSupabase()) return supabaseStore;
  if (process.env.NODE_ENV === "production" && process.env.LOCAL_STORE !== "1")
    throw new Error("SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont manquants.");
  return localStore;
}
