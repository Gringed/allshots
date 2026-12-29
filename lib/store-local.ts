import "server-only";
import { promises as fs } from "fs";
import path from "path";
import type { Ev, Photo, Store } from "./store";

// Stockage sur disque, pour essayer l'appli sans Supabase. Jamais pour la prod.
const ROOT = path.join(/*turbopackIgnore: true*/ process.cwd(), ".data");
const DB = path.join(ROOT, "db.json");
type Db = { events: Ev[]; photos: Photo[] };

export const localFile = (p: string) => path.join(ROOT, "files", p);

let queue: Promise<unknown> = Promise.resolve();
async function read(): Promise<Db> {
  try {
    return JSON.parse(await fs.readFile(DB, "utf8"));
  } catch {
    return { events: [], photos: [] };
  }
}
function tx<T>(fn: (db: Db) => T): Promise<T> {
  const run = queue.then(async () => {
    const db = await read();
    const r = fn(db);
    await fs.mkdir(ROOT, { recursive: true });
    await fs.writeFile(DB + ".tmp", JSON.stringify(db));
    await fs.rename(DB + ".tmp", DB);
    return r;
  });
  queue = run.catch(() => {});
  return run;
}

export const localStore: Store = {
  createEvent: (e) => tx((db) => void db.events.push(e)),
  getEvent: async (slug) => (await read()).events.find((e) => e.slug === slug) ?? null,
  renameEvent: (id, name) =>
    tx((db) => {
      const e = db.events.find((x) => x.id === id);
      if (e) e.name = name;
    }),
  setClosed: (id, closed) =>
    tx((db) => {
      const e = db.events.find((x) => x.id === id);
      if (e) e.closed = closed;
    }),
  async deleteEvent(e) {
    await fs.rm(localFile(e.id), { recursive: true, force: true });
    await tx((db) => {
      db.events = db.events.filter((x) => x.id !== e.id);
      db.photos = db.photos.filter((x) => x.event_id !== e.id);
    });
  },
  countPhotos: async (id) => (await read()).photos.filter((p) => p.event_id === id).length,
  addPhotos: (p) => tx((db) => void db.photos.push(...p)),
  async confirm(eventId, ids) {
    const ok: string[] = [];
    for (const id of ids) {
      const names = await fs.readdir(localFile(`${eventId}/${id}`)).catch((): string[] => []);
      if (names.includes("thumb.jpg") && names.some((n) => n.startsWith("original."))) ok.push(id);
    }
    return tx((db) => {
      const hit = db.photos.filter((p) => p.event_id === eventId && ok.includes(p.id));
      hit.forEach((p) => (p.ready = true));
      return hit.length;
    });
  },
  async list(eventId, { hidden, limit }) {
    return (await read()).photos
      .filter((p) => p.event_id === eventId && p.ready && (hidden || !p.hidden))
      .sort((a, b) => b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id))
      .slice(0, limit);
  },
  setHidden: (eventId, id, hidden) =>
    tx((db) => {
      const p = db.photos.find((x) => x.event_id === eventId && x.id === id);
      if (p) p.hidden = hidden;
    }),
  uploadUrl: async (p) => `/api/local/${p}`,
  viewUrls: async (ps) => ps.map((p) => `/api/local/${p}`),
};
