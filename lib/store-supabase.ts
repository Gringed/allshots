import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Db, Ev, Photo } from "./store";

let client: SupabaseClient | undefined;
const db = () =>
  (client ??= createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  ));

function check(error: { message: string } | null) {
  if (error) throw new Error(`Supabase : ${error.message}`);
}

export const supabaseStore: Db = {
  async createEvent(e) {
    check((await db().from("events").insert(e)).error);
  },
  async getEvent(slug) {
    const { data, error } = await db()
      .from("events").select("*").eq("slug", slug).maybeSingle();
    check(error);
    return data as Ev | null;
  },
  async renameEvent(id, name) {
    check((await db().from("events").update({ name }).eq("id", id)).error);
  },
  async setClosed(id, closed) {
    check((await db().from("events").update({ closed }).eq("id", id)).error);
  },
  async deleteRows(e) {
    // Les lignes des photos partent avec l'événement (« on delete cascade »).
    check((await db().from("events").delete().eq("id", e.id)).error);
  },
  async usage(eventId) {
    const recent = new Date(Date.now() - 3600_000).toISOString();
    let files = 0;
    let bytes = 0;
    for (;;) {
      const { data, error } = await db()
        .from("photos").select("size").eq("event_id", eventId)
        .or(`ready.eq.true,created_at.gt.${recent}`)
        .order("id").range(files, files + 999);
      check(error);
      files += data?.length ?? 0;
      bytes += (data ?? []).reduce((t, p) => t + Number(p.size ?? 0), 0);
      if ((data?.length ?? 0) < 1000) return { files, bytes };
    }
  },
  async expired(now) {
    const { data, error } = await db().from("events").select("*").lt("expires_at", now).limit(100);
    check(error);
    return (data ?? []) as Ev[];
  },
  async addPhotos(p) {
    check((await db().from("photos").insert(p)).error);
  },
  async markReady(eventId, ids) {
    check((await db().from("photos").update({ ready: true }).eq("event_id", eventId).in("id", ids)).error);
  },
  async list(eventId, { hidden, limit }) {
    const out: Photo[] = [];
    while (out.length < limit) {
      const size = Math.min(1000, limit - out.length);
      let q = db().from("photos").select("*").eq("event_id", eventId).eq("ready", true);
      if (!hidden) q = q.eq("hidden", false);
      const { data, error } = await q
        .order("created_at", { ascending: false }).order("id")
        .range(out.length, out.length + size - 1);
      check(error);
      out.push(...((data ?? []) as Photo[]));
      if ((data?.length ?? 0) < size) break;
    }
    return out;
  },
  async setHidden(eventId, id, hidden) {
    check(
      (await db().from("photos").update({ hidden }).eq("event_id", eventId).eq("id", id)).error,
    );
  },
};
