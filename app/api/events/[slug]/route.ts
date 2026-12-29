import { fail, isAdmin } from "@/lib/auth";
import { MAX_NAME_LENGTH } from "@/lib/config";
import { store } from "@/lib/store";

type Ctx = { params: Promise<{ slug: string }> };

// Renommer l'événement, ou ouvrir / fermer les envois. Les liens et le QR code ne changent pas.
export async function PATCH(req: Request, { params }: Ctx) {
  const e = await store().getEvent((await params).slug);
  if (!e) return fail(404, "Événement introuvable.");
  if (!isAdmin(req, e)) return fail(403, "Accès refusé.");
  const body = await req.json().catch(() => null);
  if (typeof body?.closed === "boolean") {
    await store().setClosed(e.id, body.closed);
    return Response.json({ closed: body.closed });
  }
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, MAX_NAME_LENGTH) : "";
  if (!name) return fail(400, "Donne un nom à l'événement.");
  await store().renameEvent(e.id, name);
  return Response.json({ name });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const e = await store().getEvent((await params).slug);
  if (!e) return fail(404, "Événement introuvable.");
  if (!isAdmin(req, e)) return fail(403, "Accès refusé.");
  await store().deleteEvent(e);
  return Response.json({ ok: true });
}
