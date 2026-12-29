import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Ev, Photo, Store } from "./store";

const BUCKET = "photos";
let client: SupabaseClient | undefined;
const db = () =>
  (client ??= createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  ));
const files = () => db().storage.from(BUCKET);

function check(error: { message: string } | null) {
  if (error) throw new Error(`Supabase : ${error.message}`);
}

export const supabaseStore: Store = {
  async createEvent(e) {
    check((await db().from("events").insert(e)).error);
  },
  async getEvent(slug) {
    const { data, error } = await db()
      .from("events").select("id,slug,name,admin_hash,closed,album").eq("slug", slug).maybeSingle();
    check(error);
    return data as Ev | null;
  },
  async renameEvent(id, name) {
    check((await db().from("events").update({ name }).eq("id", id)).error);
  },
  async setClosed(id, closed) {
    check((await db().from("events").update({ closed }).eq("id", id)).error);
  },
  async deleteEvent(e) {
    // Les fichiers d'abord : si ça échoue, on peut relancer la suppression.
    for (;;) {
      const { data, error } = await db()
        .from("photos").select("id,ext").eq("event_id", e.id).limit(200);
      check(error);
      if (!data?.length) break;
      const paths = data.flatMap((p) => [
        `${e.id}/${p.id}/original.${p.ext}`,
        `${e.id}/${p.id}/thumb.jpg`,
      ]);
      check((await files().remove(paths)).error);
      check((await db().from("photos").delete().in("id", data.map((p) => p.id))).error);
    }
    check((await db().from("events").delete().eq("id", e.id)).error);
  },
  async countPhotos(eventId) {
    const { count, error } = await db()
      .from("photos").select("id", { count: "exact", head: true }).eq("event_id", eventId);
    check(error);
    return count ?? 0;
  },
  async addPhotos(p) {
    check((await db().from("photos").insert(p)).error);
  },
  async confirm(eventId, ids) {
    const ok = (
      await Promise.all(
        ids.map(async (id) => {
          const { data, error } = await files().list(`${eventId}/${id}`);
          check(error);
          const names = (data ?? []).map((f) => f.name);
          return names.includes("thumb.jpg") && names.some((n) => n.startsWith("original."))
            ? id : null;
        }),
      )
    ).filter((x): x is string => x !== null);
    if (ok.length)
      check(
        (await db().from("photos").update({ ready: true }).eq("event_id", eventId).in("id", ok))
          .error,
      );
    return ok.length;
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
  async uploadUrl(path) {
    const { data, error } = await files().createSignedUploadUrl(path);
    check(error);
    return data!.signedUrl;
  },
  async viewUrls(paths) {
    const out: string[] = [];
    for (let i = 0; i < paths.length; i += 500) {
      const { data, error } = await files().createSignedUrls(paths.slice(i, i + 500), 6 * 3600);
      check(error);
      out.push(...data!.map((d) => d.signedUrl ?? ""));
    }
    return out;
  },
};
