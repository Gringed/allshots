import "server-only";
import { promises as fs } from "fs";
import path from "path";
import type { Db, Ev, Photo } from "./store";

// Base dans un fichier, pour essayer l'appli sans Supabase. Jamais pour la prod.
const ROOT = path.join(/*turbopackIgnore: true*/ process.cwd(), ".data");
const DB = path.join(ROOT, "db.json");
type Data = { events: Ev[]; photos: Photo[] };

let queue: Promise<unknown> = Promise.resolve();
async function read(): Promise<Data> {
  try {
    return JSON.parse(await fs.readFile(DB, "utf8"));
  } catch {
    return { events: [], photos: [] };
  }
}
function tx<T>(fn: (db: Data) => T): Promise<T> {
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

export const localStore: Db = {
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
  deleteRows: (e) =>
    tx((db) => {
      db.events = db.events.filter((x) => x.id !== e.id);
      db.photos = db.photos.filter((x) => x.event_id !== e.id);
    }),
  async usage(eventId) {
    const recent = new Date(Date.now() - 3600_000).toISOString();
    const rows = (await read()).photos.filter((p) => p.event_id === eventId && (p.ready || p.created_at > recent));
    return { files: rows.length, bytes: rows.reduce((t, p) => t + (p.size ?? 0), 0) };
  },
  expired: async (now) => (await read()).events.filter((e) => e.expires_at && e.expires_at < now),
  addPhotos: (p) => tx((db) => void db.photos.push(...p)),
  markReady: (eventId, ids) =>
    tx((db) => {
      for (const p of db.photos) if (p.event_id === eventId && ids.includes(p.id)) p.ready = true;
    }),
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
};
