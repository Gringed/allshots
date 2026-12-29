import { randomUUID } from "crypto";
import { fail, isAdmin } from "@/lib/auth";
import { MAX_FILES_PER_REQUEST, MAX_FILE_MB, MAX_PHOTOS_PER_EVENT, TYPES } from "@/lib/config";
import { original, store, thumb, type Photo } from "@/lib/store";

type Ctx = { params: Promise<{ slug: string }> };
const UUID = /^[0-9a-f-]{36}$/;
const find = async (c: Ctx) => store().getEvent((await c.params).slug);

// Liste. Tout le monde peut demander les originaux des photos visibles ; l'organisateur voit aussi les masquées.
export async function GET(req: Request, c: Ctx) {
  const e = await find(c);
  if (!e) return fail(404, "Événement introuvable.");
  const admin = isAdmin(req, e);
  if (req.headers.has("x-admin-key") && !admin) return fail(403, "Lien organisateur invalide.");
  const q = new URL(req.url).searchParams;
  const asked = Number(q.get("limit")) || MAX_PHOTOS_PER_EVENT;
  const limit = Math.min(Math.max(1, Math.floor(asked)), MAX_PHOTOS_PER_EVENT);
  const full = q.get("originals") === "1";

  const rows = await store().list(e.id, { hidden: admin, limit });
  const urls = await store().viewUrls(rows.map(full ? original : thumb));
  return Response.json(
    {
      name: e.name,
      closed: Boolean(e.closed),
      photos: rows.map((p, i) => ({
        id: p.id, url: urls[i], guest: p.guest, hidden: p.hidden, ext: p.ext, at: p.created_at,
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

// Étape 1 : demande des adresses d'envoi. Le téléphone envoie ensuite direct au stockage.
export async function POST(req: Request, c: Ctx) {
  const e = await find(c);
  if (!e) return fail(404, "Événement introuvable.");
  // Album : seul son propriétaire ajoute. Événement : tout le monde, tant que les envois sont ouverts.
  if (e.album && !isAdmin(req, e)) return fail(403, "Seul son propriétaire peut ajouter des photos à cet album.");
  if (!e.album && e.closed) return fail(403, "Les envois sont fermés.");
  const body = await req.json().catch(() => null);
  const list: unknown = body?.files;
  if (!Array.isArray(list) || !list.length || list.length > MAX_FILES_PER_REQUEST)
    return fail(400, "Liste de photos invalide.");
  for (const f of list) {
    if (!Object.hasOwn(TYPES, String(f?.type))) return fail(400, "Format non accepté.");
    if (!(f.size > 0 && f.size <= MAX_FILE_MB * 1024 * 1024))
      return fail(400, `Photo trop lourde (${MAX_FILE_MB} Mo maximum).`);
  }
  if ((await store().countPhotos(e.id)) + list.length > MAX_PHOTOS_PER_EVENT)
    return fail(409, "L'album est plein.");

  const guest = typeof body.guest === "string" ? body.guest.trim().slice(0, 30) || null : null;
  const rows: Photo[] = list.map((f) => ({
    id: randomUUID(), event_id: e.id, ext: TYPES[f.type], guest,
    hidden: false, ready: false, created_at: new Date().toISOString(),
  }));
  await store().addPhotos(rows);
  return Response.json({
    uploads: await Promise.all(
      rows.map(async (p, i) => ({
        id: p.id,
        original: await store().uploadUrl(original(p), list[i].size),
        thumb: await store().uploadUrl(thumb(p)),
      })),
    ),
  });
}

// Étape 2 : les fichiers sont arrivés, on affiche la photo.
export async function PUT(req: Request, c: Ctx) {
  const e = await find(c);
  if (!e) return fail(404, "Événement introuvable.");
  if (e.album && !isAdmin(req, e)) return fail(403, "Accès refusé.");
  const ids = (await req.json().catch(() => null))?.ids;
  if (!Array.isArray(ids) || ids.length > MAX_FILES_PER_REQUEST || !ids.every((i) => UUID.test(i)))
    return fail(400, "Photos invalides.");
  return Response.json({ confirmed: await store().confirm(e.id, ids) });
}

export async function PATCH(req: Request, c: Ctx) {
  const e = await find(c);
  if (!e) return fail(404, "Événement introuvable.");
  if (!isAdmin(req, e)) return fail(403, "Accès refusé.");
  const b = await req.json().catch(() => null);
  if (!UUID.test(b?.id) || typeof b.hidden !== "boolean") return fail(400, "Demande invalide.");
  await store().setHidden(e.id, b.id, b.hidden);
  return Response.json({ ok: true });
}
